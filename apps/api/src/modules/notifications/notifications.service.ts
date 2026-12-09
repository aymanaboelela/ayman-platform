import { BadRequestException, Injectable, Optional } from '@nestjs/common';
import type {
  LiveQueue,
  NotificationFeed,
  StudentNotification,
} from '@ayman/contracts/notifications';
import { PrismaService } from '../../prisma/prisma.service';
import { rolesWithPermission } from '../../auth/permissions';
import { NotificationsRealtimeService } from './notifications-realtime.service';
import { PushService } from './push.service';
import { pushPayloadFor } from './push-text';
import type { Prisma } from '../../generated/prisma/client';
import { deliveryDaysFor } from '../book-orders/delivery-days';
import { chipFromProfile, courseChip, honorDayKey } from '../catalog/honor-board';
import { optionTexts } from '../quiz/suspect-key-text';
import { stemExcerpt } from '../quiz/question-removal.service';

/** A `suspect_key` row's texts, resolved from the version and the quiz at read time. */
interface SuspectKeyFacts {
  questionVersionId: string;
  bankEntryId: string;
  quizTitle: string;
  stemText: string;
  pickedText: string;
  keyText: string;
  picks: number;
  answers: number;
}

/** ما بيتقري من `honor_board_pins` وقت قراية الفيد — الصف، مش نسخة منه. */
interface HonorPinFacts {
  day: string;
  rank: number;
  reason: string;
  courseLabel: string;
}

/**
 * What the emitter is given.
 *
 * `lessonId` used to be on every kind, because every notification in the
 * original slice was about something that happened on a lesson. المساعد's
 * `conversation_reply` is the first that is not, so the field moved from "on
 * the union" to "on the kinds that have one" rather than being satisfied with
 * a placeholder lesson id — which would have put a row in the database that
 * lies about what it is about, and made the read path below resolve a title
 * for something that has no lesson.
 */
export type EmitInput =
  | {
      userId: string;
      kind: 'quiz_graded';
      lessonId: string;
      attemptId: string;
      scorePercent: number;
      passed: boolean | null;
      /** Marks still awaiting a human, out of the quiz's total — `0` on a
       *  finished paper. See the field's own note in `notifications.ts`. */
      pendingOutOf: number;
    }
  | { userId: string; kind: 'extra_attempt_granted'; lessonId: string }
  | { userId: string; kind: 'conversation_reply'; conversationId: string }
  | {
      userId: string;
      kind: 'instructor_message';
      conversationId: string;
      /** One of `OUTREACH_KINDS` — the feed picks its lead-in from it. */
      outreachKind: string;
    }
  | { userId: string; kind: 'payment_approved'; courseId: string; validUntil: string | null }
  | { userId: string; kind: 'payment_rejected'; courseId: string; reason: string }
  | { userId: string; kind: 'subscription_expiring_soon'; courseId: string; validUntil: string }
  | { userId: string; kind: 'subscription_cancelled'; courseId: string; reason: string }
  /** ADMIN — a student submitted a Vodafone Cash transfer for review. */
  | { userId: string; kind: 'payment_submitted'; submissionId: string; courseId: string }
  /** ADMIN — a paid book order is waiting to be shipped. */
  | { userId: string; kind: 'book_order_placed'; orderId: string }
  /**
   * ADMIN — a student sent المساعد a message that needs a reply. `preview` is
   * a short snapshot of what was asked, taken at write time — see
   * `AssistantController`'s `summaryPreview` call and the schema's own note
   * for why this one is NOT resolved fresh on read the way a title is.
   */
  | { userId: string; kind: 'assistant_question_received'; conversationId: string; preview: string }
  /*
   * STUDENT — الطالب نفسه، بعد ما طلب الكتاب.
   *
   * `book_order_placed` above is the ADMIN's alert about the same order; these
   * three are the half the student was never told. They carry `orderId` ONLY —
   * no book title — because the title is resolved on read from the order's
   * first line, same discipline every lesson and course title on this feed
   * follows: a book renamed after it shipped should read with its new name,
   * and freezing it onto the row would put user-facing text in the database
   * (Global Constraint 4) on top of that.
   */
  | { userId: string; kind: 'book_order_shipped'; orderId: string }
  /** «في الطباعة» — `markPrinting`, behind `bookPrintNotice`. */
  | { userId: string; kind: 'book_order_printing'; orderId: string }
  | { userId: string; kind: 'book_order_delivered'; orderId: string }
  /** The one that carries text. `reason` is the admin's own words, stored on
   *  the order and shown verbatim — the same slot `payment_rejected` fills. */
  | { userId: string; kind: 'book_order_rejected'; orderId: string; reason: string }
  /**
   * «مبروك، خلصت الكورس». `courseId` and nothing else — the percentage is 100
   * by construction and the date is the row's own `createdAt`.
   *
   * ⚠️ The ONE caller (`CourseProgressService.recalculate`) must emit this on
   * the TRANSITION into finished, never on the recomputed value: course
   * progress is recalculated on every lesson completion and keeps answering
   * "finished" for a course already done, so an emit on the value would
   * congratulate a student again every time they re-opened a lesson to
   * revise.
   */
  | { userId: string; kind: 'course_completed'; courseId: string }
  /**
   * ADMIN — «الواجب وصل». Fanned out to `homework:read` from inside the same
   * transaction that writes the submission, like `payment_submitted`, so an
   * answer that exists is always an answer somebody was told about.
   *
   * `submissionId` is what the alert LINKS to (the review screen) and
   * `lessonId` is what it NAMES; both are needed because the queue is per
   * submission and the sentence is about a lecture.
   */
  | { userId: string; kind: 'homework_submitted'; submissionId: string; lessonId: string }
  /**
   * STUDENT — he marked it. The words are a message in the student's own
   * thread (see `HomeworkService.review`); this carries only what the feed has
   * to draw: which lecture, which verdict, and the mark if he gave one.
   */
  | {
      userId: string;
      kind: 'homework_reviewed';
      submissionId: string;
      lessonId: string;
      /** So the feed can build a link to the LESSON, which needs the course's
       *  slug — resolved at read time from the batched course lookup. */
      courseId: string;
      homeworkStatus: 'accepted' | 'needs_work';
      grade: number | null;
    }
  /**
   * STUDENT — «اسمك على لوحة الشرف».
   *
   * `pinId` وبس. المركز والسبب والتاريخ كلهم بيتحلّوا وقت القراية من
   * `honor_board_pins`، وده مش اتباع للقاعدة عشان القاعدة — الصف ده تحديدًا
   * بيتعدّل بعد ما يتكتب (المدرّس بيصلّح مركز أو سبب)، وإشعار محفور فيه
   * «المركز التاني» كان هيفضل بيقول كده بعد ما يبقى الأول.
   */
  | { userId: string; kind: 'honor_board_listed'; pinId: string }
  /**
   * STUDENT — «السؤال المقالي اتصحّح». The mark and what it is out of are
   * stored: they are what the student was told at that moment.
   */
  | {
      userId: string;
      kind: 'essay_marked';
      submissionId: string;
      essayId: string;
      mark: number;
      maxMarks: number;
    }
  /**
   * «المحفظة». Amounts are numbers, not prose, so they are stored — a sum of
   * money does not get renamed after the fact the way a title does. The
   * student's NAME on the admin kind is still resolved at read time.
   */
  | { userId: string; kind: 'wallet_topup_submitted'; topupId: string; amountCents: number }
  | { userId: string; kind: 'wallet_credited'; amountCents: number; source: 'topup' | 'admin' | 'refund' | 'referral' }
  | { userId: string; kind: 'wallet_topup_rejected'; topupId: string; amountCents: number; reason: string }
  /** ADMIN — «الإجابة الصح غالبًا متسجّلة غلط». Ids and the evidence's
   *  numbers only; the texts are resolved at read time. `quizId` is the
   *  paper that crossed the line, `pickedOptionId` the option most chose. */
  | {
      userId: string;
      kind: 'suspect_key';
      questionVersionId: string;
      bankEntryId: string;
      quizId: string;
      pickedOptionId: string;
      picks: number;
      answers: number;
    }
  /** ADMIN — «نزل فيديو جديد». The video id only; the title is read from `youtube_videos`. */
  | { userId: string; kind: 'youtube_new_video'; videoId: string }
  /** ADMIN — one account opened `videos` distinct lectures today. Name is a snapshot. */
  | { userId: string; kind: 'video_key_burst'; studentId: string; studentName: string; videos: number }
  /** STUDENT — «لايف دلوقتي». Title is a snapshot; written in bulk by `LiveService`. */
  | { userId: string; kind: 'live_started'; liveId: string; title: string };

/** The kinds whose title is resolved from a lesson at read time. */
const LESSON_KINDS = new Set([
  'quiz_graded',
  'extra_attempt_granted',
  // الواجب — both directions name a LECTURE, so both resolve their title from
  // the one batched lesson lookup rather than each adding a query of its own.
  'homework_submitted',
  'homework_reviewed',
]);
/** The kinds whose title is resolved from a COURSE at read time. */
const COURSE_KINDS = new Set([
  'payment_approved',
  'payment_rejected',
  'subscription_expiring_soon',
  'subscription_cancelled',
  'payment_submitted',
  'course_completed',
  // Not because a course is what it is ABOUT — the lecture is — but because
  // the link to that lecture is `/courses/:slug/lessons/:id`, and the slug
  // comes from the same batched lookup rather than a query of its own.
  'homework_reviewed',
]);
/**
 * The three STUDENT kinds whose title comes from the ORDER's first line.
 *
 * Deliberately not folded into `COURSE_KINDS` above even though a book order
 * can name a course: an order placed from `/books` has a basket and no course
 * at all (`BookOrder.courseId` is nullable — see the model's own warning), so
 * the course is never the thing to name here. The book is.
 */
const BOOK_ORDER_KINDS = new Set([
  'book_order_shipped',
  'book_order_printing',
  'book_order_delivered',
  'book_order_rejected',
]);

/**
 * In-app notifications: writing them, listing them, and marking them read.
 *
 * ## `emit` takes a transaction client
 *
 * Never the root client. Every caller is already inside the transaction that
 * causes the event — a grade being written, a sitting being granted — and the
 * notification has to live or die with it. A notification about a grade that
 * was rolled back is worse than no notification: the student goes looking for
 * a result that does not exist. This is the same discipline
 * `ViewSessionService` follows for the same reason.
 *
 * ## Titles are resolved on READ, not stored
 *
 * `payload` holds ids and numbers only. A lesson renamed after a notification
 * was written should read with its new name, and storing the title at write
 * time would freeze the old one forever — on top of putting user-facing text
 * in the database, which Global Constraint 4 forbids.
 */
@Injectable()
export class NotificationsService {
  /**
   * `@Optional()` on the fan-out, and only on the fan-out.
   *
   * Writing a notification is the job; delivering it to an already-open tab is
   * an optimisation on top. Nine unit specs construct this service by hand as
   * `new NotificationsService(prisma)` to assert what it WRITES, and three
   * more build cut-down Nest fixtures that list their providers explicitly —
   * none of them is about the live stream, and requiring the dependency turns
   * every one of them into a DI failure that reads as "the route does not
   * exist".
   *
   * The real application always has it: `NotificationsModule` provides it in
   * the same `providers` array as this service. `announce` below is the only
   * caller and it checks — so an instance without one still writes every row
   * and simply does not push.
   */
  constructor(
    private readonly prisma: PrismaService,
    @Optional() private readonly realtime?: NotificationsRealtimeService,
    // `@Optional()` for the same reason `realtime` is: nine unit specs build
    // this service by hand as `new NotificationsService(prisma)`, and none of
    // them is about push. The real application always has it —
    // `NotificationsModule` provides it in the same array as this service.
    @Optional() private readonly push?: PushService,
  ) {}

  /**
   * Writes one notification inside the caller's transaction.
   *
   * `userId` is the SUBJECT — the student being told — which for
   * `extra_attempt_granted` is deliberately not the actor. An admin granting a
   * sitting must not notify themselves.
   */
  async emit(tx: Prisma.TransactionClient, input: EmitInput): Promise<void> {
    const { userId, kind, ...rest } = input;
    await tx.notification.create({
      data: { userId, kind, payload: rest as Prisma.InputJsonValue },
    });
  }

  /**
   * Writes one notification for EVERY user who holds `permission`, inside the
   * caller's transaction, and answers with the ids so the caller can announce
   * to them once it has committed.
   *
   * ## Why a permission and not a role
   *
   * «مين المفروض يعرف إن فيه دفعة مستنية» is answered by the same authority
   * that decides who may open the review screen. Addressing `role: 'admin'`
   * directly would be a second answer to that question, free to disagree with
   * the first the day a narrower staff role exists — and the failure would be
   * silent: the new role gets the screen and never gets told to look at it.
   *
   * ## Why rows and not just a socket event
   *
   * Because most of these arrive while nobody is looking. A fire-and-forget
   * live event reaches the admin who happens to have the tab open at 2am and
   * nobody else; a row is still there in the morning, and the same feed, badge
   * and mark-as-read the student side already has come for free.
   */
  async emitToPermission<K extends EmitInput['kind']>(
    tx: Prisma.TransactionClient,
    permission: string,
    kind: K,
    payload: Omit<Extract<EmitInput, { kind: K }>, 'kind' | 'userId'>,
  ): Promise<string[]> {
    const roles = rolesWithPermission(permission);
    if (roles.length === 0) return [];

    const recipients = await tx.user.findMany({
      where: { role: { in: roles } },
      select: { id: true },
    });
    if (recipients.length === 0) return [];

    // `createMany` rather than N `create`s: this is one event, and one INSERT
    // is what it should cost however many people are told about it.
    await tx.notification.createMany({
      data: recipients.map((recipient) => ({
        userId: recipient.id,
        kind,
        payload: payload as Prisma.InputJsonValue,
      })),
    });

    return recipients.map((recipient) => recipient.id);
  }

  /**
   * `emitToPermission` + `announceAll`, in one call, for a caller with no
   * transaction of its own to extend.
   *
   * `AssistantController` is the reason this exists. `PaymentsService` and
   * `BookOrdersService` call `emitToPermission` from INSIDE the same
   * transaction that creates the row it is about — see either one's own
   * comment for why that matters. `AssistantService` cannot offer the same
   * transaction: its own spec (`assistant.service.spec.ts`) asserts it
   * reaches no Prisma delegate outside `conversation`/`conversationMessage`,
   * which is the strongest statement this product makes about what a
   * stranger's message can touch, and `emitToPermission` needs `user` to
   * resolve recipients. So the notification is a second commit rather than
   * folded into the first — a crash in the gap between them loses an ALERT,
   * never the question itself, which stays fully readable in `/admin/inbox`
   * regardless.
   */
  async notifyPermission<K extends EmitInput['kind']>(
    permission: string,
    kind: K,
    payload: Omit<Extract<EmitInput, { kind: K }>, 'kind' | 'userId'>,
  ): Promise<void> {
    const admins = await this.prisma.$transaction((tx) =>
      this.emitToPermission(tx, permission, kind, payload),
    );
    await this.announceAll(admins);
  }

  async feed(userId: string, limit: number, cursor?: string): Promise<NotificationFeed> {
    assertCursor(cursor);
    const take = limit + 1;

    /*
     * The cursor is a ROW ID, not a timestamp, and the ordering is composite.
     *
     * A `createdAt < cursor` window cannot advance past rows that share a
     * millisecond, and notifications routinely do: three quiz results graded
     * in one submit, or a `read-all` followed immediately by new arrivals.
     * The service's own spec caught it — five notifications paged out as six,
     * with page three repeating page two — because `CURRENT_TIMESTAMP` gave
     * several rows the identical `created_at`.
     *
     * `id` is a uuid7, so it is time-ordered AND unique: ordering by
     * `(createdAt, id)` is total, and Prisma's own `cursor` + `skip: 1`
     * resumes exactly after a known row rather than after a value other rows
     * may also hold. Ties are now impossible by construction rather than
     * unlikely.
     */
    const rows = await this.prisma.notification.findMany({
      // Ownership in the WHERE clause; the route carries no id to tamper with.
      where: { userId },
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      take,
      ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
      select: { id: true, kind: true, payload: true, readAt: true, createdAt: true },
    });

    const page = rows.slice(0, limit);
    const hasMore = rows.length > limit;

    // One lookup for every lesson on the page rather than one per row. The
    // title is resolved here, at read time, so a renamed lesson reads with its
    // new name.
    //
    // Filtered to the kinds that HAVE a lesson: a page made entirely of
    // `conversation_reply` rows must not issue a `findMany` with an empty
    // `in` list, and a row of that kind carrying a stray `lessonId` from a
    // hand-edit must not drag a lookup along with it.
    const lessonIds = [
      ...new Set(
        page
          .filter((row) => LESSON_KINDS.has(row.kind))
          .map((row) => payloadString(row.payload, 'lessonId'))
          .filter(Boolean),
      ),
    ] as string[];

    const lessons = await this.prisma.lesson.findMany({
      where: { id: { in: lessonIds } },
      select: { id: true, title: true },
    });
    const titles = new Map(lessons.map((lesson) => [lesson.id, lesson.title]));

    // Same shape as the lesson lookup above, for every kind a course rather
    // than a lesson is the subject of — `COURSE_KINDS`, which is now six of
    // them. ONE query for the page, however many of those rows it holds.
    const courseIds = [
      ...new Set(
        page
          .filter((row) => COURSE_KINDS.has(row.kind))
          .map((row) => payloadString(row.payload, 'courseId'))
          .filter(Boolean),
      ),
    ] as string[];

    const courses = await this.prisma.course.findMany({
      where: { id: { in: courseIds } },
      select: { id: true, title: true, slug: true },
    });
    const courseTitles = new Map(courses.map((course) => [course.id, course.title]));
    const courseSlugs = new Map(courses.map((course) => [course.id, course.slug]));

    /*
      WHO the admin-facing rows are about.

      One map, keyed by the row's own subject id — a submission id or an order
      id — because the two admin kinds resolve a person from two different
      tables and neither has a `userId` worth trusting on the payload: a book
      order can be placed by someone with no account at all, and its
      `fullName` is the name the parcel is addressed to, which is the name an
      admin needs to read.

      Resolved at read time like every other title on this feed, so a student
      who corrects their name sees it corrected everywhere.
    */
    const submissionIds = page
      .filter((row) => row.kind === 'payment_submitted')
      .map((row) => payloadString(row.payload, 'submissionId'))
      .filter((id): id is string => id !== null);
    const orderIds = page
      .filter((row) => row.kind === 'book_order_placed')
      .map((row) => payloadString(row.payload, 'orderId'))
      .filter((id): id is string => id !== null);
    // Keyed by CONVERSATION id rather than a submission/order id, but the
    // same `names` map — an `assistant_question_received` row never collides
    // with the two above, since ids are uuid7s from different tables.
    const conversationIds = page
      .filter((row) => row.kind === 'assistant_question_received')
      .map((row) => payloadString(row.payload, 'conversationId'))
      .filter((id): id is string => id !== null);
    // «مين اللي بعت» on the admin's homework alert. Keyed by the homework
    // submission id, in the same map for the same reason the comment above
    // gives: these are uuid7s from a different table and cannot collide.
    const homeworkIds = page
      .filter((row) => row.kind === 'homework_submitted')
      .map((row) => payloadString(row.payload, 'submissionId'))
      .filter((id): id is string => id !== null);

    // «طلب شحن المحفظة» — keyed by the top-up id in the same map, for the
    // same reason as the homework ids above: uuid7s from their own table.
    const topupIds = page
      .filter((row) => row.kind === 'wallet_topup_submitted')
      .map((row) => payloadString(row.payload, 'topupId'))
      .filter((id): id is string => id !== null);

    const names = new Map<string, string>();
    if (topupIds.length > 0) {
      const topups = await this.prisma.walletTopup.findMany({
        where: { id: { in: topupIds } },
        select: { id: true, user: { select: { name: true } } },
      });
      for (const topup of topups) names.set(topup.id, topup.user.name);
    }
    if (submissionIds.length > 0) {
      const submissions = await this.prisma.paymentSubmission.findMany({
        where: { id: { in: submissionIds } },
        select: { id: true, user: { select: { name: true } } },
      });
      for (const submission of submissions) names.set(submission.id, submission.user.name);
    }
    if (orderIds.length > 0) {
      const orders = await this.prisma.bookOrder.findMany({
        where: { id: { in: orderIds } },
        select: { id: true, fullName: true },
      });
      for (const order of orders) names.set(order.id, order.fullName);
    }
    if (homeworkIds.length > 0) {
      const submissions = await this.prisma.homeworkSubmission.findMany({
        where: { id: { in: homeworkIds } },
        select: { id: true, user: { select: { name: true } } },
      });
      for (const submission of submissions) names.set(submission.id, submission.user.name);
    }
    if (conversationIds.length > 0) {
      const conversations = await this.prisma.conversation.findMany({
        where: { id: { in: conversationIds } },
        select: { id: true, guestName: true, user: { select: { name: true } } },
      });
      // `guestName` first: a signed-in student's row also carries a `user`
      // relation, but `guestName` is only ever set for a guest, so this never
      // has to choose between two real names for the same row.
      for (const conversation of conversations) {
        names.set(conversation.id, conversation.guestName ?? conversation.user?.name ?? '');
      }
    }

    /*
      «أي كتاب؟» — اسم الكتاب على تلات إشعارات الطالب.

      One query for the whole page, keyed by order id, exactly like `names`
      above: an inbox showing twenty shipped orders must not become twenty
      lookups, and the fan-out here is worse than it looks because a single
      order can hold several lines.

      `orderBy` is `titleAr` — the SAME order `bookOrderSelect` and both admin
      list queries in `book-orders.service.ts` use — so «أول سطر» means the
      same line here as it does on the order card the student is being sent to.
      Ordering by `orderId` first is only so the scan below can keep the first
      row it sees per order.

      An order whose lines are all gone (an admin rewrote the basket and
      removed the last one) yields NO entry, and `toEntry` falls back to the
      empty string rather than dropping the row: «الكتاب وصلك» with no title is
      still the fact the student was waiting for, and the copy is written with
      the name at the end so the sentence survives it.
    */
    const bookOrderIds = [
      ...new Set(
        page
          .filter((row) => BOOK_ORDER_KINDS.has(row.kind))
          .map((row) => payloadString(row.payload, 'orderId'))
          .filter((id): id is string => id !== null),
      ),
    ];

    const bookTitles = new Map<string, string>();
    const bookOrderDays = new Map<string, number>();
    if (bookOrderIds.length > 0) {
      /* Two reads over the same id set rather than one join: the titles come
         from the LINES (one row per book) and the governorate from the ORDER
         (one row), and folding them together would return the order's
         governorate once per line for nothing. */
      const [lines, orders] = await Promise.all([
        this.prisma.bookOrderItem.findMany({
          where: { orderId: { in: bookOrderIds } },
          orderBy: [{ orderId: 'asc' }, { titleAr: 'asc' }],
          select: { orderId: true, titleAr: true },
        }),
        this.prisma.bookOrder.findMany({
          where: { id: { in: bookOrderIds } },
          select: { id: true, governorateCode: true },
        }),
      ]);
      for (const line of lines) {
        if (!bookTitles.has(line.orderId)) bookTitles.set(line.orderId, line.titleAr);
      }
      for (const order of orders) {
        bookOrderDays.set(order.id, deliveryDaysFor(order.governorateCode));
      }
    }

    /*
      «إنت على اللوحة» — الصف نفسه، مش نسخة منه.
      
      المركز والسبب والتاريخ كلهم بيتعدّلوا بعد ما الإشعار يتكتب، فبيتقروا من
      `honor_board_pins` هنا. ريكويست واحد للصفحة كلها، زي `names` فوق.
      
      صف اتمسح مابيرجّعش حاجة، و`toEntry` بيرمي الإشعار — «مبروك، اسمك على
      اللوحة» على تكريم اتشال بقى جملة غلط، ومش فيه حاجة تودّي لها.
    */
    const honorPinIds = [
      ...new Set(
        page
          .filter((row) => row.kind === 'honor_board_listed')
          .map((row) => payloadString(row.payload, 'pinId'))
          .filter((id): id is string => id !== null),
      ),
    ];

    const honorPins = new Map<string, HonorPinFacts>();
    if (honorPinIds.length > 0) {
      const pins = await this.prisma.honorBoardPin.findMany({
        where: { id: { in: honorPinIds } },
        select: {
          id: true,
          honoredAt: true,
          rank: true,
          reason: true,
          course: { select: { year: true, forGeneral: true, forLanguages: true, system: { select: { slug: true } } } },
          user: {
            select: { studentProfile: { select: { year: true, schoolStream: true } } },
          },
        },
      });
      for (const pin of pins) {
        honorPins.set(pin.id, {
          day: honorDayKey(pin.honoredAt),
          rank: pin.rank,
          reason: pin.reason,
          courseLabel: pin.course
            ? courseChip(pin.course)
            : chipFromProfile(pin.user.studentProfile),
        });
      }
    }

    /*
      «الإجابة الصح غالبًا متسجّلة غلط» — the stem, the two options and the
      quiz's lecture, all read fresh: a stem corrected after the alert should
      read corrected. One query per table for the whole page, like the maps
      above. A version since deleted drops the row — there is no question
      left to open.
    */
    const suspectRows = page.filter((row) => row.kind === 'suspect_key');
    const suspectFacts = new Map<string, SuspectKeyFacts>();
    if (suspectRows.length > 0) {
      const versionIds = [
        ...new Set(
          suspectRows
            .map((row) => payloadString(row.payload, 'questionVersionId'))
            .filter((id): id is string => id !== null),
        ),
      ];
      const quizIds = [
        ...new Set(
          suspectRows
            .map((row) => payloadString(row.payload, 'quizId'))
            .filter((id): id is string => id !== null),
        ),
      ];
      const [versions, quizzes] = await Promise.all([
        this.prisma.questionVersion.findMany({
          where: { id: { in: versionIds } },
          select: {
            id: true,
            bankEntryId: true,
            stemHtml: true,
            options: { orderBy: { position: 'asc' }, select: { id: true, bodyHtml: true, fraction: true } },
          },
        }),
        this.prisma.quiz.findMany({
          where: { id: { in: quizIds } },
          select: { id: true, lesson: { select: { title: true } } },
        }),
      ]);
      const versionById = new Map(versions.map((version) => [version.id, version]));
      const quizTitles = new Map(quizzes.map((quiz) => [quiz.id, quiz.lesson.title]));
      for (const row of suspectRows) {
        const versionId = payloadString(row.payload, 'questionVersionId');
        const pickedOptionId = payloadString(row.payload, 'pickedOptionId');
        const picks = payloadNumber(row.payload, 'picks');
        const answers = payloadNumber(row.payload, 'answers');
        const version = versionId ? versionById.get(versionId) : undefined;
        if (!version || !pickedOptionId || picks === null || answers === null) continue;
        const options = version.options.map((option) => ({ ...option, fraction: Number(option.fraction) }));
        const texts = optionTexts({ options }, pickedOptionId);
        suspectFacts.set(row.id, {
          questionVersionId: version.id,
          bankEntryId: version.bankEntryId,
          quizTitle: quizTitles.get(payloadString(row.payload, 'quizId') ?? '') ?? '',
          stemText: stemExcerpt(version.stemHtml),
          pickedText: texts.picked,
          keyText: texts.key,
          picks,
          answers,
        });
      }
    }

    // «نزل فيديو جديد» — titles as the watcher last saw them, one query a page.
    const youtubeIds = page
      .filter((row) => row.kind === 'youtube_new_video')
      .map((row) => payloadString(row.payload, 'videoId'))
      .filter((id): id is string => id !== null);
    const youtubeTitles = new Map<string, string>();
    if (youtubeIds.length > 0) {
      const videos = await this.prisma.youtubeVideo.findMany({
        where: { videoId: { in: [...new Set(youtubeIds)] } },
        select: { videoId: true, title: true },
      });
      for (const video of videos) youtubeTitles.set(video.videoId, video.title);
    }

    const entries = page
      .map((row) =>
        toEntry(
          row,
          titles,
          courseTitles,
          courseSlugs,
          names,
          bookTitles,
          bookOrderDays,
          honorPins,
          suspectFacts,
          youtubeTitles,
        ),
      )
      // A notification whose lesson has since been deleted has nothing left to
      // point at. Dropping it beats rendering a row that navigates to a 404 —
      // and beats crashing the feed on a title that is not there.
      .filter((entry): entry is StudentNotification => entry !== null);

    // The LAST ROW OF THE PAGE, not of `entries` — a row dropped by
    // `toEntry` (an incomplete payload, an unknown kind) still has to advance
    // the cursor, or the next request asks for the same window again and the
    // feed stops dead at the first unrenderable row.
    return {
      entries,
      nextCursor: hasMore && page.length > 0 ? page[page.length - 1]!.id : null,
    };
  }

  /**
   * Pushes whatever this user's newest notification is down their open
   * streams, with the current unread count beside it.
   *
   * ## Why this is separate from `emit`, and called AFTER the transaction
   *
   * `emit` writes inside the caller's transaction, on purpose — a notification
   * about a grade that was rolled back is worse than none. Publishing from in
   * there would announce events that never happened: the row disappears with
   * the rollback and the browser is left showing a notification whose id
   * 404s, and a badge count that is wrong until the next poll.
   *
   * So the announcement is a separate, explicit step the caller takes once the
   * write is durable. It re-reads rather than being handed the row, which
   * costs one small query and buys the guarantee that what is streamed is
   * byte-identical to what a `GET /api/me/notifications` would return —
   * including the read-time title resolution, which `emit` never performs.
   *
   * Never throws: see `NotificationsRealtimeService`. A failed announcement
   * degrades to "arrives on the next poll", and must not fail the request that
   * caused it.
   */
  async announce(userId: string): Promise<void> {
    try {
      const [feed, unread] = await Promise.all([
        this.feed(userId, 1),
        this.unreadCount(userId),
      ]);
      const notification = feed.entries[0];
      // Nothing renderable at the head of the feed — an unknown kind, or a
      // payload the reader dropped. The badge is still worth correcting, but
      // there is no event to describe, so this stays quiet rather than
      // inventing one.
      if (!notification) return;
      // Absent only in a test fixture — see the constructor.
      await this.realtime?.publish(userId, { type: 'notification', notification, unread });

      /*
       * Web Push — the leg that reaches a browser with no tab open at all.
       * `pushPayloadFor` returns `null` for a kind nobody has decided is
       * worth waking a phone for — which is most STUDENT kinds, the three
       * الكتاب الورقي ones being the exception, and a no-op for them anyway
       * until a student-side UI subscribes a phone. `PushService.notifyUser`
       * is itself a no-op wherever this user holds
       * no subscription or the deployment never configured VAPID keys — see
       * both of their own headers. Reusing the ALREADY-RESOLVED `notification`
       * from `feed()` above means no second query: whatever title/course/
       * student-name the realtime toast just rendered is exactly what gets
       * pushed.
       */
      const push = pushPayloadFor(notification);
      if (push) await this.push?.notifyUser(userId, push);
    } catch {
      // Deliberately swallowed. The caller has already committed.
    }
  }

  /** `announce` for several recipients at once — the admin fan-out, where one
   *  event is told to everybody holding a permission. */
  async announceAll(userIds: readonly string[]): Promise<void> {
    await Promise.all(userIds.map((userId) => this.announce(userId)));
  }

  /**
   * «The `queue` list moved» — to every admin tab allowed to see it, however
   * many admins there are, as one publish. See `LIVE_QUEUES` for what a queue
   * frame is and is not.
   *
   * Like `announce`: AFTER the caller's commit, never inside it, and never
   * throws — a screen that misses this frame catches up on its next poll, and
   * a payment must not fail over a list that redraws late. Absent `realtime`
   * (the hand-built fixtures, see the constructor) it does nothing at all.
   */
  async announceQueue(queue: LiveQueue, waiting: number): Promise<void> {
    await this.realtime?.publishQueue(queue, waiting);
  }

  /**
   * «A conversation moved» — the open chat on both sides and the inbox list
   * redraw now instead of on the next page load. See the `chat` frame in
   * `NotificationEventSchema`.
   *
   * Same rules as `announceQueue`: AFTER the caller's commit (a frame that
   * arrives before the row does makes the screen re-read the old thread),
   * never throws, and a no-op without `realtime`.
   */
  async announceChat(
    conversationId: string,
    ownerUserId: string | null,
    author?: 'visitor' | 'admin',
  ): Promise<void> {
    await this.realtime?.publishChat(conversationId, ownerUserId, author);
  }

  /** «جارٍ الكتابة…» — see the `typing` frame. Never throws. */
  async announceTyping(
    conversationId: string,
    from: 'visitor' | 'admin',
    ownerUserId: string | null,
  ): Promise<void> {
    await this.realtime?.publishTyping(conversationId, from, ownerUserId);
  }

  async unreadCount(userId: string): Promise<number> {
    return this.prisma.notification.count({ where: { userId, readAt: null } });
  }

  /**
   * `updateMany` with the user id in the WHERE, not `update` by id.
   *
   * A guessed id belonging to someone else updates ZERO rows and returns
   * quietly, rather than either mutating their row or throwing a 404 that
   * confirms the id exists. `readAt: null` in the filter also makes this
   * idempotent — marking an already-read notification does not move its
   * timestamp, so "when did I read this" stays true.
   */
  async markRead(userId: string, id: string): Promise<void> {
    await this.prisma.notification.updateMany({
      where: { id, userId, readAt: null },
      data: { readAt: new Date() },
    });
  }

  async markAllRead(userId: string): Promise<void> {
    await this.prisma.notification.updateMany({
      where: { userId, readAt: null },
      data: { readAt: new Date() },
    });
  }
}

interface NotificationRow {
  id: string;
  kind: string;
  payload: Prisma.JsonValue;
  readAt: Date | null;
  createdAt: Date;
}

function payloadString(payload: Prisma.JsonValue, key: string): string | null {
  if (typeof payload !== 'object' || payload === null || Array.isArray(payload)) return null;
  const value = (payload as Record<string, unknown>)[key];
  return typeof value === 'string' ? value : null;
}

function payloadNumber(payload: Prisma.JsonValue, key: string): number | null {
  if (typeof payload !== 'object' || payload === null || Array.isArray(payload)) return null;
  const value = (payload as Record<string, unknown>)[key];
  return typeof value === 'number' ? value : null;
}

function payloadBoolean(payload: Prisma.JsonValue, key: string): boolean | null {
  if (typeof payload !== 'object' || payload === null || Array.isArray(payload)) return null;
  const value = (payload as Record<string, unknown>)[key];
  return typeof value === 'boolean' ? value : null;
}

/**
 * `payload` is `jsonb`, so nothing about its shape is guaranteed by the type
 * system — a row written by an older version of the emitter, or by hand, can
 * be missing a field. Every read is therefore checked, and a row that cannot
 * be completed returns `null` and is dropped from the feed rather than
 * producing an entry that fails the contract's parse and takes the whole page
 * down with it.
 */
function toEntry(
  row: NotificationRow,
  titles: Map<string, string>,
  courseTitles: Map<string, string>,
  courseSlugs: Map<string, string>,
  /** Subject id (a submission or an order) → the person's name. */
  names: Map<string, string>,
  /** Book order id → the title of its first line; missing for an order with
   *  no lines left, which is not a reason to drop the row. */
  bookTitles: Map<string, string>,
  bookOrderDays: Map<string, number>,
  /** Pin id → the place, the reason and the round, read fresh — all three are
   *  editable after the row is written. Missing for a pin since deleted. */
  honorPins: Map<string, HonorPinFacts>,
  /** Notification row id → its resolved texts. Missing when the version is gone. */
  suspectFacts: Map<string, SuspectKeyFacts>,
  /** Video id → its title. Missing for a video the channel no longer has. */
  youtubeTitles: Map<string, string> = new Map(),
): StudentNotification | null {
  const base = {
    id: row.id,
    createdAt: row.createdAt.toISOString(),
    readAt: row.readAt?.toISOString() ?? null,
  };

  /*
   * The kinds with no lesson are handled BEFORE the lesson is resolved.
   *
   * `conversation_reply` used to be impossible to express here: the function
   * opened by demanding a `lessonId` and dropping the row without one, so a
   * reply notification would have been silently filtered out of every feed —
   * the exact failure mode this function's own header warns about, arriving
   * from the opposite direction.
   */
  if (row.kind === 'conversation_reply') {
    const conversationId = payloadString(row.payload, 'conversationId');
    if (!conversationId) return null;
    return { ...base, kind: 'conversation_reply', conversationId };
  }

  // «رسايل م. أيمن» — also lessonless, and for a stronger reason than the
  // reply above: the message may be about a lesson, a quiz, or nothing at all
  // (a group invitation), so there is no one id it could carry.
  if (row.kind === 'instructor_message') {
    const conversationId = payloadString(row.payload, 'conversationId');
    if (!conversationId) return null;
    return {
      ...base,
      kind: 'instructor_message',
      conversationId,
      // A row written before the field existed, or by a newer build with a
      // kind this one has not heard of, still renders — the feed falls back to
      // generic copy rather than dropping a message from the instructor.
      outreachKind: payloadString(row.payload, 'outreachKind') ?? '',
    };
  }

  if (row.kind === 'payment_approved') {
    const courseId = payloadString(row.payload, 'courseId');
    // `null` for an approved TERM purchase — see `PaymentApprovedNotificationSchema`'s
    // own note. Not required below, unlike `courseId`: a term grant genuinely
    // has no date, and dropping the notification for that reason would hide
    // a real event from the feed.
    const validUntil = payloadString(row.payload, 'validUntil');
    if (!courseId) return null;
    const courseTitle = courseTitles.get(courseId);
    const courseSlug = courseSlugs.get(courseId);
    if (!courseTitle || !courseSlug) return null;
    return { ...base, kind: 'payment_approved', courseId, courseTitle, courseSlug, validUntil };
  }

  if (row.kind === 'payment_rejected') {
    const courseId = payloadString(row.payload, 'courseId');
    const reason = payloadString(row.payload, 'reason');
    if (!courseId || !reason) return null;
    const courseTitle = courseTitles.get(courseId);
    const courseSlug = courseSlugs.get(courseId);
    if (!courseTitle || !courseSlug) return null;
    return { ...base, kind: 'payment_rejected', courseId, courseTitle, courseSlug, reason };
  }

  if (row.kind === 'payment_submitted') {
    const submissionId = payloadString(row.payload, 'submissionId');
    const courseId = payloadString(row.payload, 'courseId');
    if (!submissionId || !courseId) return null;
    const courseTitle = courseTitles.get(courseId);
    const courseSlug = courseSlugs.get(courseId);
    if (!courseTitle || !courseSlug) return null;
    return {
      ...base,
      kind: 'payment_submitted',
      submissionId,
      courseId,
      courseTitle,
      courseSlug,
      // Resolved at read time like every title on this feed — see
      // `names`. Falls back to the empty string rather than dropping the
      // row: an admin still needs to know a payment is waiting even if the
      // account behind it has since been deleted.
      studentName: names.get(submissionId) ?? '',
    };
  }

  /*
   * «المحفظة» — none of the three names a lesson or a course, so they are
   * answered here, before the lesson lookup below would drop them.
   */
  if (row.kind === 'youtube_new_video') {
    const videoId = payloadString(row.payload, 'videoId');
    if (!videoId) return null;
    return { ...base, kind: 'youtube_new_video', videoId, title: youtubeTitles.get(videoId) ?? '' };
  }

  // «لايف دلوقتي» — everything it needs is in the payload.
  if (row.kind === 'live_started') {
    const liveId = payloadString(row.payload, 'liveId');
    if (!liveId) return null;
    return { ...base, kind: 'live_started', liveId, title: payloadString(row.payload, 'title') ?? '' };
  }

  if (row.kind === 'video_key_burst') {
    const studentId = payloadString(row.payload, 'studentId');
    const videos = payloadNumber(row.payload, 'videos');
    if (!studentId || videos === null) return null;
    return {
      ...base,
      kind: 'video_key_burst',
      studentId,
      studentName: payloadString(row.payload, 'studentName') ?? '',
      videos,
    };
  }

  if (row.kind === 'suspect_key') {
    const facts = suspectFacts.get(row.id);
    return facts ? { ...base, kind: 'suspect_key', ...facts } : null;
  }

  if (row.kind === 'wallet_topup_submitted') {
    const topupId = payloadString(row.payload, 'topupId');
    const amountCents = payloadNumber(row.payload, 'amountCents');
    if (!topupId || amountCents === null) return null;
    return {
      ...base,
      kind: 'wallet_topup_submitted',
      topupId,
      amountCents,
      // An account deleted since still leaves a request worth knowing about.
      studentName: names.get(topupId) ?? '',
    };
  }

  if (row.kind === 'essay_marked') {
    const submissionId = payloadString(row.payload, 'submissionId');
    const essayId = payloadString(row.payload, 'essayId');
    const mark = payloadNumber(row.payload, 'mark');
    const maxMarks = payloadNumber(row.payload, 'maxMarks');
    if (!submissionId || !essayId || mark === null || maxMarks === null) return null;
    return { ...base, kind: 'essay_marked', submissionId, essayId, mark, maxMarks };
  }

  if (row.kind === 'wallet_credited') {
    const amountCents = payloadNumber(row.payload, 'amountCents');
    const source = payloadString(row.payload, 'source');
    if (amountCents === null) return null;
    if (source !== 'topup' && source !== 'admin' && source !== 'refund') return null;
    return { ...base, kind: 'wallet_credited', amountCents, source };
  }

  if (row.kind === 'wallet_topup_rejected') {
    const topupId = payloadString(row.payload, 'topupId');
    const amountCents = payloadNumber(row.payload, 'amountCents');
    const reason = payloadString(row.payload, 'reason');
    if (!topupId || amountCents === null || !reason) return null;
    return { ...base, kind: 'wallet_topup_rejected', topupId, amountCents, reason };
  }

  if (row.kind === 'book_order_placed') {
    const orderId = payloadString(row.payload, 'orderId');
    if (!orderId) return null;
    return { ...base, kind: 'book_order_placed', orderId, studentName: names.get(orderId) ?? '' };
  }

  /*
   * الكتاب الورقي — الطالب. تلات لحظات، نفس الشكل.
   *
   * `bookTitle` falls back to the empty string instead of returning `null` the
   * way a missing lesson title does above, and the difference is deliberate: a
   * notification whose LESSON was deleted has nothing left to point at, while
   * an order whose lines were rewritten still exists, still has a status, and
   * is still exactly where the student is being sent. The copy carries the
   * name at the end of the sentence for this case.
   */
  if (row.kind === 'book_order_shipped') {
    const orderId = payloadString(row.payload, 'orderId');
    if (!orderId) return null;
    return {
      ...base,
      kind: 'book_order_shipped',
      orderId,
      bookTitle: bookTitles.get(orderId) ?? '',
      /* Falls back to the LONGER promise when the order is gone. Four days
         quoted to Cairo is a parcel that arrives early; three quoted to أسوان
         is a complaint on day four. Same rule as `deliveryDays` itself. */
      deliveryDays: bookOrderDays.get(orderId) ?? 4,
    };
  }

  if (row.kind === 'book_order_printing') {
    const orderId = payloadString(row.payload, 'orderId');
    if (!orderId) return null;
    return {
      ...base,
      kind: 'book_order_printing',
      orderId,
      bookTitle: bookTitles.get(orderId) ?? '',
    };
  }

  if (row.kind === 'book_order_delivered') {
    const orderId = payloadString(row.payload, 'orderId');
    if (!orderId) return null;
    return {
      ...base,
      kind: 'book_order_delivered',
      orderId,
      bookTitle: bookTitles.get(orderId) ?? '',
    };
  }

  if (row.kind === 'book_order_rejected') {
    const orderId = payloadString(row.payload, 'orderId');
    // Required, exactly as on `payment_rejected` — and the requirement is
    // already true three layers down (`RejectBookOrderSchema`, the DTO, and
    // the `book_orders_rejection_has_a_reason` check constraint), so a row
    // reaching here without one was not written by this build.
    const reason = payloadString(row.payload, 'reason');
    if (!orderId || !reason) return null;
    return {
      ...base,
      kind: 'book_order_rejected',
      orderId,
      bookTitle: bookTitles.get(orderId) ?? '',
      reason,
    };
  }

  if (row.kind === 'assistant_question_received') {
    const conversationId = payloadString(row.payload, 'conversationId');
    if (!conversationId) return null;
    return {
      ...base,
      kind: 'assistant_question_received',
      conversationId,
      // Snapshotted at write time — see `EmitInput`'s own note on why this
      // kind is the one exception to "resolved at read time".
      preview: payloadString(row.payload, 'preview') ?? '',
      studentName: names.get(conversationId) ?? '',
    };
  }

  if (row.kind === 'subscription_expiring_soon') {
    const courseId = payloadString(row.payload, 'courseId');
    const validUntil = payloadString(row.payload, 'validUntil');
    if (!courseId || !validUntil) return null;
    const courseTitle = courseTitles.get(courseId);
    const courseSlug = courseSlugs.get(courseId);
    if (!courseTitle || !courseSlug) return null;
    return { ...base, kind: 'subscription_expiring_soon', courseId, courseTitle, courseSlug, validUntil };
  }

  if (row.kind === 'course_completed') {
    const courseId = payloadString(row.payload, 'courseId');
    if (!courseId) return null;
    // Resolved from the batched `courses` lookup above — this kind is in
    // `COURSE_KINDS`, so its id was in that one query, not a lookup of its
    // own. A course deleted since drops the row rather than rendering a
    // congratulation for something with no name and nowhere to go.
    const courseTitle = courseTitles.get(courseId);
    const courseSlug = courseSlugs.get(courseId);
    if (!courseTitle || !courseSlug) return null;
    return { ...base, kind: 'course_completed', courseId, courseTitle, courseSlug };
  }

  if (row.kind === 'subscription_cancelled') {
    const courseId = payloadString(row.payload, 'courseId');
    const reason = payloadString(row.payload, 'reason');
    if (!courseId || !reason) return null;
    const courseTitle = courseTitles.get(courseId);
    const courseSlug = courseSlugs.get(courseId);
    if (!courseTitle || !courseSlug) return null;
    return { ...base, kind: 'subscription_cancelled', courseId, courseTitle, courseSlug, reason };
  }

  /*
   * ⚠️ فوق بوابة الدرس اللي تحت، مش جوّه الـ`switch` بتاعها.
   *
   * التكريم مالوش `lessonId`، و`if (!lessonId) return null` بترمي أي صف
   * مالوش واحد **قبل** ما الـ`switch` يشتغل أصلًا. لما الكيس ده كان جوّه،
   * الإشعار كان بيتكتب في الداتابيز، والعدّاد الأحمر كان بيعدّه، والفيد
   * كان بيرميه — الطالبة تدوس على «٩+» وتلاقي الشاشة زي ما هي.
   */
  if (row.kind === 'honor_board_listed') {
    const pinId = payloadString(row.payload, 'pinId');
    if (!pinId) return null;
    const facts = honorPins.get(pinId);
    // التكريم اتشال. «مبروك، اسمك على لوحة الشرف» على حاجة مابقتش موجودة
    // جملة غلط، ومفيش حتة تودّي لها.
    if (!facts) return null;
    return { ...base, kind: 'honor_board_listed', pinId, ...facts };
  }

  const lessonId = payloadString(row.payload, 'lessonId');
  if (!lessonId) return null;

  const lessonTitle = titles.get(lessonId);
  if (!lessonTitle) return null;

  const shared = { ...base, lessonId, lessonTitle };

  switch (row.kind) {
    case 'quiz_graded': {
      const attemptId = payloadString(row.payload, 'attemptId');
      const scorePercent = payloadNumber(row.payload, 'scorePercent');
      if (!attemptId || scorePercent === null) return null;
      return {
        ...shared,
        kind: 'quiz_graded',
        attemptId,
        scorePercent: Math.round(Math.min(Math.max(scorePercent, 0), 100)),
        passed: payloadBoolean(row.payload, 'passed'),
        // `?? 0` and not a required read: every row written before the field
        // existed is a finished paper, and dropping those rows out of the
        // feed (which is what returning `null` here does) would blank the
        // notification history of every student on the platform.
        pendingOutOf: Math.max(payloadNumber(row.payload, 'pendingOutOf') ?? 0, 0),
      };
    }
    case 'extra_attempt_granted':
      return { ...shared, kind: 'extra_attempt_granted' };
    case 'homework_submitted': {
      const submissionId = payloadString(row.payload, 'submissionId');
      if (!submissionId) return null;
      return {
        ...shared,
        kind: 'homework_submitted',
        submissionId,
        // Resolved at read time from the batched lookup above; an account
        // deleted since renders an empty name rather than dropping an alert
        // about work that is still sitting in the queue.
        studentName: names.get(submissionId) ?? '',
      };
    }
    case 'homework_reviewed': {
      const submissionId = payloadString(row.payload, 'submissionId');
      const homeworkStatus = payloadString(row.payload, 'homeworkStatus');
      const courseId = payloadString(row.payload, 'courseId');
      if (!submissionId || !courseId) return null;
      const courseSlug = courseSlugs.get(courseId);
      if (!courseSlug) return null;
      // Anything other than the two verdicts is a row this build cannot
      // render honestly — «اتصحّح» with no verdict says nothing.
      if (homeworkStatus !== 'accepted' && homeworkStatus !== 'needs_work') return null;
      return {
        ...shared,
        kind: 'homework_reviewed',
        submissionId,
        courseSlug,
        homeworkStatus,
        grade: payloadNumber(row.payload, 'grade'),
      };
    }
    default:
      // A kind this build does not know about — a row written by a newer
      // deployment during a rolling release. Dropped, not crashed.
      return null;
  }
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Cursors come from a URL and are attacker-controlled.
 *
 * The column is `uuid`, so a non-UUID string reaching Prisma's `cursor` is a
 * driver-level cast error — a 500 for what is really a malformed request.
 * Rejecting it here makes it the 400 it always was.
 */
function assertCursor(cursor?: string): void {
  if (cursor !== undefined && !UUID.test(cursor)) {
    throw new BadRequestException('cursor is not a valid notification id');
  }
}

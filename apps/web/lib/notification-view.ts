import { copy } from '@ayman/contracts/copy';
import { liveCopy } from '@ayman/contracts/copy/live';
import { formatCopy, formatMark } from '@ayman/contracts/format';
import type { StudentNotification } from '@ayman/contracts/notifications';
import { ASSISTANT_OPEN_PARAM } from './assistant-mount';
import { MY_BOOK_ORDERS_HREF } from './book-order-view';
import { reviewHref } from './quiz-links';
import { IS_AYMAN } from './tenant';

/**
 * Turning a notification row into a sentence and a destination.
 *
 * Pure functions in their own module so both the panel and the full page
 * render the same words and link to the same place — and so the mapping is
 * testable without a render. The API deliberately sends no prose (see
 * `packages/contracts/src/notifications.ts`); this is where it becomes prose.
 */

export interface NotificationView {
  title: string;
  /** A short qualifier under the title. `null` when the title says it all. */
  detail: string | null;
  /**
   * The line under the title naming WHAT this is about.
   *
   * It used to be read straight off the row as `entry.lessonTitle` by both
   * renderers, which quietly assumed every notification is about a lesson.
   * `conversation_reply` is not, and that assumption became a type error the
   * moment it landed — in two components rather than here, where the mapping
   * from row to prose already lives.
   */
  subtitle: string;
  href: string;
}

const c = copy.notifications;

/**
 * What a message from the instructor is called on a stack that is not his —
 * the gate for every row in this file that names him.
 *
 * ## Why `IS_AYMAN` and not `tenantName()`
 *
 * `tenantName(fallback)` swaps a NAME and cannot reach inside a sentence.
 * Every line gated below has the name welded into the middle of one —
 * «مهندس أيمن ردّ على سؤالك», «مهندس أيمن شاف نتيجتك», «باقي {marks} درجة عند
 * مهندس أيمن» — so there is nothing for it to substitute, and a stack with no
 * `TENANT_DISPLAY_NAME` would in any case be putting «المنصة» in front of a
 * verb inflected for a masculine person. `lib/seo/metadata.ts` hit the same
 * wall on `copy.seo.defaultTitle` and answered it the same way: his stack
 * returns the literal byte for byte, any other stack gets a different string.
 *
 * ## Why it is an existing copy entry
 *
 * «رسالة جديدة» is already the eyebrow on the dashboard card that announces
 * this very message (`copy.dashboard.instructorMessage`), so nothing new is
 * written here — Global Constraint 4 keeps the voice in one place, and a
 * sentence invented in a lib module is a second place.
 *
 * ⚠️ WHAT IT COSTS, stated plainly: a tenant's four per-kind lead-ins («شاف
 * نتيجتك», «فاكرك بالكويز», «بعتلك كلمتين», «عازمك على جروب الواتساب») all
 * collapse to this one line, and the per-kind distinction — which exists so a
 * student can tell at a glance whether a message is worth opening now — is
 * gone on their stack. The fix that would restore it is not available from
 * here: it needs `{instructor}` placeholders in `copy/ar.ts`, the way
 * `copy/outreach.ts` now carries one, plus a `tenant.ts` that can say whether
 * this deployment has a REAL name rather than the «المنصة» placeholder. Until
 * then, less is the safe direction.
 */
const NEW_MESSAGE = copy.dashboard.instructorMessage.eyebrow;

export function describeNotification(entry: StudentNotification): NotificationView {
  switch (entry.kind) {
    case 'quiz_graded':
      /*
       * Two rows, one kind, told apart by `pendingOutOf`.
       *
       * The kind fires at SUBMIT, before any human has read the paper — so on
       * a midterm with 50 marks of essay outstanding this card said «اتصحّحت
       * ورقتك — الدرجة ٤٨٪» about work nobody had marked, quoting a
       * provisional total (`gradeAttempt` scores an ungraded answer zero) as
       * a final one. A student who opens the bell and reads that has already
       * had the fright the results screen was fixed to prevent.
       *
       * So a row with marks outstanding is a RECEIPT: what was marked, and
       * how much is still coming. `ManualGradingService.grade` emits the
       * second row — this same kind with `pendingOutOf: 0` and the real
       * percentage — the moment the last answer is marked, which is where the
       * «هيتبعتلك» on the results screen lands.
       */
      if (entry.pendingOutOf > 0) {
        return {
          title: c.quizGradedPartial,
          /*
           * ⚠️ «باقي {marks} درجة عند مهندس أيمن» — the name is the last word
           * of the sentence, and dropping the qualifier drops the outstanding
           * mark count with it on a tenant's stack.
           *
           * Accepted, because the title above («سلّمت الامتحان — الاختياري
           * اتصحّح») already says the essay half is still coming, and the
           * results screen states the exact number where the student acts on
           * it — `copy.quiz.pendingRowMeta` and `pendingWillArrive`, neither
           * of which names anyone. A row that said «باقي ٥٠ درجة عند مهندس
           * أيمن» to another instructor's student is a receipt for a paper
           * marked by someone who has never seen it.
           */
          detail: IS_AYMAN
            ? formatCopy(c.quizGradedPartialDetail, {
                marks: formatMark(entry.pendingOutOf),
              })
            : null,
          subtitle: entry.lessonTitle,
          href: reviewHref(entry.lessonId, entry.attemptId),
        };
      }
      return {
        title: formatCopy(c.quizGraded, { score: entry.scorePercent }),
        // `passed` is nullable on the wire; a missing verdict renders no
        // qualifier rather than guessing one from the score, because the pass
        // mark is per-quiz and this row does not carry it.
        detail:
          entry.passed === null ? null : entry.passed ? c.quizGradedPassed : c.quizGradedFailed,
        subtitle: entry.lessonTitle,
        href: reviewHref(entry.lessonId, entry.attemptId),
      };

    case 'extra_attempt_granted':
      return {
        title: c.extraAttempt,
        detail: null,
        subtitle: entry.lessonTitle,
        // The quiz's intro page, not a new attempt: starting a graded exam is
        // never something a link does. That page owns the button.
        href: `/quizzes/${entry.lessonId}`,
      };

    case 'conversation_reply':
      return {
        // «مهندس أيمن ردّ على سؤالك» — a name and a verb inflected for him.
        // The subtitle below is `copy.assistant.title` («مساعد المنصة»), which
        // names nobody, so a tenant's row still reads as "a new message, in
        // the assistant" and the thread behind the tap is the reply itself.
        title: IS_AYMAN ? c.conversationReply : NEW_MESSAGE,
        detail: null,
        subtitle: copy.assistant.title,
        /*
         * The thread lives in the widget, not on a page of its own — so this
         * links to the dashboard carrying the flag that opens it there. A
         * `/conversations/:id` route would be a second place to read the same
         * messages, and the student would have two inboxes.
         */
        href: `/dashboard?${ASSISTANT_OPEN_PARAM}=1`,
      };

    case 'instructor_message':
      return {
        // The lead-in is chosen by WHY he wrote, so a student can tell at a
        // glance whether this is their result or a reminder about the group.
        // An unknown kind — a row written by a newer deployment mid-release —
        // falls back to the generic line rather than being dropped: a message
        // from the instructor is the last thing this feed should swallow.
        // ⚠️ All five of these name him — the four per-kind lead-ins and the
        // generic fallback alike — so the whole lookup is behind the gate
        // rather than each entry of it. See `NEW_MESSAGE` for what a tenant
        // loses and why the alternative is worse.
        title: IS_AYMAN
          ? (INSTRUCTOR_LEAD_INS[entry.outreachKind] ?? c.instructorMessage)
          : NEW_MESSAGE,
        detail: null,
        // «محادثتك مع مهندس أيمن» names him too. `copy.assistant.title`
        // («مساعد المنصة») is where the thread lives on any stack and is what
        // the `conversation_reply` row above already uses as its subtitle, so
        // a tenant's two message rows stay consistent with each other.
        subtitle: IS_AYMAN ? copy.assistant.thread.title : copy.assistant.title,
        // Same destination as a reply, and for the same reason: the thread
        // lives in the widget, and a `/conversations/:id` route would give the
        // student two inboxes showing one conversation.
        href: `/dashboard?${ASSISTANT_OPEN_PARAM}=1`,
      };

    case 'payment_approved':
      return {
        title: formatCopy(c.paymentApproved, { course: entry.courseTitle }),
        detail: null,
        subtitle: entry.courseTitle,
        href: `/courses/${entry.courseSlug}`,
      };

    case 'payment_rejected':
      return {
        title: formatCopy(c.paymentRejected, { course: entry.courseTitle }),
        // The admin's own explanation, shown as the qualifier under the
        // title — same idea as `quizGradedPassed`/`quizGradedFailed`, but the
        // text is not from a fixed vocabulary this time.
        detail: entry.reason,
        subtitle: entry.courseTitle,
        href: `/courses/${entry.courseSlug}`,
      };

    case 'subscription_expiring_soon':
      return {
        title: formatCopy(c.subscriptionExpiringSoon, { course: entry.courseTitle }),
        // The exact date, formatted the same way the dashboard card's own
        // absolute-date branch does — the title already said "soon"; this is
        // where "soon" becomes a real number.
        detail: formatNotificationTime(entry.validUntil),
        subtitle: entry.courseTitle,
        // Straight to the course — same destination `payment_approved` uses,
        // and for the same reason: renewing IS opening the subscribe panel
        // from inside the course page.
        href: `/courses/${entry.courseSlug}`,
      };

    case 'subscription_cancelled':
      return {
        title: formatCopy(c.subscriptionCancelled, { course: entry.courseTitle }),
        // The admin's own explanation — same treatment as `payment_rejected`'s
        // `reason` above, and for the same underlying fact: this is free
        // text an admin chose to write, an admin chose to show, not a fixed
        // vocabulary this feed picks from.
        detail: entry.reason,
        subtitle: entry.courseTitle,
        href: `/courses/${entry.courseSlug}`,
      };

    /*
      «مبروك، خلصت الكورس» — the travelling half of the dashboard's own 100%
      celebration (`next-up-block.tsx`, `copy.dashboard.nextUp.won*`). That
      card only ever congratulates a student who came back to the dashboard,
      and a course is finished on the last lesson's player.
    */
    case 'course_completed':
      return {
        title: formatCopy(c.courseCompleted, { course: entry.courseTitle }),
        // Fixed copy, not a per-student sentence — the encouragement is the
        // point of the row, and burying it in the title would make the title
        // two lines on a phone.
        detail: c.courseCompletedDetail,
        subtitle: entry.courseTitle,
        // The COURSE, not `/dashboard`. Two reasons: it is what the row is
        // about, the same destination every other course-carrying kind here
        // uses; and the dashboard's own won-state is about ALL of a student's
        // courses being finished, so a student who has just closed their
        // first of three would land on a card that is not celebrating
        // anything. What they get instead is the course they just finished,
        // open to revise.
        href: `/courses/${entry.courseSlug}`,
      };

    /*
      The two ADMIN kinds, rendered by the same function as every student one.

      They land in the same feed and the same bell on purpose — an instructor
      who has to check a second place for «فيه حاجة مستنياني» checks neither.
      The hrefs point at the QUEUE rather than at the individual row: the
      decision is made in a list, beside the others waiting, and deep-linking
      to one submission hides the fact that four more arrived with it.
    */
    case 'payment_submitted':
      return {
        title: formatCopy(c.paymentSubmitted, { name: entry.studentName }),
        detail: null,
        subtitle: entry.courseTitle,
        href: '/admin/payments',
      };

    case 'book_order_placed':
      return {
        title: formatCopy(c.bookOrderPlaced, { name: entry.studentName }),
        detail: null,
        // A book order is not attached to a course — the shop sells from its
        // own catalogue — so the only thing left to name is the queue itself.
        // From `copy.notifications`, NOT the admin table: this module is
        // imported by the student's bell, and reaching into `copy/admin` here
        // would pull the whole admin copy set onto every signed-in page.
        subtitle: c.bookOrderQueue,
        href: '/admin/books',
      };

    /*
      The three STUDENT book-order kinds — `book_order_placed` above is the
      admin's alert about the same object, seen from the other side.

      All three land on `/store/orders` rather than on the shop, and that is the
      whole point of them: a student who is told «كتابك خرج ليك» and lands on a
      page selling books has been answered with an advertisement. `{book}` is
      resolved at read time off the order's first line, so a title renamed after
      shipping reads as its current name — and an order whose lines were all
      removed simply has an empty slot rather than a row that fails to parse.
    */
    case 'book_order_shipped':
      return {
        title: formatCopy(c.bookOrderShipped, { book: entry.bookTitle }),
        /* The one place the platform promises a date, counted from the day the
           courier actually took the parcel. The order confirmation promises
           nothing — see `books.bookOrder.success` for why a clock started at
           payment time is already late by the time the parcel exists. */
        detail: formatCopy(c.bookOrderShippedDetail, { days: entry.deliveryDays }),
        // `copy.notifications`, NOT `copy.books.mine.title` — the two say the
        // same word today and this module is imported by the student's bell, so
        // the subtitle is kept in the same table as every other row's.
        subtitle: c.bookOrderMineQueue,
        href: MY_BOOK_ORDERS_HREF,
      };

    case 'book_order_printing':
      return {
        title: formatCopy(c.bookOrderPrinting, { book: entry.bookTitle }),
        // No date — a print run comes back when it comes back. What happens
        // next instead, same as the chat message.
        detail: c.bookOrderPrintingDetail,
        subtitle: c.bookOrderMineQueue,
        href: MY_BOOK_ORDERS_HREF,
      };

    case 'book_order_delivered':
      return {
        title: formatCopy(c.bookOrderDelivered, { book: entry.bookTitle }),
        detail: null,
        subtitle: c.bookOrderMineQueue,
        href: MY_BOOK_ORDERS_HREF,
      };

    case 'book_order_rejected':
      return {
        title: formatCopy(c.bookOrderRejected, { book: entry.bookTitle }),
        // The admin's own words, verbatim, in the same slot `payment_rejected`
        // puts its `reason` — and for the same reason: a reason paraphrased by
        // the platform is a reason the student argues with instead of acting
        // on. The card on `/store/orders` prints it a second time under «السبب:»,
        // which is deliberate: the feed is where it is seen, that page is where
        // it stays.
        detail: entry.reason,
        subtitle: c.bookOrderMineQueue,
        href: MY_BOOK_ORDERS_HREF,
      };

    // A third ADMIN kind, same discipline as the two above.
    case 'assistant_question_received':
      return {
        title: formatCopy(c.assistantQuestionReceived, { name: entry.studentName }),
        // The snapshot of what was asked, not a fixed qualifier — same slot
        // `payment_rejected`'s `reason` occupies for the same reason: this is
        // free text, not a fixed vocabulary this feed picks from.
        detail: entry.preview || null,
        subtitle: c.assistantQuestionQueue,
        href: `/admin/inbox/${entry.conversationId}`,
      };

    // الواجب — the fourth ADMIN kind. Straight to the ONE submission rather
    // than to the queue, unlike `payment_submitted` above: a payment is decided
    // from a list of otherwise-identical rows, and a homework answer is a
    // specific set of photographs he has to look at before he can say anything.
    case 'homework_submitted':
      return {
        title: formatCopy(c.homeworkSubmitted, { name: entry.studentName }),
        detail: c.homeworkSubmittedDetail,
        subtitle: entry.lessonTitle,
        href: `/admin/homework/${entry.submissionId}`,
      };

    // …and the student's side of it. Back to the LECTURE, because that is
    // where the homework card lives — with the verdict on it, the note he
    // wrote, and (when it came back) the upload box open again.
    case 'homework_reviewed': {
      const accepted = entry.homeworkStatus === 'accepted';
      return {
        title: formatCopy(accepted ? c.homeworkAccepted : c.homeworkNeedsWork, {
          lesson: entry.lessonTitle,
        }),
        // The mark when there is one — «مقبول من غير درجة» is the ordinary
        // case, and then the qualifier says what to do instead.
        //
        // ⚠️ Both of those qualifiers open with his name, and the one fact
        // they add beyond the title is WHO marked the work — which is exactly
        // what a tenant's stack cannot say. Gated to `null` there, the same
        // way `push-text.ts` drops the push body; the mark itself comes from
        // `homeworkAcceptedGrade` and names nobody.
        detail:
          accepted && entry.grade !== null
            ? formatCopy(c.homeworkAcceptedGrade, { grade: entry.grade })
            : !IS_AYMAN
              ? null
              : accepted
                ? c.homeworkAcceptedDetail
                : c.homeworkNeedsWorkDetail,
        subtitle: entry.lessonTitle,
        href: `/courses/${entry.courseSlug}/lessons/${entry.lessonId}`,
      };
    }

    /*
     * لوحة الشرف — «اسمك عليها».
     *
     * بيروح على **دور اللوحة** بتاعه، مش على أول صفحة الأرشيف: اللوحة
     * بتتغيّر كل امتحان، وبعد شهرين الاسم اللي الإشعار بيتكلّم عنه بيبقى
     * في دور تاني تحت. `?round=` بيفتح نفس اللوحة اللي كان عليها.
     *
     * مفيش اسم مدرّس في ولا سطر هنا، فمفيش بوابة `IS_AYMAN` — التهنئة
     * بتتشحن زي ما هي على أي ستاك.
     */
    case 'honor_board_listed':
      return {
        title: c.honorBoardListed,
        detail: formatCopy(c.honorBoardListedDetail, {
          rank: rankWord(entry.rank),
          reason: entry.reason,
        }),
        // الشارة — «تانية بكالوريا — لغات». فاضية على تكريم مالوش كورس
        // ولا سنة في البروفايل، والسطر بيفضل فاضي زي أي عنوان مش موجود.
        subtitle: entry.courseLabel,
        href: `/honor-board?round=${entry.day}`,
      };

    // «السؤال المقالي اتصحّح» — opens the section, where the mark sits beside
    // the student's own answer and the model answer.
    case 'essay_marked':
      return {
        title: c.essayMarked,
        detail: formatCopy(c.essayMarkedDetail, { mark: entry.mark, max: entry.maxMarks }),
        subtitle: c.essaySubtitle,
        href: '/essay',
      };

    case 'wallet_credited':
      return {
        title: formatCopy(
          entry.source === 'topup'
            ? c.walletCreditedTopup
            : entry.source === 'refund'
              ? c.walletCreditedRefund
              : entry.source === 'referral'
                ? c.walletCreditedReferral
                : c.walletCreditedAdmin,
          { amount: pounds(entry.amountCents) },
        ),
        detail: null,
        subtitle: c.walletSubtitle,
        href: '/wallet',
      };

    case 'wallet_topup_rejected':
      return {
        title: formatCopy(c.walletTopupRejected, { amount: pounds(entry.amountCents) }),
        // The admin's own words, like a rejected payment.
        detail: entry.reason,
        subtitle: c.walletSubtitle,
        href: '/wallet',
      };

    case 'wallet_topup_submitted':
      return {
        title: formatCopy(c.walletTopupSubmitted, {
          amount: pounds(entry.amountCents),
          name: entry.studentName,
        }),
        detail: null,
        subtitle: c.walletQueue,
        href: '/admin/wallet/requests',
      };

    // «الإجابة الصح غالبًا متسجّلة غلط» — straight to the question's editor,
    // where fixing the key and «صحّح من جديد» re-mark the students.
    case 'suspect_key':
      return {
        title: entry.quizTitle
          ? formatCopy(c.suspectKey, { quiz: entry.quizTitle })
          : c.suspectKeyNoQuiz,
        detail: formatCopy(c.suspectKeyDetail, {
          picks: entry.picks,
          answers: entry.answers,
          picked: entry.pickedText,
          key: entry.keyText,
        }),
        subtitle: entry.stemText,
        href: `/admin/questions/${entry.bankEntryId}`,
      };

    // «يوتيوب» — straight to the studio with that video's editor open.
    case 'youtube_new_video':
      return {
        title: entry.title ? formatCopy(c.youtubeNewVideo, { title: entry.title }) : c.youtubeNewVideoNoTitle,
        detail: null,
        subtitle: c.youtubeNewVideoSubtitle,
        href: `/admin/youtube?video=${encodeURIComponent(entry.videoId)}`,
      };

    // «فيديوهات كتير من حساب واحد» — straight to the student's file.
    case 'video_key_burst':
      return {
        title: formatCopy(c.videoKeyBurst, { name: entry.studentName || c.videoKeyBurstNoName, count: entry.videos }),
        detail: null,
        subtitle: c.videoKeyBurstSubtitle,
        href: `/admin/students/${encodeURIComponent(entry.studentId)}`,
      };

    // «لايف دلوقتي» — to OUR watch page, never a YouTube address.
    case 'live_started':
      return {
        title: entry.title ? liveCopy.notification.title(entry.title) : liveCopy.notification.titleNoName,
        detail: null,
        subtitle: liveCopy.notification.body,
        href: `/live/${encodeURIComponent(entry.liveId)}`,
      };
  }
}

/** Piastres → whole pounds with Western digits, the way every price on the
 *  platform reads. Local rather than `lib/price` so the bell's module stays a
 *  leaf with no formatter state of its own to share. */
function pounds(cents: number): string {
  return String(Math.round(cents / 100));
}

/** «المركز الأول» — الكلمة مش الرقم، عشان مايبقاش فيه رقم لاتيني جوّه سطر
 *  عربي. مركز أكبر من الليستة بيرجّع فاضي بدل «المركز undefined». */
function rankWord(rank: number): string {
  return copy.landing.honorBoard.placeRanks[rank - 1] ?? '';
}

/**
 * Keyed by `OUTREACH_KINDS`, but typed as an open record on purpose.
 *
 * The wire field is a bare `string` (see `notifications.ts`) because the
 * payload is jsonb and a row can outlive the build that wrote it. Typing this
 * as `Record<OutreachKind, string>` would force a cast at the lookup and buy
 * nothing — the fallback above is the real handling.
 */
const INSTRUCTOR_LEAD_INS: Record<string, string> = {
  quiz_result: c.instructorMessageQuizResult,
  quiz_nudge: c.instructorMessageQuizNudge,
  lesson_praise: c.instructorMessageLessonPraise,
  whatsapp_invite: c.instructorMessageWhatsappInvite,
};

/**
 * An ABSOLUTE timestamp, not "من ٣ ساعات".
 *
 * Relative time was the first attempt here and it was wrong twice over. It
 * needs the current clock, and reading the clock during render is impure —
 * the React Compiler rejects it outright, and rightly: a Server Component
 * rendering "من دقيقتين" and the client hydrating a moment later disagree,
 * and React discards the tree on that mismatch. Threading a `now` prop down
 * from the server works around the compiler but not the underlying problem,
 * that the string goes stale the second it is painted.
 *
 * An absolute date is also what every other timestamp in the product shows —
 * `activity-feed.tsx`, `devices-list.tsx` — with the same formatter and the
 * same Western digits (`-u-nu-latn`). One convention, and nothing to keep in
 * sync with a ticking clock.
 */
const dateFormatter = new Intl.DateTimeFormat('ar-EG-u-nu-latn', {
  dateStyle: 'medium',
  timeStyle: 'short',
});

export function formatNotificationTime(iso: string): string {
  return dateFormatter.format(new Date(iso));
}

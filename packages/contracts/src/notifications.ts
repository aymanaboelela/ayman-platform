import { z } from '@ayman/contracts/zod';

/**
 * In-app notifications. `GET /api/me/notifications`.
 *
 * ## No message field
 *
 * The wire shape carries `kind` and a `payload` of ids and numbers, never a
 * rendered sentence. Copy lives in `@ayman/contracts/copy` (Global Constraint
 * 4) and the client composes the text — so a wording change is an edit to the
 * copy table, not a data migration over every row ever written.
 *
 * ## Why the payload is per-kind
 *
 * A discriminated union rather than one loose object: `quiz_graded` carries a
 * score and `extra_attempt_granted` does not, and modelling that as optional
 * fields on one shape means every consumer re-derives which kind it is holding
 * from which fields happen to be set.
 *
 * No relative imports — same rule as `activity.ts` and `sessions.ts`: a leaf
 * module both apps reach through `@ayman/contracts/notifications` without
 * tripping Node's native ESM loader on the root barrel.
 */

export const NOTIFICATION_KINDS = [
  'quiz_graded',
  'extra_attempt_granted',
  'conversation_reply',
  'instructor_message',
  'payment_approved',
  'payment_rejected',
  'subscription_expiring_soon',
  'subscription_cancelled',
  /**
   * ADMIN-facing. The two below are the first notifications on this platform
   * addressed to staff rather than to a student, and they are ordinary
   * `Notification` rows for a deliberate reason: the alternative — a
   * fire-and-forget socket event with no table behind it — loses every alert
   * that arrives while nobody has the tab open, which is most of them.
   *
   * They are emitted to every user holding the matching permission at the
   * moment of the event (`payment:read`, `book-order:read`). A staff member
   * hired afterwards does not retroactively receive them; the queue screens
   * are the durable record, and this is the interruption.
   */
  'payment_submitted',
  'book_order_placed',
  /**
   * ADMIN — a student sent المساعد a message that needs a reply: a new thread
   * (`AssistantService.open`) or a follow-up on one already answered
   * (`AssistantService.postMessage`). Same fan-out as the two kinds above —
   * every user holding `conversation:read`, the permission `/admin/inbox`
   * itself requires — and the same reason for an ordinary row rather than
   * only a live event: most of these arrive while nobody has the tab open.
   */
  'assistant_question_received',
  /**
   * STUDENT — the three moments after «طلبت الكتاب» that the platform used to
   * know about and never mention.
   *
   * `book_order_placed` above is the ADMIN's alert; these are the student's
   * side of the same order. Ordering a printed book was the one flow that ended
   * in silence: the confirmation screen said «هيوصلك»، and after that the only
   * way to find out anything was to phone and ask. `shipped` and `delivered`
   * close the courier's half of it, and `rejected` is the answer somebody is
   * owed when the order stops moving on purpose.
   *
   * All three carry `bookOrderId`; `book_order_rejected` also carries the
   * admin's `reason`, exactly as `payment_rejected` does.
   */
  'book_order_shipped',
  /** «الكتاب في الطباعة» — the stretch between «الدفع اتأكد» and «اتشحن»,
   *  which was days of silence. Behind the `bookPrintNotice` entitlement. */
  'book_order_printing',
  'book_order_delivered',
  'book_order_rejected',
  /**
   * «مبروك، خلصت الكورس» — back to a STUDENT kind after the four admin ones.
   *
   * The dashboard already celebrates 100% on screen (`next-up-block.tsx`,
   * `copy.dashboard.nextUp.won*`). This is not that: the moment a course is
   * finished is spent on the last lesson's player, not on the dashboard, so
   * the card only ever congratulates a student who has already come back. The
   * notification is what tells them there is something to come back TO.
   *
   * Emitted on the TRANSITION into finished and nowhere else — see
   * `CourseProgressService`. Course progress is recomputed on every lesson
   * completion and keeps answering "finished" afterwards, so a kind emitted on
   * the value rather than the edge would re-congratulate a student every time
   * they re-opened a lesson to revise.
   */
  'course_completed',
  /**
   * الواجب — one kind each way.
   *
   * `homework_submitted` is ADMIN-facing, the fifth of those and the same
   * shape as the four above: fanned out to everyone holding `homework:read`,
   * as an ordinary row rather than only a live event, because «هيجيلي أنا
   * الريكويست ده» has to survive nobody having `/admin` open — which, for
   * homework handed in at eleven at night, is every time.
   *
   * `homework_reviewed` is the STUDENT's side. The instructor's actual words
   * are a message in the student's own conversation thread, exactly like
   * `instructor_message`, because that is where they can be answered and where
   * a voice note goes; this is what tells them to open it, and it carries the
   * verdict and the mark so the card can say something on its own.
   */
  'homework_submitted',
  'homework_reviewed',
  /**
   * STUDENT — «السؤال المقالي اتصحّح». The mark and its total are STORED, not
   * resolved: they are what the student was told, and the question's total can
   * be edited afterwards.
   */
  'essay_marked',
  /**
   * STUDENT — «اسمك على لوحة الشرف».
   *
   * الكِند الوحيد اللي الطالب مالوش أي طريقة تانية يعرف بيه: اللوحة صفحة
   * عامة مالوش سبب يفتحها، ومفيش حاجة على شاشاته بتتغيّر لما صف يتكتب.
   *
   * بيتبعت للصف اللي المدرّس حطّه بإيده بس (`honor_board_pins`). الورقة
   * المثبّتة واخدة `quiz_graded` على نفس النتيجة، وإشعار تاني عليها دوشة.
   */
  'honor_board_listed',
  /**
   * «المحفظة» — one ADMIN kind and two STUDENT kinds.
   *
   * `wallet_topup_submitted` is the top-up desk's alert, the same fan-out as
   * `payment_submitted` (everyone holding `payment:read`). `wallet_credited`
   * says money arrived in the student's wallet — an approved request, an
   * admin's credit, a refund of a cancelled wallet purchase — and
   * `wallet_topup_rejected` carries the admin's reason, exactly as
   * `payment_rejected` does. Amounts are numbers on the payload; nothing about
   * a sum of money gets renamed after the fact.
   */
  'wallet_topup_submitted',
  'wallet_credited',
  'wallet_topup_rejected',
  /**
   * ADMIN — «الإجابة الصح غالبًا متسجّلة غلط». A question version just
   * crossed the item-analysis suspect-key line: most students picked ONE
   * option that is not the key. Once per version, ever, to everyone holding
   * `question:write` — see `KeyWatchService`.
   */
  'suspect_key',
  /**
   * ADMIN — «نزل فيديو جديد». The YouTube watcher saw an upload it had not
   * seen since the channel was connected. To the admin who connected the
   * channel ONLY — not every admin: a channel is one person's to tend, and a
   * fan-out would be a row per staff account for every video.
   */
  'youtube_new_video',
  /**
   * ADMIN — «حساب فتح فيديوهات كتير النهارده». One account took the keys of
   * `KEY_BURST_VIDEOS` distinct lectures in a Cairo day — the shape of someone
   * downloading a course, not watching it. Once per account per day, to
   * everyone holding `student:read`. See `VideoKeyWatchService`.
   */
  'video_key_burst',
  /**
   * STUDENT — «لايف دلوقتي». A broadcast this student may watch went on air.
   * One row per entitled student, written once per broadcast by
   * `LiveService` when YouTube first reports it live. The title is a
   * snapshot in the payload: a later rename does not rewrite the feed.
   */
  'live_started',
] as const;

const base = {
  id: z.string(),
  createdAt: z.iso.datetime(),
  /** `null` while unread. The UI branches on this for the badge and the dot. */
  readAt: z.iso.datetime().nullable(),
};

export const QuizGradedNotificationSchema = z.object({
  ...base,
  kind: z.literal('quiz_graded'),
  attemptId: z.string(),
  lessonId: z.string(),
  lessonTitle: z.string(),
  scorePercent: z.number().min(0).max(100),
  /** `null` should not occur on this kind — grading is what emits it — but the
   *  column is nullable, and a feed that throws on one odd row is worse than
   *  one that renders it without a verdict. */
  passed: z.boolean().nullable(),
  /**
   * Marks still with the instructor when this row was written, out of the
   * quiz's total. `0` — and `.default(0)` for every row emitted before the
   * field existed — means the paper was finished, which is the ordinary case.
   *
   * A non-zero value turns this row from a RESULT into a RECEIPT. The kind
   * fires at submit (see `AttemptService.gradeAndFinalise`), so on a midterm
   * whose 50 marks of essay nobody has opened yet it said «اتصحّحت ورقتك —
   * الدرجة ٤٨٪» about a paper nobody had marked, quoting a provisional total
   * as a final one. With this, the feed says «الاختياري اتصحّح» and names
   * what is still coming; `ManualGradingService.grade` then emits a SECOND
   * row, with `pendingOutOf: 0` and the real mark, the moment the last
   * answer is marked — which is the «هيتبعتلك» half of the promise.
   */
  pendingOutOf: z.number().min(0).default(0),
});

export const ExtraAttemptNotificationSchema = z.object({
  ...base,
  kind: z.literal('extra_attempt_granted'),
  lessonId: z.string(),
  lessonTitle: z.string(),
});

/**
 * المساعد — the instructor answered a conversation this student opened.
 *
 * The FIRST kind that is not about a lesson. Everything above carries
 * `lessonId`/`lessonTitle`, and the service used to require one on every
 * emit and drop any row whose lesson had been deleted; both assumptions had
 * to go rather than be worked around with a placeholder lesson id.
 */
export const ConversationReplyNotificationSchema = z.object({
  ...base,
  kind: z.literal('conversation_reply'),
  conversationId: z.uuid(),
});

/**
 * «رسايل م. أيمن» — he wrote to the student first.
 *
 * Carries the OUTREACH KIND but not the message, for the reason the header
 * gives: the feed shows a one-line lead-in composed from `copy`, and the
 * message itself is read where it was sent — in the conversation the student
 * can answer. A body duplicated onto the notification row would be a second
 * copy of a sent message, free to disagree with the first.
 */
export const InstructorMessageNotificationSchema = z.object({
  ...base,
  kind: z.literal('instructor_message'),
  conversationId: z.uuid(),
  /** One of `OUTREACH_KINDS`; the feed picks the lead-in from it. */
  outreachKind: z.string(),
});

/**
 * An admin approved a `PaymentSubmission`. Lessonless, like the pair above —
 * `courseId`/`courseTitle` name what opened, `validUntil` is when it closes
 * again.
 */
export const PaymentApprovedNotificationSchema = z.object({
  ...base,
  kind: z.literal('payment_approved'),
  courseId: z.uuid(),
  courseTitle: z.string(),
  /** Resolved at read time, same as `courseTitle` — the course route is
   *  slug-based and a stored slug would go stale exactly like a stored title
   *  would, the moment an admin renames the course. */
  courseSlug: z.string(),
  /** `null` for an approved TERM purchase — it does not expire by date, only
   *  by an admin closing the term. Unused by the feed's own render today
   *  (`notification-view.ts` shows no date for this kind), kept on the
   *  payload only because `subscription_expiring_soon` shares this shape's
   *  intent and genuinely needs a date. */
  validUntil: z.iso.datetime().nullable(),
});

/**
 * An admin rejected one. `reason` is the admin's own words — same field the
 * review screen writes, carried straight through rather than re-coded into a
 * fixed vocabulary the actual explanation might not fit.
 */
export const PaymentRejectedNotificationSchema = z.object({
  ...base,
  kind: z.literal('payment_rejected'),
  courseId: z.uuid(),
  courseTitle: z.string(),
  courseSlug: z.string(),
  reason: z.string(),
});

/**
 * A `purchase` `AccessGrant` is within a few days of `validUntil`. Same shape
 * as `PaymentApprovedNotificationSchema` — `courseId`/`courseSlug`/
 * `courseTitle` resolved at read time, `validUntil` carried on the payload —
 * because it answers the same question ("what course, and until when") from
 * the opposite direction: that one says access just opened, this one says it
 * is about to close.
 */
export const SubscriptionExpiringSoonNotificationSchema = z.object({
  ...base,
  kind: z.literal('subscription_expiring_soon'),
  courseId: z.uuid(),
  courseTitle: z.string(),
  courseSlug: z.string(),
  validUntil: z.iso.datetime(),
});

/**
 * An admin cancelled a `purchase` `AccessGrant` early via `/admin/finance`,
 * with `AccessGrant.cancelReasonVisibleToStudent: true` — see that field's
 * own model note. Same shape as `PaymentRejectedNotificationSchema`: an
 * admin's own free-text `reason`, carried straight through. Only ever
 * emitted when the admin chose to show it; the far more common silent
 * cancellation writes no notification at all.
 */
export const SubscriptionCancelledNotificationSchema = z.object({
  ...base,
  kind: z.literal('subscription_cancelled'),
  courseId: z.uuid(),
  courseTitle: z.string(),
  courseSlug: z.string(),
  reason: z.string(),
});

/**
 * ADMIN — a student uploaded a Vodafone Cash transfer and is waiting on a
 * decision. `studentName` and the course pair are resolved at read time, same
 * discipline as every kind above.
 */
export const PaymentSubmittedNotificationSchema = z.object({
  ...base,
  kind: z.literal('payment_submitted'),
  submissionId: z.uuid(),
  courseId: z.uuid(),
  courseTitle: z.string(),
  courseSlug: z.string(),
  studentName: z.string(),
});

/**
 * ADMIN — a paid book order is waiting to be shipped. It carries no course:
 * the shop sells from its own catalogue and an order is not attached to one,
 * which is why this is the one admin kind whose only subject is a person and
 * a parcel.
 */
export const BookOrderPlacedNotificationSchema = z.object({
  ...base,
  kind: z.literal('book_order_placed'),
  orderId: z.uuid(),
  studentName: z.string(),
});

/**
 * ADMIN — a student's message to المساعد. `preview` is a short, ALREADY
 * TRUNCATED snapshot of what was asked (see `AssistantController`'s
 * `summaryPreview` call), taken at write time rather than resolved fresh from
 * the conversation — unlike a course or lesson TITLE, a chat message does not
 * get renamed, and a notification is exactly a record of what was asked at
 * the moment it interrupted him. `studentName` is resolved at read time, same
 * discipline as `payment_submitted`/`book_order_placed`: a guest's given name
 * or a signed-in student's account name, empty only if the account has since
 * been deleted.
 */
export const AssistantQuestionReceivedNotificationSchema = z.object({
  ...base,
  kind: z.literal('assistant_question_received'),
  conversationId: z.uuid(),
  preview: z.string(),
  studentName: z.string(),
});

/**
 * STUDENT — the courier's half of «طلبت الكتاب وبعدين إيه؟».
 *
 * One shape for all three, because the card renders the same thing in all
 * three cases: a title, and a link back to the order. `bookTitle` is resolved
 * at READ time from the order's first line, same discipline as every other
 * kind here — a book renamed after shipping should read as its current name,
 * and an order whose lines were all removed simply has an empty title rather
 * than a card that fails to parse.
 */
const bookOrderBase = {
  ...base,
  orderId: z.uuid(),
  bookTitle: z.string(),
};

export const BookOrderShippedNotificationSchema = z.object({
  ...bookOrderBase,
  kind: z.literal('book_order_shipped'),
  /**
   * Working days until it arrives — 3 for القاهرة/الجيزة, 4 everywhere else.
   *
   * Resolved at READ time off the order's governorate, exactly like
   * `bookTitle` beside it and for the same reason: it is a property of the
   * order, not of the notification, and storing it would freeze a promise made
   * under an older courier arrangement into rows nobody can find again.
   *
   * Only on THIS kind. «وصل» needs no estimate and a rejected order has no
   * parcel.
   */
  deliveryDays: z.number().int().min(1).max(14),
});

/** «الكتاب في الطباعة». No estimate on purpose: a print run comes back when it
 *  comes back, and a date here would be a promise the platform cannot keep. */
export const BookOrderPrintingNotificationSchema = z.object({
  ...bookOrderBase,
  kind: z.literal('book_order_printing'),
});

export const BookOrderDeliveredNotificationSchema = z.object({
  ...bookOrderBase,
  kind: z.literal('book_order_delivered'),
});

/**
 * The one that carries text. `reason` is the admin's own words, stored on the
 * order and shown VERBATIM — the same rule `payment_rejected` follows, and for
 * the same reason: a reason paraphrased by the platform is a reason the student
 * argues with instead of acting on.
 */
export const BookOrderRejectedNotificationSchema = z.object({
  ...bookOrderBase,
  kind: z.literal('book_order_rejected'),
  reason: z.string(),
});

/**
 * «مبروك، خلصت الكورس». The same `courseId`/`courseTitle`/`courseSlug` triple
 * every course-carrying kind above uses, resolved at READ time for the same
 * reason: a course renamed after a student finished it should congratulate
 * them by its new name, and a stored slug would 404 the moment an admin
 * changed it.
 *
 * It deliberately carries no percentage and no date. The percentage is 100 by
 * construction — a row of this kind exists only because it was — and the date
 * is `createdAt`, which every entry on this feed already has.
 */
export const CourseCompletedNotificationSchema = z.object({
  ...base,
  kind: z.literal('course_completed'),
  courseId: z.uuid(),
  courseTitle: z.string(),
  courseSlug: z.string(),
});

/**
 * ADMIN — «الواجب وصل».
 *
 * `lessonId`/`lessonTitle` name the lecture and `studentName` names the
 * person, both resolved at READ time like every other title on this feed, so a
 * renamed lecture and a corrected name read correctly in an alert written
 * weeks ago. `submissionId` is what the card LINKS to — the review screen —
 * and is the only id here that is not also a title.
 */
export const HomeworkSubmittedNotificationSchema = z.object({
  ...base,
  kind: z.literal('homework_submitted'),
  submissionId: z.uuid(),
  lessonId: z.string(),
  lessonTitle: z.string(),
  studentName: z.string(),
});

/**
 * STUDENT — «الواجب اتصحّح».
 *
 * Deliberately carries no words. The note he wrote is a message in the
 * student's thread and a snapshot on the submission itself; a third copy on a
 * notification row would be user-facing prose in the database (Global
 * Constraint 4) and free to disagree with the other two. What is here is what
 * the card needs to draw itself: which lecture, which verdict, and the mark
 * when there is one.
 */
export const HomeworkReviewedNotificationSchema = z.object({
  ...base,
  kind: z.literal('homework_reviewed'),
  submissionId: z.uuid(),
  lessonId: z.string(),
  lessonTitle: z.string(),
  /** The lecture's own address is `/courses/:slug/lessons/:id`, so the card
   *  needs both halves. Resolved at read time, like every other slug here. */
  courseSlug: z.string(),
  homeworkStatus: z.enum(['accepted', 'needs_work']),
  /** `null` for «مقبول من غير درجة», which is the ordinary case. */
  grade: z.number().min(0).max(100).nullable(),
});

/** STUDENT — «سؤالك المقالي اتصحّح: ٨ من ١٠». Opens `/essay`. */
export const EssayMarkedNotificationSchema = z.object({
  ...base,
  kind: z.literal('essay_marked'),
  submissionId: z.uuid(),
  essayId: z.uuid(),
  mark: z.number().min(0),
  maxMarks: z.number().int().min(1),
});

/**
 * STUDENT — «اسمك على لوحة الشرف».
 *
 * كل حاجة هنا بتتحل وقت القراية من `honor_board_pins` زي أي عنوان تاني على
 * الفيد، ومهم هنا أكتر: المركز والسبب والتاريخ كلهم بيتعدّلوا بعد ما الصف
 * يتكتب، وإشعار محفور فيه «المركز التاني» كان هيفضل يقول كده بعد ما يبقى
 * الأول.
 *
 * ⚠️ مفيش اسم الطالب هنا. الفيد ده بتاعه هو، والكارت بيقول «اسمك»، فاسمه
 * فيه معلومة زيادة على صف بيتخزّن.
 */
export const HonorBoardListedNotificationSchema = z.object({
  ...base,
  kind: z.literal('honor_board_listed'),
  pinId: z.uuid(),
  /** مفتاح الدور — الكارت بيوصّل على `/honor-board?round=…` بيه. */
  day: z.string(),
  rank: z.number().int().min(1),
  /** «تانية بكالوريا — لغات»، أو فاضية. */
  courseLabel: z.string(),
  reason: z.string(),
});

/** ADMIN — a student sent a wallet top-up request. `studentName` resolved at
 *  read time, like `payment_submitted`'s. */
export const WalletTopupSubmittedNotificationSchema = z.object({
  ...base,
  kind: z.literal('wallet_topup_submitted'),
  topupId: z.uuid(),
  amountCents: z.number().int(),
  studentName: z.string(),
});

/**
 * ADMIN — «الإجابة الصح غالبًا متسجّلة غلط».
 *
 * Every string is resolved at READ time from the version itself, so a stem
 * fixed after the alert reads fixed. `picks`/`answers` are the numbers at the
 * moment the line was crossed — the evidence the alert was raised on, not a
 * live count (the admin band carries the live one).
 */
export const SuspectKeyNotificationSchema = z.object({
  ...base,
  kind: z.literal('suspect_key'),
  questionVersionId: z.uuid(),
  /** «افتح السؤال» — the editor is keyed on the entry, not the version. */
  bankEntryId: z.uuid(),
  /** The quiz's lecture title; empty when the quiz has since been deleted. */
  quizTitle: z.string(),
  stemText: z.string(),
  /** What most students picked… */
  pickedText: z.string(),
  /** …and what the question says is right. */
  keyText: z.string(),
  picks: z.number().int(),
  answers: z.number().int(),
});

/**
 * ADMIN — «نزل فيديو جديد على القناة». The title is resolved at READ time from
 * `youtube_videos`, so a video renamed from the studio reads renamed.
 */
export const YoutubeNewVideoNotificationSchema = z.object({
  ...base,
  kind: z.literal('youtube_new_video'),
  videoId: z.string(),
  title: z.string(),
});

/**
 * Where money that landed in a wallet came from — the card says a different
 * sentence for each. `code` is not here: the student typed the code and is
 * looking at the success screen already.
 */
export const WalletCreditSourceSchema = z.enum(['topup', 'admin', 'refund', 'referral']);
export type WalletCreditSource = z.infer<typeof WalletCreditSourceSchema>;

/** STUDENT — «اتشحنلك ٢٠٠ جنيه في المحفظة». */
export const WalletCreditedNotificationSchema = z.object({
  ...base,
  kind: z.literal('wallet_credited'),
  amountCents: z.number().int(),
  source: WalletCreditSourceSchema,
});

/** STUDENT — a top-up request turned down, with the admin's own words. */
export const WalletTopupRejectedNotificationSchema = z.object({
  ...base,
  kind: z.literal('wallet_topup_rejected'),
  topupId: z.uuid(),
  amountCents: z.number().int(),
  reason: z.string(),
});

/**
 * ADMIN — one account opened `videos` distinct lectures today. `studentName`
 * is a snapshot taken when the alert fired (the account may be renamed or
 * deleted by the time anyone reads it); `studentId` opens their file.
 */
export const VideoKeyBurstNotificationSchema = z.object({
  ...base,
  kind: z.literal('video_key_burst'),
  studentId: z.string(),
  studentName: z.string(),
  videos: z.number().int(),
});

export const LiveStartedNotificationSchema = z.object({
  ...base,
  kind: z.literal('live_started'),
  liveId: z.string(),
  title: z.string(),
});

export const NotificationSchema = z.discriminatedUnion('kind', [
  QuizGradedNotificationSchema,
  ExtraAttemptNotificationSchema,
  ConversationReplyNotificationSchema,
  InstructorMessageNotificationSchema,
  PaymentApprovedNotificationSchema,
  PaymentRejectedNotificationSchema,
  SubscriptionExpiringSoonNotificationSchema,
  SubscriptionCancelledNotificationSchema,
  PaymentSubmittedNotificationSchema,
  BookOrderPlacedNotificationSchema,
  AssistantQuestionReceivedNotificationSchema,
  BookOrderShippedNotificationSchema,
  BookOrderPrintingNotificationSchema,
  BookOrderDeliveredNotificationSchema,
  BookOrderRejectedNotificationSchema,
  CourseCompletedNotificationSchema,
  HomeworkSubmittedNotificationSchema,
  HomeworkReviewedNotificationSchema,
  EssayMarkedNotificationSchema,
  HonorBoardListedNotificationSchema,
  WalletTopupSubmittedNotificationSchema,
  WalletCreditedNotificationSchema,
  WalletTopupRejectedNotificationSchema,
  SuspectKeyNotificationSchema,
  YoutubeNewVideoNotificationSchema,
  VideoKeyBurstNotificationSchema,
  LiveStartedNotificationSchema,
]);

export const NotificationFeedSchema = z.object({
  entries: z.array(NotificationSchema),
  /**
   * Pass back as `?cursor=`; `null` means the end.
   *
   * A ROW ID, opaque to the client — not an offset and not a timestamp. An
   * offset paginator repeats rows on a feed that grows at the head, which this
   * one does. A timestamp cursor fails differently and more quietly: several
   * notifications routinely share a millisecond (three results graded in one
   * submit), and a `createdAt <` window cannot advance past them, so a page
   * boundary landing inside such a group repeats it. The service's own spec
   * caught exactly that — five rows paging out as six.
   */
  nextCursor: z.string().nullable(),
});

/** Its own endpoint, not a field on the feed: the topbar needs this number on
 *  every page and must not pay for twenty rows to render it. */
export const UnreadCountSchema = z.object({ unread: z.number().int().min(0) });

export type NotificationKind = (typeof NOTIFICATION_KINDS)[number];
export type StudentNotification = z.infer<typeof NotificationSchema>;
export type NotificationFeed = z.infer<typeof NotificationFeedSchema>;
export type UnreadCount = z.infer<typeof UnreadCountSchema>;

/* ---------------------------------------------------------------------------
   The live stream. The Web Push subscription it hands off to when no tab is
   open at all lives in its own leaf module — `@ayman/contracts/notifications/push`.
   --------------------------------------------------------------------------- */

/**
 * The admin work queues that announce themselves on the live stream.
 *
 * A queue is not a notification. A notification is a row with a reader and a
 * read-state; a queue frame is «the list you are looking at moved — here is
 * how many are waiting now». Nothing is stored, and a tab that misses one
 * converges on the next, because `waiting` is absolute like `unread`.
 *
 * `payments` is the whole desk: the review queue on `/admin/payments` AND the
 * ledger on `/admin/transfers`, because a transfer landing is what approves a
 * claim on its own — the two screens move together or they contradict each
 * other. `waiting` is always the PENDING CLAIMS count, the number the
 * sidebar's «المدفوعات» badge draws.
 *
 * `wallet-topups` is «طلبات الشحن» — the wallet's own review queue on
 * `/admin/wallet/requests`, heard by the same `payment:read`. Its own queue and
 * not part of `payments`, because `waiting` is a COUNT and the two sidebar
 * badges count different rows.
 */
export const LIVE_QUEUES = ['payments', 'wallet-topups'] as const;
export const LiveQueueSchema = z.enum(LIVE_QUEUES);
export type LiveQueue = z.infer<typeof LiveQueueSchema>;

/**
 * One frame on `GET /api/me/notifications/stream` (Server-Sent Events).
 *
 * ## Why SSE and not a WebSocket
 *
 * The traffic is one-directional — the server tells the client something
 * happened, the client never speaks back over the same channel — and SSE is
 * the protocol shaped like that. It also survives the deployment this platform
 * actually has: it is plain HTTP through the same Traefik, carries the same
 * cookies and the same permission guard as every other route, and reconnects
 * on its own with `Last-Event-ID`. A WebSocket would need its own upgrade
 * path, its own auth handshake, and its own reconnection logic, to move strictly
 * less information.
 *
 * ## Why `unread` rides along
 *
 * The badge is the only thing most frames change, and shipping the count with
 * the event means the client never has to follow up with a request to learn
 * what number to draw. A client that misses frames (a sleeping laptop) still
 * converges: the count is absolute, not a delta.
 */
export const NotificationEventSchema = z.discriminatedUnion('type', [
  z.object({
    type: z.literal('notification'),
    notification: NotificationSchema,
    unread: z.number().int().min(0),
  }),
  /**
   * A heartbeat. Proxies and phone radios drop a connection that has been
   * silent for a while, and a stream that dies silently is worse than one that
   * never opened — the client believes it is live and stops polling.
   */
  z.object({ type: z.literal('ping') }),
  /**
   * An admin queue moved — see `LIVE_QUEUES`. Only ever written to a stream
   * whose owner holds the queue's permission (`notifications.controller.ts`),
   * and it carries a count, never a row: the screen re-reads the rows through
   * the same guarded endpoint it rendered them from.
   *
   * A build that predates a queue name fails this parse and drops the frame,
   * exactly like an unknown notification kind — its poll still converges.
   */
  z.object({
    type: z.literal('queue'),
    queue: LiveQueueSchema,
    waiting: z.number().int().min(0),
  }),
  /**
   * «الشات مش ريل تايم» — a conversation moved: a message arrived, was
   * edited, deleted or reacted to, or the thread was closed or reopened.
   *
   * Written to the thread's OWNER (a signed-in student; a guest has no
   * stream) and to every stream holding `conversation:read`
   * (`notifications.controller.ts`). Like `queue`, it carries no row: the
   * screen that is showing the thread re-reads it through the same guarded
   * endpoint it rendered it from, so a frame can never hand anyone a message
   * they could not already fetch — and a tab that misses one converges on
   * its next read.
   */
  z.object({
    type: z.literal('chat'),
    conversationId: z.uuid(),
    /**
     * Who wrote, when the frame IS a new message — the one case a screen
     * plays a sound for. Absent for an edit, a reaction, a status change or
     * a read receipt, which redraw silently.
     */
    author: z.enum(['visitor', 'admin']).optional(),
  }),
  /**
   * «جارٍ الكتابة…» — the other side of the thread has the composer going.
   *
   * Ephemeral: nothing is stored, and it says nothing about WHAT is being
   * typed. A student's typing goes to the inbox channel only; the
   * instructor's goes to the thread's owner only — never back to whoever is
   * typing. The screen shows it for a few seconds after the last frame and
   * drops it the moment a message from that side arrives.
   */
  /**
   * «متصل دلوقتي» / «آخر ظهور» — someone's first tab opened, or their last
   * one closed. To the inbox only (the same channel and permission as
   * `chat`); `userId` is an account id (a nanoid, NOT a uuid), and the inbox
   * draws it beside whichever thread that account owns.
   */
  z.object({
    type: z.literal('presence'),
    userId: z.string().min(1),
    online: z.boolean(),
    lastSeenAt: z.iso.datetime().nullable(),
  }),
  z.object({
    type: z.literal('typing'),
    conversationId: z.uuid(),
    from: z.enum(['visitor', 'admin']),
  }),
]);

export type NotificationEvent = z.infer<typeof NotificationEventSchema>;

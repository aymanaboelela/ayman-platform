import { z } from '@ayman/contracts/zod';

/**
 * The closed list of auditable actions. Closed on purpose: a free-text action
 * column becomes unqueryable within a month, and the audit viewer's filter
 * needs a finite set.
 *
 * RECONCILED: Plan 6 owns this list IN FULL, including the actions belonging to
 * the content and quiz domains. Plans 3–5 ship before the audit log exists and
 * therefore call nothing; the retrofit step wires `AuditService.record()` into
 * the services they created. Adding entries here without wiring the call site
 * is what produces an audit log that looks complete and is not.
 */
export const AUDIT_ACTIONS = [
  // content (Plan 3, instrumented by the Task 3 retrofit)
  'course:create',
  'course:update',
  'course:publish',
  'course:unpublish',
  'course:delete',
  'section:update',
  'section:reorder',
  // الترم الأول / الترم الثاني. `term:update` covers create/rename/reprice
  // (same "one action, `operation` in metadata" convention as
  // `section:update`); `term:close` is split out on its own for the one
  // transition that is NOT a plain field edit — flipping `isOpen: true ->
  // false` bulk-revokes every live `scope: term` grant for it, and «مين قفل
  // الترم ده، وامتى، وقطع الوصول عن كام حد» is a different question from
  // «مين غيّر اسم الترم» and deserves an entry the log's own filter can find
  // on its own, the same split `payment:approve`/`payment:admin-subscribe`
  // makes for two paths that reach the same state through different acts.
  // Reopening a previously-closed term is `term:update` — restoring "for
  // sale" is a plain field flip with no downstream effect to report, unlike
  // closing.
  'term:update',
  'term:close',
  // شهور المنهج. `month:close` is its own verb for the OPPOSITE reason
  // `term:close` is: closing a term revokes every live grant for it, and
  // closing a month revokes nothing at all — it only takes the month off the
  // shelf. Both are worth naming, and an auditor must be able to tell the
  // destructive one from the harmless one without reading the metadata.
  'month:create',
  'month:update',
  'month:close',
  'month:delete',
  'lesson:create',
  'lesson:update',
  'lesson:reorder',
  'lesson:delete',
  // «الفيديوهات» — an uploaded lecture's files deleted from the bucket. Its own
  // action and not `lesson:update`: it is the one delete in the content domain
  // that cannot be undone from a backup, because the bytes were never in one.
  'video:delete',
  'enrollment:override',
  // quiz (Plan 5, instrumented by the Task 3 retrofit)
  'question:publish',
  // «انشر المسودات» — ONE row per bulk press, on top of the `question:publish`
  // row each published version already writes. The per-version rows say what
  // became ready; this one says it was one act, its scope (a category, or the
  // ticked ids) and how many would not validate — «مين نشر التلات تلاف سؤال
  // دول مرة واحدة» has no answer from three thousand identical rows.
  'question:publish-drafts',
  // «امسح السؤال» from the bank. ONE action for both outcomes, with
  // `metadata.mode` = `hard` (nobody ever answered it — the row is gone, and
  // `metadata.stem` is the only place left that says what it was) or
  // `archive` (somebody did — it left the bank and every result still renders).
  // A question a quiz still holds is refused and writes nothing.
  'question:delete',
  // «رجّعه للبنك» — the undo for an archive. A hard delete has no undo, by
  // design: nothing used it.
  'question:restore',
  // «صحّح من جديد» — answers already given moved onto a corrected version of
  // the question and marked again. ONE row per question, with the counts
  // (moved / raised / lowered / skipped) in `metadata`: it changes students'
  // grades in bulk, and «مين غيّر درجات الامتحان ده» must have an answer.
  'question:regrade',
  // «الإجابة المتسجّلة صح» on the overview's suspect-key band: the teacher
  // looked and the key stands, so the band stops listing the version. Logged
  // because it silences a warning about students' marks — «مين قال إن
  // الإجابة دي صح» must have an answer if the key turns out wrong after all.
  'question:key-confirm',
  'quiz:publish',
  'quiz:answer-edit',
  // Re-points an existing quiz at another lesson. Logged because it moves
  // every attempt already sat on it to a different row of the outline, and
  // «الكويز راح فين» has no other answer once the old lesson no longer has one.
  'quiz:move',
  // «أسئلة الألعاب» — لعبة في كورس اتغيّر هي بتسحب منين (الكويزات، أسئلة
  // الألعاب، دروس معيّنة). بيتسجّل لأن «المليون بقى فيه أسئلة الدرس ٣ بس» سؤال
  // ماحدش هيعرف يجاوبه من الأسئلة نفسها.
  'game:settings',
  // «قسم التحديات» — موضوع اتعمل، اتغيّر (اسمه، دروسه، اتشغّل/اتوقف)،
  // اتمسح، أو اتغيّر ترتيبهم. بيتسجّل لنفس سبب `game:settings`: «التحدّي ده
  // كان فيه الدرس التالت إمتى» مالوش إجابة من الأسئلة نفسها.
  'challenge-topic:create',
  'challenge-topic:update',
  'challenge-topic:delete',
  'challenge-topic:reorder',
  // «كتب خارجية» — الكتاب نفسه، ووحدة/درس جديد في شجرته. مش مسح — الحذف
  // مقصور على تصنيف فاضي، وبيتسجّل زي أي مسح تصنيف عادي.
  'external-book:create',
  'external-book:update',
  'external-book:create-unit',
  'external-book:create-lesson',
  'external-book:adopt-lesson',
  'external-book:move-lesson',
  // امتحانات نص/آخر الشهر. Their own actions rather than `quiz:*`, because the
  // question an audit of one answers is «الامتحان اتفتح إمتى وعلى إيه» — the
  // window and the syllabus — and folding them into quiz edits would bury that
  // inside every slot save the builder makes.
  'exam:create',
  'exam:update',
  'exam:publish',
  'exam:unpublish',
  'exam:delete',
  // التصحيح اليدوي — a human writing the mark on an answer no grader can score.
  // Recorded because it is the one place a person, not the engine, decides a
  // number that becomes the student's grade.
  'attempt:grade',
  // platform configuration (Plan 6)
  'settings:update',
  'branding:update',
  'flag:update',
  'nav:create',
  'nav:update',
  'nav:archive',
  'nav:restore',
  'nav:reorder',
  'home-block:create',
  'home-block:update',
  'home-block:archive',
  'home-block:restore',
  'home-block:reorder',
  'home-block:publish',
  'home-block:unpublish',
  /* «البانرات الترويجية» on the student dashboard. */
  'promo-banner:create',
  'promo-banner:update',
  'promo-banner:delete',
  'promo-banner:reorder',
  'media:upload',
  'media:archive',
  'media:restore',
  /**
   * PERMANENT delete — the row and the bytes, unlike `media:archive`.
   *
   * The entry carries the storage key, the filename, the size and the list of
   * places that referenced the asset at the moment it went, because after this
   * action there is nothing left to reconstruct any of that from. It is the
   * only surviving record of the file's existence.
   */
  'media:delete',
  /**
   * Re-cropping an asset already in the library: new bytes, new storage key,
   * SAME asset id — so every reference to it follows automatically.
   *
   * Distinct from `media:upload` because nothing was added to the library, and
   * distinct from `media:delete` because nothing was removed from it. The
   * entry carries both keys, which is what makes an old URL in a log traceable
   * to the asset it became.
   */
  'media:replace',
  /**
   * A STUDENT uploading their own profile photo — kept distinct from
   * `media:upload`, which is staff putting an asset in the library. They are
   * different questions to ask the log months later, they come from different
   * permissions (`profile:write` vs `media:write`), and folding them together
   * would make "who uploaded what" unanswerable for the one path every
   * account on the platform can reach.
   */
  'profile:avatar-upload',
  'taxonomy:create',
  'taxonomy:update',
  'taxonomy:archive',
  'student:update',
  /** «حفظ في جهات الاتصال» — phone numbers leaving the platform in bulk. */
  'student:export-contacts',
  'student:role-change',
  /**
   * حظر ورفع الحظر — three separate actions and not one `student:access`
   * toggle, for the same reason `student:role-change` is separate from
   * `student:update`: the log is read by someone asking a specific question
   * months later, and «مين حظر الطالب ده وإمتى» must be answerable without
   * filtering a generic action by a metadata field.
   *
   * `student:ban` is also the one entry here that is recorded on FAILURE as
   * well as success — a refused delete (the account owns authored content)
   * writes `outcome: 'failure'` with the blocking counts, because an admin
   * repeatedly trying to erase an account is worth seeing whether or not it
   * worked.
   */
  'student:ban',
  'student:unban',
  /**
   * The only irreversible action in this catalogue. Its metadata carries the
   * deleted account's EMAIL and NAME, not just the id — after the row is gone
   * `resourceId` resolves to nothing, and an audit entry whose subject cannot
   * be identified is not an audit entry. See `StudentsService.remove` for why
   * the write happens before the delete rather than after.
   */
  'student:delete',
  /**
   * Overwriting a student's password. Metadata never carries the password
   * itself — only the actor — for the same reason `student:ban`'s reason is
   * free text and this is not: a hash cannot be reconstructed from this
   * entry, and it must not become the one place in `audit_log` that could
   * ever be mistaken for holding a credential in the clear.
   */
  'student:set-password',
  /**
   * نفس حجة `student:set-password` فوق بالظبط، بس للفريق — شوف تعليقها في
   * `permissions.ts` وفي `StudentsService.setStaffPassword`.
   */
  'staff:set-password',
  /**
   * «نسيت كلمة السر» — the student changed their own password with a code
   * sent to their WhatsApp. `actorUserId` is the student themself; metadata
   * never carries the code or the password, same rule as `student:set-password`.
   */
  'user:password-reset',
  /**
   * «تغيير كلمة السر» من صفحة الطالب نفسه — بكلمة السر الحالية، مش بكود.
   * Same body as `staff:set-password`'s self-change (`auth/change-own-password.ts`);
   * metadata carries only whether other devices were signed out.
   */
  'user:password-change',
  'staff:update',
  /**
   * «سجّل خروج» من صفحة الطالب، وحد الأجهزة بتاعه.
   *
   * Two entries, not one `student:devices`: kicking a session is something
   * done TO the account right now, raising its limit is a standing policy on
   * it, and «مين خرّج الطالب ده من موبايله» and «مين سمحله بأربع أجهزة» are
   * asked by different people for different reasons. The revoke carries the
   * device name (or `all`), the limit carries from → to — neither is
   * recoverable from the tables afterwards, since the device rows are only
   * stamped and the override column is overwritten.
   */
  'student:revoke-session',
  'student:device-limit',
  /**
   * Opening and closing a single course for a single student — the key to
   * `Course.requiresGrant`.
   *
   * Recorded separately from `student:update` because it is the entry anyone
   * asking "who gave this student this course, and when" is looking for, and
   * because a revocation is the one student-facing action that TAKES something
   * away. `access_grant` rows are never deleted (revoking stamps `revokedAt`),
   * so the audit log and the grant table agree with each other.
   */
  'student:grant-course',
  'student:revoke-course',
  'attempt:unlock',
  // «نيوز» — the public articles section. publish/unpublish are recorded
  // separately from update because they are the two entries anyone auditing
  // "what went live on the site, and when" is actually looking for.
  'news:create',
  'news:update',
  'news:publish',
  'news:unpublish',
  'news:delete',
  'pdf:create',
  'pdf:update',
  'pdf:publish',
  'pdf:unpublish',
  'pdf:delete',
  /**
   * التسويق — outbound WhatsApp.
   *
   * Five entries rather than one, and the split is not ceremonial: this is the
   * only subsystem on the platform that speaks to people OUTSIDE it, from a
   * number that belongs to a person rather than to the company. «مين شغّل
   * الحملة دي، وامتى، وعلى كام رقم» is the question that gets asked after a
   * complaint, and `campaign:start` is the entry that answers it — it carries
   * the frozen recipient count and the pacing the run was started with, both
   * of which can be edited on a draft and neither of which the row will still
   * show a week later.
   *
   * `whatsapp:link` records the device pairing itself, because linking a
   * sender number is the moment the platform gains the ability to speak as
   * somebody, and nothing else in the log would show it happening.
   */
  'campaign:create',
  'campaign:update',
  'campaign:start',
  'campaign:pause',
  'campaign:cancel',
  'campaign:delete',
  'whatsapp:link',
  'whatsapp:unlink',
  // One message to one number, to find out what the sender is actually doing.
  // Audited because it puts a real message on a real stranger's phone outside
  // any campaign, and because the `lid` it records is the one fact anybody
  // will want back when asking why a campaign delivered to nobody.
  'whatsapp:test-send',
  // «احفظهم في واتساب» — starting or stopping a run that writes thousands of
  // contacts into the linked number's own account. The run, not each contact.
  'whatsapp:contacts-start',
  'whatsapp:contacts-pause',
  // «الرد الآلي». The settings and the answers are what the bot SAYS from
  // the instructor's number, so a change to either is worth a row; a reply
  // typed in the WhatsApp inbox is a message to a real person, audited for the
  // same reason as a test send.
  'wa-bot:settings',
  'wa-bot:answer-update',
  'wa-bot:answer-create',
  'wa-bot:answer-reset',
  'wa-bot:reply',
  // Vodafone Cash course subscriptions. `payment:submit` is written by the
  // STUDENT — the one auditable action in this list an admin never takes —
  // because a rejected claim's whole value is a durable record of exactly
  // what was claimed, and that trail has to start before any admin looks
  // at it.
  'payment:submit',
  'payment:approve',
  'payment:reject',
  // The subscription NOBODY approved: an InstaPay transfer whose amount
  // matched a reserved piastre code to the piastre, granting access with no
  // human in the loop — see `PaymentsService.grantFromMatchedTransfer`. Its
  // own action rather than a flavour of `payment:approve` precisely because
  // the log's job here is to answer "who decided this", and the honest answer
  // is nobody: the row carries a null actor and the transfer id instead.
  'payment:auto-approve',
  // «التحويلات الواردة» — text captured off the receiving phone and posted by
  // an iOS Shortcut (`transfer:ingest`), and an admin marking an unexplained
  // transfer as needing no action (`transfer:dismiss`). The ingest is written
  // by a token-authenticated request with no session behind it, so it is the
  // second action in this list with no admin actor.
  'transfer:ingest',
  'transfer:dismiss',
  // The platform binding an InstaPay address to a student for the first time
  // — see `StudentPaymentAddress`. Its own action because it is the one event
  // here with consequences for FUTURE money: every later transfer from that
  // address approves a claim without a human, so "when did we start believing
  // this address is his" has to be answerable.
  'transfer:learn-address',
  // A book order that marked itself paid because the money arrived from an
  // address the platform recognises — the `book-order:pay` a student's own
  // screenshot upload writes, with no student and no screenshot behind it.
  'book-order:auto-pay',
  // The admin student page's own entry point into the same subscription
  // machinery — recording a payment that happened outside this review flow,
  // or comping a term for free (`payment:admin-subscribe`), and closing one
  // of those or a genuinely paid subscription back down
  // (`payment:admin-cancel-subscription`). Split from `payment:approve` even
  // though both reach the same `AccessGrant` state: one is a REVIEW of a
  // student's own claim, the other is the admin acting with no claim behind
  // it at all — a materially different fact for the log to distinguish.
  'payment:admin-subscribe',
  'payment:admin-cancel-subscription',
  // `/admin/finance`'s own mutation power over a live subscription — see
  // `FinanceService`. Distinct from the pair above even though `finance-
  // cancel` reaches the same `revokedAt` stamp as `payment:admin-cancel-
  // subscription`: this one always carries a reason and an explicit
  // show-to-student choice, which that older action never recorded.
  'payment:finance-edit-amount',
  'payment:finance-edit-dates',
  'payment:finance-cancel',
  // الكتاب الورقي — `book-order:submit` and `book-order:pay` are both
  // written by the STUDENT, same reasoning as `payment:submit` above: the
  // trail starts with the address form, before any payment, so an admin can
  // already see someone started an order even if they never finish it.
  // `book-order:ship` is the one admin action, «اتشحن» — see the
  // `BookOrder` model doc for why there is no separate `book-order:approve`
  // between submitting the screenshot and shipping.
  'book-order:submit',
  'book-order:pay',
  /*
   * «نفس التحويلة على طلبين» — written by the PLATFORM, not by a person.
   *
   * The receipt OCR found this order's «رقم العملية» already recorded against
   * another order. The byte hash and the perceptual hash refuse a re-used
   * receipt outright at payment time; this one cannot, because reading the
   * number costs a second and therefore happens AFTER the order is saved (see
   * `BookOrdersService.readReceiptAfterwards`). So it is the only duplicate
   * signal that arrives as a row to read rather than as a refusal.
   *
   * `outcome: 'success'` — the ENTRY was written successfully. It is a finding,
   * not a failure, and the thing it found is in `metadata.alsoOnRef`.
   */
  'book-order:duplicate-receipt',
  /*
   * «المبلغ اللي على الإيصال أقل من المطلوب» — also written by the platform.
   *
   * Separate from `duplicate-receipt` because they send the admin to look at
   * two different things: one is another order to compare against, the other is
   * a number on a picture to check against what the basket costs. Folding them
   * into one action would make «وريني اللي المبلغ فيه ناقص» a metadata filter
   * on a log whose whole point is that its actions are findable.
   *
   * Both set the same hold — see `BookOrder.heldForReviewAt` — and neither
   * changes the order's status: the money was still claimed, and the parcel is
   * simply not printed until somebody says so.
   */
  'book-order:held-for-review',
  /* «راجعته وتمام» — the admin clearing either hold by hand. The only one of
     the three a person writes. */
  'book-order:review-cleared',
  // «راح للمطبعة» — its own row and not a `metadata` flag on `ship`, for the
  // same reason `deliver` is separate: «الطلب ده راح للمطبعة إمتى» is a
  // question asked about a run that came back short, and an action whose name
  // says «اتشحن» cannot answer it. Nothing is sent to the student here, so this
  // is also the one book-order transition whose trail is the ONLY record it
  // happened.
  'book-order:printing',
  // «اتبعت لشركة الشحن» — the data went into the courier's system, usually
  // with the print run. Separate from `ship` because the parcel is still at the
  // printer; `ship` is the day their agent collected it.
  'book-order:courier',
  // A status the courier's webhook reported. No admin behind it — the actor is
  // their system, and the metadata carries what it said.
  'book-order:courier-status',
  'book-order:ship',
  // The rest of the courier leg and the two judgements about an order.
  //
  // `book-order:deliver` is split from `ship` even though the same desk presses
  // both: «مين قال إنه وصل» is the first question on the day it turns out it
  // did not, and folding arrival into the shipping action would answer it with
  // a row that says something else happened.
  //
  // `reject` / `delete` / `restore` are three actions and not one with a flag,
  // because they are three different facts to go looking for. Rejecting is a
  // decision the STUDENT was told about, and its metadata carries the reason
  // verbatim — the same sentence they read. Deleting hides the row from every
  // working list, so its metadata carries the status the order was deleted FROM,
  // which is what the «المحذوفة» tab shows and what a restore has to put back.
  // Restoring records the reason it had been deleted for, because the column
  // holding it is cleared by the same write.
  'book-order:deliver',
  // «مرتجع» — the parcel came back. Its own row because «مين قال إنه رجع؟» is
  // asked on the day the student says it never left.
  'book-order:return',
  'book-order:reject',
  'book-order:delete',
  'book-order:restore',
  /** «ده كان مجاني» — re-labelling a zero-total order that predates the free
   *  switch. Never moves money: the endpoint refuses any order that collected
   *  any, so this row can only ever mean a label changed. */
  'book-order:mark-free',
  /**
   * «الفلوس وصلت» — an admin settling an order the student never paid for
   * through the site: a wallet transfer, cash in hand, a parent on the phone.
   *
   * Its own action and NOT `book-order:pay`, which is written by the STUDENT —
   * the same split as `payment:admin-subscribe` against `payment:submit`. The
   * question the trail has to answer is «مين قال إن ده اتدفع ومحدش رفع صورة», and
   * a row that says the customer paid cannot answer it.
   *
   * ⚠️ Unlike `book-order:mark-free` this one CAN move money: settling as
   * «مجاني» waives a basket that was really going to collect, so the metadata
   * carries `amountCentsBefore` — the audit row is the only place that number
   * survives, because the order now says 0.
   */
  'book-order:mark-paid',
  // «أضف طلب كتاب» — the admin student-page-style entry point into the same
  // `BookOrder` model, recording a customer's order directly rather than
  // reviewing one the customer submitted themselves. Split from
  // `book-order:submit` for the same reason `payment:admin-subscribe` is
  // split from `payment:submit`: one is written by the CUSTOMER, the other
  // by an ADMIN acting with no submission behind it at all.
  'book-order:admin-create',
  // «أعدل الطلب» — an admin rewriting an existing order's basket, delivery fee,
  // discount, address or internal note. Its own action rather than folded into
  // `book-order:admin-create` because the question the trail has to answer is
  // «مين غيّر الفلوس بعد ما اتقالت للزبون» — and a create and an edit answer it
  // very differently. The metadata carries the field names and the new total,
  // never the address text.
  'book-order:update',
  // «قسم الكتب» — the CATALOGUE, not an order. Separate actions on a separate
  // `resourceType` (`books`), so «مين غيّر السعر» is one filter on the audit
  // viewer rather than a hunt through a list of shipping events.
  'book:create',
  'book:update',
  'book:delete',
  // المصروفات. Its own `resourceType` (`expenses`) for the same reason the
  // three above have one: «مين كتب الرقم ده في الحسابات» has to be one filter
  // on the audit viewer. `expense:delete` carries the title and the amount in
  // its metadata, because after a delete the audit row is the only remaining
  // record of what the row said.
  'expense:create',
  'expense:update',
  'expense:delete',
  // «أكواد الفتح». On their own `resourceType` (`unlock_codes`) so «مين عمل
  // الكود ده» and «مين سحب اللي فتحه» are one filter each. `redeem` is the
  // STUDENT's action and is recorded too: it is the moment content opened
  // without a payment row behind it, and the audit row is the only place that
  // says who typed which code from which session.
  'unlock-code:create',
  'unlock-code:redeem',
  'unlock-code:revoke',
  'unlock-code:delete',
  // «السناتر». Door scans are NOT here — each one is already a row in
  // `attendance_records` carrying who scanned it; auditing every card read at
  // a busy door would be the audit log's biggest writer for no new fact. What
  // IS here is every hand edit: a centre or slot changed, a booking moved by
  // an admin, attendance written or deleted by hand.
  'center:create',
  'center:update',
  'center:delete',
  'center-slot:create',
  'center-slot:update',
  'center-slot:delete',
  'center-booking:set',
  'attendance:record',
  'attendance:remove',
  // الواجب. The first two are AUTHORING (the questions on a lecture) and sit on
  // the `lessons` resource with every other edit to a lecture's content; the
  // last two are MARKING and sit on `homework_submissions`, because the
  // question the trail has to answer about those is «مين مسح صور الطالب» —
  // accepting an answer deletes the photographs, and after that this row is the
  // only record that they existed.
  'lesson:set-homework',
  'lesson:remove-homework',
  'homework:accept',
  // «السؤال المقالي اليومي» — writing the schedule, and marking an answer
  // (which also deletes its photographs).
  'essay:create',
  'essay:update',
  'essay:delete',
  'essay:mark',
  'homework:return',
  /*
   * لوحة الشرف بالإيد — نشر اسم طالب قاصر على صفحة عامة بدوسة زرار.
   *
   * تلات أكشنز مش واحد، ومفيش فيهم زيادة: «مين نشر اسم الطالب ده، وإمتى»
   * سؤال بيتسأل بعد شكوى من أهل، و«مين شاله» سؤال تاني خالص. والتعديل بيغيّر
   * المركز والسبب — يعني بيغيّر اللي مكتوب على الصفحة العامة من غير ما يضيف
   * ولا يشيل صف.
   *
   * `honor:remove` بيحمل الاسم والسبب في الـmetadata: بعد المسح الصف بيبقى
   * راح، والسطر ده بيبقى الأثر الوحيد إنه كان موجود.
   *
   * الورقة المثبّتة من شاشة التصحيح مش هنا — دي بتتسجّل مع `attempt:*`،
   * ومكانها الطبيعي مع الورقة نفسها.
   */
  'honor:add',
  'honor:update',
  'honor:remove',
  /* «الأوائل من امتحان الشهر» — one row for the whole published top ten
     (who went up, who came off, who moved), because it is one decision. */
  'honor:publish-exam',
  /*
   * «اختبارات مجانية» — public practice sets. A set's lifecycle is three
   * verbs (`update` carries publish/unpublish as a field flip, the way
   * `term:update` carries a reprice); everything done to its QUESTIONS is one
   * verb with `operation` (add|edit|delete|reorder) in metadata, the
   * `section:update` convention — «مين غيّر أسئلة الدرس ده» is one filter.
   */
  'practice:create',
  'practice:update',
  'practice:delete',
  'practice:questions',
  /*
   * «المحفظة» — every movement of a student's money, each its own action so
   * «مين شحنله» and «مين خصم منه» are filters, not metadata searches. Each is
   * written INSIDE the transaction that writes the ledger row (`recordTx`),
   * so there is no wallet movement without its audit row and no audit row for
   * a movement that rolled back.
   *
   * `topup-submit` and `purchase` are written by the STUDENT, like
   * `payment:submit`. `code-redeem` is the money half of `unlock-code:redeem`
   * on a wallet code — its own row, because «الكود ده حط كام في محفظة مين»
   * is a money question the unlock-code log cannot answer.
   */
  'wallet:topup-submit',
  'wallet:topup-approve',
  'wallet:topup-reject',
  'wallet:admin-credit',
  'wallet:admin-debit',
  'wallet:code-redeem',
  'wallet:purchase',
  'wallet:refund',
  /*
   * «ادعي صاحبك». `reward` is the money landing in both wallets, `block` an
   * abuse rule refusing it, `reverse` it coming back after a refund, `void`
   * an admin cancelling it, `settings` the program's numbers changing.
   */
  'referral:reward',
  'referral:block',
  'referral:reverse',
  'referral:void',
  'referral:settings',
  /*
   * «كوبونات الخصم». The admin's three acts on a code. A student's USE of one
   * is not its own action: it rides on the `payment:submit` / `wallet:purchase`
   * row of the claim it priced (`metadata.coupon`), and a release on the
   * `payment:reject` that caused it.
   */
  'coupon:create',
  'coupon:update',
  'coupon:delete',
  /*
   * «ستوديو التصميم». Every act on the designer's folders is audited, the
   * designer's own included: the account belongs to someone outside the
   * teaching team, and «مين مسح التصميم ده» has to have an answer that does not
   * depend on asking them. `design:publish` is the one that reaches students —
   * a design becoming a site image — and carries the new media asset's id.
   */
  'design:folder-create',
  'design:folder-update',
  'design:folder-delete',
  'design:upload',
  'design:replace',
  'design:update',
  'design:delete',
  'design:publish',
  /*
   * «استوديو البوستات». `social:publish` is the one that puts something on a
   * public page under the teacher's name — through the Graph API, or marked
   * by hand after a manual post (`mode` in metadata). `social:connection`
   * records that the Page token changed, never the token itself.
   */
  'social:update',
  'social:publish',
  'social:connection',
  /*
   * «يوتيوب». `youtube:connect`/`youtube:disconnect` record that the channel's
   * OAuth grant changed, never the token. `youtube:update` and
   * `youtube:thumbnail` change a PUBLIC video under the teacher's name, so
   * they carry the video id and which fields were sent.
   */
  'youtube:connect',
  'youtube:disconnect',
  'youtube:update',
  'youtube:thumbnail',
  /**
   * «البث المباشر». A broadcast created, started/stopped by hand, or deleted
   * (by a person or by its timer — `metadata.by`). Never the stream key.
   */
  'live:create',
  'live:transition',
  'live:delete',
  /** Phase 2: a broadcast's settings or thumbnail changed on YouTube. */
  'live:update',
  'live:thumbnail',
  /** «فاصل إعلاني» sent to YouTube, and a recording saved as a lecture (with its `lessonId`). */
  'live:ad-break',
  'live:save-lesson',
  /** The teacher deleted/pinned a chat message, muted someone, or cleared the chat. */
  'live:chat-moderate',
  'live:chat-clear',
  /*
   * «المونتاج». Audited for the studio's reason — the editor's account belongs
   * to someone outside the team. `montage:publish` is the one that reaches
   * students: a hand-over put on a lesson, with the lesson's id.
   */
  'montage:upload',
  'montage:update',
  'montage:delete',
  'montage:publish',
  // The editor accounts themselves, managed from «المونتاج».
  'montage:editor-create',
  'montage:editor-password',
  'montage:editor-disable',
  'montage:editor-enable',
  /*
   * «حجز السناتر». `review` carries which decision (confirm / reject / cancel /
   * reopen) — the one that says money was accepted. The manager rows are the
   * centre owners' logins, for the editors' reason: accounts that belong to
   * someone outside the team.
   */
  'center-reservation:review',
  'center-reservation:delete',
  'center-reservation:settings',
  'center-reservation:center',
  'center-reservation:claim',
  'center-reservation:checkin',
  'center-manager:create',
  'center-manager:password',
  'center-manager:disable',
  'center-manager:enable',
  /*
   * «لوحته» — the platform owner opened this stack's admin from his control
   * plane, with no password (`admin/owner-sign-in.ts`). The instructor's own
   * log is where they can see that it happened and when.
   */
  'platform:owner-sign-in',
  /*
   * «رابط دخول» — a one-time sign-in link sent to a student's WhatsApp
   * (`admin/login-link.ts`), recovery for the cookies the pre-2026-12-04
   * rolling bug let expire. `issue` is one row per link minted (never the
   * token — only its id prefix), `use` per link opened, `refused` per open
   * that did not sign anyone in, with the reason.
   */
  'student:login-link-issue',
  'student:login-link-use',
  'student:login-link-refused',
  /*
   * «ربط Claude». `create`/`revoke` are the key's lifecycle (never the key
   * itself — only its id and hint). `use` is one row per WRITE made with a
   * key, and per request a key was refused: what an assistant changed, and
   * what it tried to, must be answerable from this log alone. Reads are not
   * logged — marking one batch reads hundreds of rows.
   */
  'agent-token:create',
  'agent-token:revoke',
  'agent-token:use',
] as const;

export const AuditActionSchema = z.enum(AUDIT_ACTIONS);
export type AuditAction = z.infer<typeof AuditActionSchema>;

export const AuditOutcomeSchema = z.enum(['success', 'failure', 'denied']);
export type AuditOutcome = z.infer<typeof AuditOutcomeSchema>;

export const AuditEntrySchema = z.object({
  /** BigInt serialised as a decimal string — JSON has no 64-bit integer. */
  id: z.string(),
  occurredAt: z.string(),
  actorUserId: z.string().nullable(),
  actorEmail: z.string().nullable(),
  actorIp: z.string().nullable(),
  action: AuditActionSchema,
  resourceType: z.string(),
  resourceId: z.string().nullable(),
  outcome: AuditOutcomeSchema,
  metadata: z.unknown().nullable(),
  prevHash: z.string().nullable(),
  hash: z.string(),
});

export type AuditEntry = z.infer<typeof AuditEntrySchema>;

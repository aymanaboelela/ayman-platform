import 'dotenv/config';
import { randomUUID } from 'node:crypto';
import { type INestApplication, Module } from '@nestjs/common';
import { APP_GUARD, DiscoveryModule, Reflector } from '@nestjs/core';
import { Test } from '@nestjs/testing';
import { PrismaPg } from '@prisma/adapter-pg';
import request from 'supertest';

import {
  BETTER_AUTH,
  type BetterAuthLike,
  type BetterAuthSessionResult,
} from '../auth/better-auth.token';
import { AuthGuard } from '../auth/guards/auth.guard';
import { FeatureGuard } from '../auth/guards/feature.guard';
import { HealthController } from '../health/health.controller';
import { SessionController } from '../auth/session.controller';
import { PrismaClient } from '../generated/prisma/client';
import { PrismaService } from '../prisma/prisma.service';

import { AuditModule } from '../audit/audit.module';
import { TaxonomyModule } from '../modules/taxonomy/taxonomy.module';
import { ProfileModule } from '../modules/profile/profile.module';
import { SessionsModule } from '../modules/sessions/sessions.module';
import { EnrollmentModule as EnrollmentProviderModule } from '../modules/enrollment/enrollment.module';
import { EntitlementModule } from '../modules/entitlement/entitlement.module';
import { ProgressModule } from '../modules/progress/progress.module';
import { ContentModule } from '../modules/content/content.module';
import { CatalogModule } from '../modules/catalog/catalog.module';
import { PlayerModule } from '../modules/player/player.module';
import { DashboardModule } from '../modules/dashboard/dashboard.module';
import { GuardianModule } from '../modules/guardian/guardian.module';
import { PasswordResetModule } from '../modules/password-reset/password-reset.module';
import { LoginLinkModule } from '../modules/login-link/login-link.module';
import { UnlockCodesModule } from '../modules/unlock-codes/unlock-codes.module';
import { CentersModule } from '../modules/centers/centers.module';
import { CenterReservationsModule } from '../modules/center-reservations/center-reservations.module';
import { SettingsModule } from '../modules/admin/settings/settings.module';
import { StudentsModule } from '../modules/admin/students/students.module';
import { AdminTaxonomyModule } from '../modules/admin/taxonomy/admin-taxonomy.module';
import { MediaModule } from '../modules/media/media.module';
import { FlagsModule } from '../modules/admin/flags/flags.module';
import { AdminProfileModule } from '../modules/admin/profile/admin-profile.module';
import { TenantEntitlementsModule } from '../modules/tenant-entitlements/tenant-entitlements.module';
import { RolesModule } from '../modules/admin/roles/roles.module';
import { NavigationModule } from '../modules/admin/navigation/navigation.module';
import { HomeBlocksModule } from '../modules/admin/home-blocks/home-blocks.module';
import { PromoBannersModule } from '../modules/promo-banners/promo-banners.module';
import { SubscribersModule } from '../modules/subscribers/subscribers.module';
import { AcquisitionModule } from '../modules/acquisition/acquisition.module';
import { AgentTokensModule } from '../modules/agent-tokens/agent-tokens.module';
import { WaHistoryModule } from '../modules/wa-history/wa-history.module';
import { AdminHonorBoardModule } from '../modules/admin/honor-board/honor-board.module';
import { NewsModule } from '../modules/news/news.module';
import { PdfsModule } from '../modules/pdfs/pdfs.module';
import { DesignsModule } from '../modules/designs/designs.module';
import { SocialPostsModule } from '../modules/social-posts/social-posts.module';
import { YoutubeStudioModule } from '../modules/youtube-studio/youtube-studio.module';
import { LiveModule } from '../modules/live/live.module';
import { MontageModule } from '../modules/montage/montage.module';
import { PracticeModule } from '../modules/practice/practice.module';
import { AuditReadModule } from '../modules/admin/audit/audit-read.module';
import { CohortAnalyticsModule } from '../modules/analytics/analytics.module';
import { DiagnosticsController } from '../modules/diagnostics/diagnostics.controller';
import { AdminErrorsController } from '../modules/diagnostics/admin-errors.controller';
import { DiagnosticsService } from '../modules/diagnostics/diagnostics.service';
import { AssistantController } from '../modules/assistant/assistant.controller';
import { AdminInboxController } from '../modules/assistant/admin-inbox.controller';
import { AssistantAskController } from '../modules/assistant/ai/assistant-ask.controller';
import { OutreachModule } from '../modules/outreach/outreach.module';
import { MarketingController } from '../modules/marketing/marketing.controller';
import { WhatsappInboundController } from '../modules/marketing/whatsapp-inbound.controller';
import { WhatsappReceiptController } from '../modules/marketing/whatsapp-receipt.controller';
import { AdminBroadcastController } from '../modules/outreach/admin-broadcast.controller';
import { AdminFollowUpController } from '../modules/follow-up/follow-up.controller';
import { FollowUpService } from '../modules/follow-up/follow-up.service';
import { BroadcastService } from '../modules/outreach/broadcast.service';
import { CampaignService } from '../modules/marketing/campaign.service';
import { AudienceService } from '../modules/marketing/audience.service';
import { CourseOfferService } from '../modules/marketing/course-offer.service';
import { EMPTY_AUDIENCE } from '@ayman/contracts/marketing/campaign';
import { WhatsappDeviceService } from '../modules/marketing/whatsapp-device.service';
import { WaContactsController } from '../modules/marketing/wa-contacts.controller';
import { WaContactsService } from '../modules/marketing/wa-contacts.service';
import { CheckoutIntentsController } from '../modules/auto-outreach/checkout-intents.controller';
import { AdminAutoOutreachController } from '../modules/auto-outreach/admin-auto-outreach.controller';
import { CheckoutIntentsService } from '../modules/auto-outreach/checkout-intents.service';
import { AutoOutreachCandidates } from '../modules/auto-outreach/auto-outreach-candidates.service';
import { AutoOutreachOverviewService } from '../modules/auto-outreach/auto-outreach-overview.service';
import { WaBotController } from '../modules/wa-bot/wa-bot.controller';
import { WaBotService } from '../modules/wa-bot/wa-bot.service';
import { WaBotBrainService } from '../modules/wa-bot/wa-bot-brain.service';
import { WaBotFactsService } from '../modules/wa-bot/wa-bot-facts.service';
import { WaBotIdentityService } from '../modules/wa-bot/wa-bot-identity.service';
import { WaBotSettingsService } from '../modules/wa-bot/wa-bot-settings.service';
import { AssistantService } from '../modules/assistant/assistant.service';
import { ConversationAttachmentService } from '../modules/assistant/conversation-attachment.service';
import { AssistantAiService } from '../modules/assistant/ai/assistant-ai.service';
import { AssistantStudentService } from '../modules/assistant/ai/assistant-student.service';
import { AssistantFactsService } from '../modules/assistant/ai/assistant-facts.service';
import { AssistantQuestionService } from '../modules/assistant/ai/assistant-question.service';
import { AdminAssistantQuestionsController } from '../modules/assistant/ai/admin-questions.controller';
import { NotificationsService } from '../modules/notifications/notifications.service';
import { NotificationsRealtimeService } from '../modules/notifications/notifications-realtime.service';
import { OptionalSessionService } from '../auth/optional-session.service';
import { PaymentsController } from '../modules/payments/payments.controller';
import { AdminPaymentsController } from '../modules/payments/admin-payments.controller';
import { AdminTransfersController } from '../modules/payments/admin-transfers.controller';
import { TransfersIngestController } from '../modules/payments/transfers-ingest.controller';
import { AdminFinanceController } from '../modules/payments/admin-finance.controller';
import { AdminMobileController } from '../modules/admin-mobile/admin-mobile.controller';
import { AdminMobileService } from '../modules/admin-mobile/admin-mobile.service';
import { PushService } from '../modules/notifications/push.service';
import { PaymentsService } from '../modules/payments/payments.service';
import { TransfersService } from '../modules/payments/transfers.service';
import { FinanceService } from '../modules/payments/finance.service';
import { FinanceDailyService } from '../modules/payments/finance-daily.service';
import { BookOrdersController } from '../modules/book-orders/book-orders.controller';
import { AdminBookOrdersController } from '../modules/book-orders/admin-book-orders.controller';
import { BookOrdersService } from '../modules/book-orders/book-orders.service';
import { BookOrderCourierService } from '../modules/book-orders/courier/book-order-courier.service';
import { TorodClient } from '../modules/book-orders/courier/torod.client';
import { TorodWebhookController } from '../modules/book-orders/courier/torod-webhook.controller';
import { BooksController } from '../modules/books/books.controller';
import { AdminBooksController } from '../modules/books/admin-books.controller';
import { ExpensesController } from '../modules/expenses/expenses.controller';
import { ExpensesService } from '../modules/expenses/expenses.service';
import { FinanceOverviewService } from '../modules/expenses/finance-overview.service';
import { WalletController } from '../modules/wallet/wallet.controller';
import {
  AdminWalletController,
  AdminWalletTopupsController,
} from '../modules/wallet/admin-wallet.controller';
import { WalletService } from '../modules/wallet/wallet.service';
import { BooksService } from '../modules/books/books.service';
import { ArenaModule } from '../modules/arena/arena.module';
import { MistakesModule } from '../modules/mistakes/mistakes.module';
import { ShareCardsModule } from '../modules/share-cards/share-cards.module';
import { EngagementModule } from '../modules/engagement/engagement.module';
import { DailyEssayModule } from '../modules/daily-essay/daily-essay.module';
import { ReferralsController } from '../modules/referrals/referrals.controller';
import { AdminReferralsController } from '../modules/referrals/admin-referrals.controller';
import { ReferralsService } from '../modules/referrals/referrals.service';
import { AdminCouponsController } from '../modules/coupons/admin-coupons.controller';
import { CouponsService } from '../modules/coupons/coupons.service';
import { AdminAttemptsOverviewController } from '../modules/quiz/admin-attempts-overview.controller';
import { AttemptsOverviewService } from '../modules/quiz/attempts-overview.service';

import { enumerateRoutes, type RouteRef } from './route-inventory';

/** جسم صحيح لـ`POST /admin/challenge-topics/:courseId` — درس من كورس مش موجود. */
const CHALLENGE_TOPIC_BODY = { title: 'الوحدة الأولى', sectionIds: [], lessonIds: ['01990000-0000-7000-8000-00000000abcd'], isActive: true };

/** جسم صحيح لـ`PUT /admin/game-banks/:courseId/modes` — الافتراضي في التلاتة. */
const GAME_MODES_BODY = {
  race: { useQuizzes: true, useBank: true, lessonIds: [] },
  millionaire: { useQuizzes: true, useBank: true, lessonIds: [] },
  survival: { useQuizzes: true, useBank: true, lessonIds: [] },
};

/**
 * THE full-product authorization matrix. Plan 5's `quiz.authz.spec.ts`
 * already covers the quiz module's ~36 routes (attempt lifecycle, appeals,
 * admin quiz/question/attempt/analytics controllers) with its own 64-case
 * table against the real `AuthGuard` and the real permission map — this file
 * does not duplicate that, it extends the SAME PATTERN to every controller
 * quiz.authz.spec.ts does not touch: content, catalog, player, progress,
 * dashboard, enrollment, profile, sessions, taxonomy, and every Plan 6 admin
 * module (settings, students, taxonomy, media, flags, navigation, home-
 * blocks, audit).
 *
 * Deliberately excludes `AuthModule` (real Better Auth + its ESM-only HTTP
 * handler) and `SecurityModule` (registers `CsrfGuard` as a second
 * `APP_GUARD`) — both for the same reason `quiz.authz.spec.ts` excludes
 * them: this matrix's job is AUTHORIZATION (who may call what), not session
 * issuance or CSRF, and mixing either in would make every POST/PATCH/DELETE
 * row need a real cookie-based CSRF token for no benefit to what this file
 * is actually checking. `SessionController` (`GET /api/session`) and
 * `HealthController` (`GET /api/health`) are added directly, by class, so
 * their routes are exercised without importing `AuthModule`.
 */
describe('authorization matrix (every route Plan 5 does not already cover)', () => {
  let prisma: PrismaService;
  let owner: PrismaClient;

  let anonApp: INestApplication;
  let studentApp: INestApplication;
  let otherApp: INestApplication;
  let adminApp: INestApplication;
  let routes: RouteRef[];

  // Actors.
  let adminId: string;
  let studentId: string;
  let otherStudentId: string;

  // Content the STUDENT owns/has access to; `otherStudentId` has neither.
  let courseId: string;
  let courseSlug: string;
  let sectionId: string;
  let lessonId: string;
  let resourceId: string;

  // A second, throwaway course/section/lesson for mutate-permission rows
  // that must not disturb the fixtures above.
  let scratchCourseId: string;
  let scratchSectionId: string;
  let scratchLessonId: string;

  // Sessions/devices: one belonging to the student, one to otherStudent.
  let studentDeviceId: string;
  let otherDeviceId: string;

  // Existing seeded taxonomy (from `prisma/seed.ts`), read-only here.
  let governorateCode: string;

  // Admin-content fixtures created fresh by this file.
  let homeBlockId: string;
  let newsPostId: string;
  let practiceSetId: string;
  let practiceQuestionId: string;
  let practiceLessonCode: string;
  let navItemId: string;
  let honorPinId: string;
  const FLAG_KEY = 'catalog.showComingSoon';

  function sessionFor(userId: string, role: 'student' | 'admin'): BetterAuthSessionResult {
    const now = new Date();
    return {
      session: { id: `sess-${userId}` },
      user: { id: userId, email: `${userId}@example.test`, name: 'Matrix', emailVerified: true, role, createdAt: now, updatedAt: now },
    };
  }

  async function buildApp(getSession: () => Promise<BetterAuthSessionResult | null>): Promise<INestApplication> {
    const fakeAuth: BetterAuthLike = { api: { getSession } };

    @Module({
      /*
       * المساعد's two controllers are registered BY CLASS rather than by
       * importing `AssistantModule`, which imports `AuthModule` — the one
       * module this file deliberately excludes (real Better Auth, ESM-only
       * HTTP handler). The three providers below are what that module would
       * have supplied, and `OptionalSessionService` resolves `BETTER_AUTH`
       * from the fake session factory already provided here.
       *
       * The error log's two controllers are here for exactly the same reason:
       * `DiagnosticsModule` imports `AuthModule` for `OptionalSessionService`,
       * so importing it would drag the real handler in and fail at module load
       * rather than at any assertion. Same treatment, same fake session.
       */
      controllers: [
        HealthController,
        SessionController,
        AssistantController,
        AdminInboxController,
        AssistantAskController,
        AdminAssistantQuestionsController,
        DiagnosticsController,
        AdminErrorsController,
        MarketingController,
        // «احفظهم في واتساب». Its service is in `providers`; its runner is NOT
        // (a cron, and it injects the global Redis — same as `CampaignRunner`).
        WaContactsController,
        WhatsappInboundController,
        // «رسايل الواتساب التلقائية». The controllers and their services, not
        // `AutoOutreachModule`: that module also provides the sweeper, which
        // injects the global Redis connection — same reason the marketing
        // services are listed one by one below.
        CheckoutIntentsController,
        AdminAutoOutreachController,
        // ⚠️ THIS FIXTURE IS AN EXPLICIT LIST, NOT `AppModule`.
        //
        // A controller that exists in production and is missing here is not
        // "untested" — it is invisible: `enumerateRoutes()` never sees it, so
        // the coverage assertions below pass while saying nothing, and any
        // MATRIX row aimed at it answers 404 instead of the 401/403 it claims
        // to be checking. Both of these were added to the product without
        // being added here.
        WhatsappReceiptController,
        // «الرد الآلي» — the bot's admin routes. Its services are listed in
        // `providers` below, and `WhatsappInboundController` above now needs
        // `WaBotService` too: every inbound message is the bot's to record.
        WaBotController,
        AdminBroadcastController,
        // «متابعة الطلبة». Registered by class like every entry here rather
        // than through `FollowUpModule`, and it resolves for the usual reason:
        // `FollowUpService` reaches for Prisma and `OutreachService`, and
        // `OutreachModule` is already imported below. It is the controller
        // whose TWO permissions are the thing worth asserting — `student:read`
        // to read the queue, `conversation:reply` to write in his name.
        AdminFollowUpController,
        // Listed directly, like `ConversationAttachmentService` below, rather
        // than imported via `PaymentsModule` — that module also imports
        // `NotificationsModule`, which brings `NotificationsController` in
        // with it, and this fixture deliberately does not register that
        // controller's routes (see `enumerateRoutes` — every registered route
        // needs a row below, and this file is not where those are covered).
        // `PaymentsService`'s own dependencies (Prisma, `AuditService`,
        // `NotificationsService`, `MediaService`) are all already available
        // from `AuditModule`/`MediaModule` and the direct provider below.
        PaymentsController,
        AdminPaymentsController,
        // «التحويلات الواردة» — the ledger behind the review queue above, and
        // the token-authenticated ingest that fills it. Registered here (and
        // not only in `PaymentsModule`) for the same reason as its neighbours;
        // the ingest route itself is a `KNOWN_GAPS` entry, not a matrix row.
        AdminTransfersController,
        TransfersIngestController,
        // «الاشتراكات والإيرادات» — same reasoning as `PaymentsController`
        // above: `FinanceService`'s own dependencies (Prisma, `AuditService`,
        // `NotificationsService`) are all already available from this
        // fixture's other entries.
        AdminFinanceController,
        // «لوحة التحكم على الموبايل» — the icon number. Its service is listed
        // below with `PushService`, which nothing else here injects.
        AdminMobileController,
        // الكتاب الورقي. `BookOrdersService`'s own dependencies (Prisma,
        // `AuditService`, `MediaService`) are all already available from
        // `AuditModule`/`MediaModule` above, same reasoning as
        // `PaymentsController`'s own comment.
        BookOrdersController,
        AdminBookOrdersController,
        // «شركة الشحن» — the courier's webhook. A `KNOWN_GAPS` entry, not a
        // matrix row: its actor is their server, holding the path token.
        TorodWebhookController,
        // «قسم الكتب» — the catalogue. Same by-class registration and the same
        // reason: its `BooksService` dependencies (Prisma, `AuditService`,
        // `SettingsService`) are already available from `AuditModule` and
        // `SettingsModule` above.
        BooksController,
        AdminBooksController,
        // المصروفات + «النظرة العامة». Registered by class like every entry
        // above rather than through `ExpensesModule`, and it resolves for the
        // same reason: `ExpensesService` and `FinanceOverviewService` reach for
        // Prisma and `AuditService`, both already available from `AuditModule`.
        ExpensesController,
        // «المحفظة» — by class, same reasoning as the payments controllers:
        // `WalletService` needs Prisma, `AuditService` and
        // `NotificationsService`, and the top-up screenshot route needs
        // `MediaService`; all four are already available here.
        WalletController,
        AdminWalletController,
        AdminWalletTopupsController,
        // «محاولات الطلاب» by course. The ONE quiz-module controller this file
        // registers, by class: the rest of `QuizModule` is covered by
        // `quiz.authz.spec.ts` (see `COVERED_BY_QUIZ_AUTHZ_SPEC`), and this one
        // needs nothing but Prisma, so it costs no extra wiring here.
        AdminAttemptsOverviewController,
        // «دعوة الصحاب» — the two controllers, not `ReferralsModule`: that
        // imports `MarketingModule` for the WhatsApp notice, which drags in
        // `CampaignRunner` and the global Redis (see «التسويق» below).
        ReferralsController,
        AdminReferralsController,
        // «كوبونات الخصم» — the admin screen. Its only dependencies (Prisma,
        // audit) are already here; the student's quote route is on
        // `PaymentsController`.
        AdminCouponsController,
      ],
      imports: [
        DiscoveryModule,
        AuditModule,
        TaxonomyModule,
        ProfileModule,
        SessionsModule,
        EnrollmentProviderModule,
        EntitlementModule,
        ProgressModule,
        ContentModule,
        CatalogModule,
        PlayerModule,
        DashboardModule,
        // بوابة ولي الأمر. الموديولات هنا بتتسجّل بالإيد مش من `AppModule`،
        // فصف في المصفوفة من غير موديوله بيرجّع 404 — «الراوت مش موجود» مش
        // «الحارس رفضه»، وهو بالظبط العكس اللي الصف بيتأكد منه.
        GuardianModule,
        // «نسيت كلمة السر» — Prisma, `AuditService` and the sidecar client.
        // CI sets no `WA_SERVICE_URL`, so every request here answers
        // `unavailable` and nothing reaches a WhatsApp socket.
        PasswordResetModule,
        // «رابط دخول» — same shape: no `WA_SERVICE_URL` in CI, so a send that
        // gets past the guard answers `unavailable` and mints nothing.
        LoginLinkModule,
        // «أكواد الفتح» — موديول كامل لنفس السبب اللي فوق: `UnlockAttemptsService`
        // محتاج ريديس، والموديول بيجيبه من غير ما الفيكستشر يعرف.
        UnlockCodesModule,
        // «السناتر» — same reason as the two above.
        CentersModule,
        CenterReservationsModule,
        SettingsModule,
        StudentsModule,
        AdminTaxonomyModule,
        MediaModule,
        FlagsModule,
        // صلاحيات الستاك. مالوش أي تبعية — لا Prisma ولا Redis — فبيدخل هنا
        // زي ما هو، والـ`onModuleInit` بتاعه بيتحقّق من المستند قبل أول طلب.
        TenantEntitlementsModule,
        RolesModule,
        NavigationModule,
        HomeBlocksModule,
        // «البانرات الترويجية» — Prisma and `AuditService` only, both already here.
        PromoBannersModule,
        SubscribersModule,
        // «مصادر التسجيل» — Prisma only, already here.
        AcquisitionModule,
        // «ربط Claude» — Prisma and `AuditService` only, both already here.
        AgentTokensModule,
        // «مين كلّمني على واتساب» — Prisma and its own identity lookup only.
        // Open here because the fixture runs as Ayman's stack.
        WaHistoryModule,
        // لوحة الشرف بالإيد. بيجرّ `NotificationsModule` معاه (الصف بيبعت
        // إشعار للطالب)، وهو موجود هنا أصلاً من `OutreachModule` تحت.
        AdminHonorBoardModule,
        NewsModule,
        // «ملفات PDF» — Ayman-only; the test process runs with no TENANT_KEY,
        // which IS Ayman's stack, so the routes answer rather than 404.
        PdfsModule,
        // «ستوديو التصميم» — Ayman-only like PdfsModule, so it answers here.
        DesignsModule,
        // «المونتاج» — `montage` is on for Ayman's stack (no TENANT_KEY here).
        MontageModule,
        // «اختبارات مجانية» — Prisma + `AuditService` only, both already here.
        // Open in this fixture because the run has no `TENANT_KEY` (Ayman's
        // stack), where `practice.enabled` defaults on.
        PracticeModule,
        AuditReadModule,
        CohortAnalyticsModule,
        // Self-contained: it imports only NotificationsModule and
        // SettingsModule, neither of which pulls in AuthModule.
        OutreachModule,
        // «ساحة التحدي» — موديول كامل زي `UnlockCodesModule`: الطابور والماتش
        // في Redis، والموديول بيجيبه. التايمرز مابتشتغلش تحت `NODE_ENV=test`.
        ArenaModule,
        // «دفتر غلطاتي» — بيقرا كويزات الطالب بس، مفيش Redis ولا تايمرز.
        MistakesModule,
        ShareCardsModule,
        // «استوديو البوستات» — Prisma, `AuditService` and `MediaModule`, all
        // already here. Its crons are inert without `ScheduleModule`, and the
        // Graph client is never called by a 401/403 row.
        SocialPostsModule,
        // «يوتيوب» — Prisma, `AuditService` and `NotificationsModule`, all
        // already here. The watcher's cron is inert without `ScheduleModule`,
        // and no 401/403 row reaches Google.
        YoutubeStudioModule,
        // «البث المباشر» — the channel from `YoutubeStudioModule`, the mirror
        // from `VideoMirrorModule` (it brings Redis). Its sweeper is a cron,
        // inert without `ScheduleModule`, and no 401/403 row reaches Google.
        LiveModule,
        // «سؤال اليوم» / «ملاحظاتي» / «خطة المذاكرة» / «أوسمتي» / «ملخص الشهر» —
        // all five entitlements open here (no TENANT_KEY = Ayman's stack).
        EngagementModule,
        // «السؤال المقالي اليومي» — enrollment, media and notifications are all
        // already here. Its image sweep is a cron, inert without
        // `ScheduleModule`.
        DailyEssayModule,
        AdminProfileModule,
      ],
      providers: [
        Reflector,
        { provide: APP_GUARD, useClass: AuthGuard },
        /*
         * الجارد التاني اللي البرودكشن بيسجّله (`app.module.ts`). هنا عشان
         * المصفوفة تبقى نسخة أمينة من ستاك الجوارد الحقيقي — ومقصود إنه
         * **مايغيّرش ولا صف** تحت: التستات بتجري من غير `TENANT_KEY`، يعني
         * `IS_AYMAN` صح، يعني كل الفيتشرز مفتوحة و`FeatureGuard` بيعدّي.
         * أول ما صف يتغيّر هنا، معناه إن جيت فيتشر أثّر على ستاك أيمن.
         */
        { provide: APP_GUARD, useClass: FeatureGuard },
        { provide: BETTER_AUTH, useValue: fakeAuth },
        /*
         * التسويق. The controller's three services, listed here rather than
         * reached through `MarketingModule`, for one reason the other entries
         * in this fixture do not have: that module also provides
         * `CampaignRunner`, which injects the GLOBAL Redis connection. Pulling
         * it in would make this authorization table open a Redis socket it
         * never uses, and `MEDIA_URL_RESOLVER` — the only other thing
         * `CampaignService` needs — is already exported by `PlayerModule`
         * above.
         *
         * `WhatsappDeviceService` resolves to "disabled" here: CI sets no
         * `WA_SERVICE_URL`, so `GET /device` answers 200 with `state:
         * 'disabled'` and nothing in this file reaches a WhatsApp socket.
         */
        CampaignService,
        AudienceService,
        // «ناقصهم شهور» / «كود خصم لكل يوم» — injected by both services above.
        CourseOfferService,
        WhatsappDeviceService,
        WaContactsService,
        CheckoutIntentsService,
        AutoOutreachCandidates,
        AutoOutreachOverviewService,
        /*
         * «الرد الآلي». `WaBotReplier` (the five-second loop) is deliberately
         * NOT here: no route injects it, and a cron in an authorization table
         * would only ever answer chats nobody wrote. Everything else is what
         * the two controllers transitively need; `AssistantAiService` is
         * listed further down for المساعد and is shared.
         */
        WaBotService,
        WaBotBrainService,
        WaBotFactsService,
        WaBotIdentityService,
        WaBotSettingsService,
        AssistantService,
        // The file layer behind the two attachment routes. Listed beside
        // `AssistantService` rather than reached through `AssistantModule`,
        // like everything else in this fixture — and it resolves because
        // `MediaModule` is already imported above and exports `MediaService`,
        // `DocumentService` and `MEDIA_STORAGE`.
        ConversationAttachmentService,
        /*
         * The open chat. Resolves here because `CatalogModule` is already
         * imported above and exports `CatalogService` — the only thing this
         * provider reaches for besides the model, and on this fixture there is
         * no model: `ANTHROPIC_API_KEY` is unset in CI, so every case below
         * exercises the written-script path. That is the correct thing to
         * assert anyway. This table is about WHO may call the route, and the
         * answer must not depend on whether a key is configured.
         */
        AssistantAiService,
        /*
         * The own-data reader behind the open chat. Resolves here because
         * `DashboardModule` is already imported above — and the reason it is a
         * PROVIDER in this fixture rather than an implementation detail is
         * that it owns the exam lock, which is an authorization decision:
         * while a paper is open, the route answers a fixed line and never
         * calls a model.
         */
        AssistantStudentService,
        /*
         * The live prices, injected by `AssistantAiService`. Listed here for
         * the same reason as everything else in this block: a provider a
         * registered controller transitively needs and that this fixture does
         * not supply makes the module fail to COMPILE, which shows up as all
         * 455 rows below failing at once rather than as a missing route.
         *
         * Its own `BooksService` dependency is already here (see «قسم الكتب»
         * above), and `PrismaService` is overridden for the whole fixture, so
         * nothing about a price is read in this file — the table is about who
         * may call a route, and that answer does not depend on a number.
         */
        AssistantFactsService,
        AssistantQuestionService,
        NotificationsService,
        // The fixture builds from an explicit provider list, not from
        // `AppModule` — a service a controller injects but that is not listed
        // here makes every route on that controller 404 instead of 401, and
        // the failure reads as "the route does not exist" rather than "the
        // fixture is incomplete".
        NotificationsRealtimeService,
        OptionalSessionService,
        DiagnosticsService,
        PaymentsService,
        TransfersService,
        FinanceService,
        // «الفلوس يوم بيوم» — `AdminFinanceController`'s second dependency.
        FinanceDailyService,
        AdminMobileService,
        PushService,
        BookOrdersService,
        BookOrderCourierService,
        TorodClient,
        BooksService,
        // `AdminBroadcastController`'s dependency. Listed for the reason the
        // block above gives: a provider a registered controller needs and
        // that this fixture does not supply makes the module fail to compile.
        BroadcastService,
        // `AdminFollowUpController`'s dependency — same rule as
        // `BroadcastService` directly above.
        FollowUpService,
        ExpensesService,
        FinanceOverviewService,
        WalletService,
        // `AdminAttemptsOverviewController`'s only dependency.
        AttemptsOverviewService,
        // Both referral controllers' only dependency (Prisma, audit and
        // notifications are all already here). The sweeper and the WhatsApp
        // notice are crons with no route, so they stay out.
        ReferralsService,
        CouponsService,
      ],
    })
    class FixtureModule {}

    const moduleRef = await Test.createTestingModule({ imports: [FixtureModule] })
      .overrideProvider(PrismaService)
      .useValue(prisma)
      .compile();
    const nestApp = moduleRef.createNestApplication();
    nestApp.setGlobalPrefix('api');
    await nestApp.init();
    return nestApp;
  }

  beforeAll(async () => {
    // The REAL PrismaService (not a bare PrismaClient cast, unlike some
    // sibling specs): HealthController's route calls this service's own
    // `isHealthy()` method, which only the real class has. It self-
    // configures from DATABASE_URL, so no adapter wiring is needed here.
    prisma = new PrismaService();
    await prisma.$connect();
    owner = new PrismaClient({
      adapter: new PrismaPg({ connectionString: process.env.DIRECT_DATABASE_URL }),
    });
    await owner.$connect();

    adminId = randomUUID();
    studentId = randomUUID();
    otherStudentId = randomUUID();
    await prisma.user.createMany({
      data: [
        { id: adminId, name: 'Matrix Admin', email: `${adminId}@example.test`, role: 'admin' },
        { id: studentId, name: 'Matrix Student', email: `${studentId}@example.test`, role: 'student' },
        { id: otherStudentId, name: 'Matrix Other', email: `${otherStudentId}@example.test`, role: 'student' },
      ],
    });

    const system = await prisma.educationSystem.findFirstOrThrow({ where: { slug: 'bacalorya' } });
    const subject = await prisma.subject.findFirstOrThrow();
    const governorate = await prisma.governorate.findFirstOrThrow();
    governorateCode = governorate.code;

    const course = await prisma.course.create({
      data: {
        slug: `authz-matrix-${randomUUID()}`,
        title: 'كورس مصفوفة الصلاحيات',
        status: 'published',
        publishedAt: new Date(),
        systemId: system.id,
        year: 2,
        subjectId: subject.id,
        instructorId: adminId,
      },
    });
    courseId = course.id;
    courseSlug = course.slug;
    const section = await prisma.courseSection.create({
      data: { courseId, title: 'وحدة', position: 0, isPublished: true },
    });
    sectionId = section.id;
    const lesson = await prisma.lesson.create({
      data: { courseId, sectionId, title: 'درس', kind: 'text', position: 0, isPublished: true },
    });
    lessonId = lesson.id;
    await prisma.lessonText.create({ data: { lessonId, bodyHtml: '<p>محتوى</p>' } });
    const resource = await prisma.lessonResource.create({
      data: {
        lessonId,
        kind: 'document',
        title: 'ملف المصفوفة',
        storageKey: `matrix/${randomUUID()}.pdf`,
        filename: 'matrix.pdf',
        mime: 'application/pdf',
        sizeBytes: 1024,
      },
    });
    resourceId = resource.id;

    await prisma.enrollment.create({ data: { userId: studentId, courseId } });
    // `otherStudentId` is deliberately NOT enrolled anywhere -- the whole
    // point of this fixture pair is proving 404, not 403, on every
    // ownership-scoped route below.

    // `StudentsService.detail` looks up `student_profiles` by userId, so the
    // admin-detail row below needs one to exist -- a bare `User` row (which
    // is all `registerActors`-style fixtures normally need) is not enough.
    await prisma.studentProfile.create({
      data: {
        userId: studentId,
        fullName: 'Matrix Student',
        gender: 'male',
        phone: `010${Date.now().toString().slice(-8)}`,
        governorateCode,
      },
    });

    // A second, throwaway course for admin-mutation rows that must not
    // corrupt the fixture course above (e.g. status changes, deletes).
    const scratchCourse = await prisma.course.create({
      data: {
        slug: `authz-matrix-scratch-${randomUUID()}`,
        title: 'كورس مؤقت',
        status: 'draft',
        systemId: system.id,
        year: 2,
        subjectId: subject.id,
        instructorId: adminId,
      },
    });
    scratchCourseId = scratchCourse.id;
    const scratchSection = await prisma.courseSection.create({
      data: { courseId: scratchCourseId, title: 'وحدة مؤقتة', position: 0, isPublished: false },
    });
    scratchSectionId = scratchSection.id;
    const scratchLesson = await prisma.lesson.create({
      data: {
        courseId: scratchCourseId,
        sectionId: scratchSectionId,
        title: 'درس مؤقت',
        kind: 'text',
        position: 0,
        isPublished: false,
      },
    });
    scratchLessonId = scratchLesson.id;

    const studentDevice = await prisma.sessionDevice.create({
      data: {
        userId: studentId,
        sessionId: `matrix-${randomUUID()}`,
        deviceName: 'matrix-fixture',
        deviceType: 'desktop',
        lastSeenAt: new Date(),
      },
    });
    studentDeviceId = studentDevice.id;
    const otherDevice = await prisma.sessionDevice.create({
      data: {
        userId: otherStudentId,
        sessionId: `matrix-${randomUUID()}`,
        deviceName: 'matrix-fixture',
        deviceType: 'desktop',
        lastSeenAt: new Date(),
      },
    });
    otherDeviceId = otherDevice.id;

    const homeBlock = await prisma.homeBlock.create({
      data: {
        key: `matrix-${randomUUID()}`,
        type: 'courseGrid',
        // `HomeBlocksService.toDto` re-parses `props` through the real
        // discriminated-union schema on every read -- an empty object fails
        // that parse (500), so this must be a genuinely valid `courseGrid`
        // shape, not a placeholder.
        props: { type: 'courseGrid', titleAr: 'مصفوفة', courseIds: [], limit: 6 },
        position: 999,
        isPublished: false,
      },
    });
    homeBlockId = homeBlock.id;
    // A DRAFT on purpose: the public detail route must 404 for it exactly as
    // it does for a slug that never existed.
    const newsPost = await prisma.newsPost.create({
      data: {
        slug: `matrix-${randomUUID()}`,
        title: 'مصفوفة',
        excerpt: 'مقالة موجودة عشان مصفوفة التفويض تلاقي id حقيقي تجرّب عليه.',
        body: 'نص المقالة.',
        authorId: adminId,
      },
    });
    newsPostId = newsPost.id;
    // A DRAFT practice set WITH a question, for the same reason as the draft
    // article: the public detail must 404 for it, not merely for a lesson that
    // never had a set. A real code (the controller 404s a malformed one before
    // the service is ever asked), random so it cannot meet a real lesson.
    practiceLessonCode = `${90 + Math.floor(Math.random() * 10)}-${Math.floor(Math.random() * 100)}`;
    const practiceSet = await prisma.practiceSet.create({
      data: {
        year: 2,
        track: 'languages',
        lessonCode: practiceLessonCode,
        title: 'مصفوفة',
        questions: { create: { type: 'tf', stem: 'سؤال المصفوفة', answer: 0, position: 0 } },
      },
      include: { questions: { select: { id: true } } },
    });
    practiceSetId = practiceSet.id;
    practiceQuestionId = practiceSet.questions[0]!.id;
    const navItem = await prisma.navigationItem.create({
      data: { labelAr: 'مصفوفة', href: '/matrix', position: 999 },
    });
    navItemId = navItem.id;
    // تكريم على لوحة الشرف، عشان صفوف PATCH/DELETE تحت تلاقي id حقيقي —
    // ٤٠٤ على id متخيّل كان هيعدّي جنب ٤٠٣ من غير ما يثبت حاجة.
    const honorPin = await prisma.honorBoardPin.create({
      data: {
        userId: studentId,
        honoredAt: new Date('2026-09-17T12:00:00+02:00'),
        rank: 1,
        reason: 'مصفوفة',
      },
    });
    honorPinId = honorPin.id;

    anonApp = await buildApp(async () => null);
    studentApp = await buildApp(async () => sessionFor(studentId, 'student'));
    otherApp = await buildApp(async () => sessionFor(otherStudentId, 'student'));
    adminApp = await buildApp(async () => sessionFor(adminId, 'admin'));

    routes = enumerateRoutes(adminApp);
  });

  afterAll(async () => {
    await anonApp?.close();
    await studentApp?.close();
    await otherApp?.close();
    await adminApp?.close();

    await owner.homeBlock.delete({ where: { id: homeBlockId } }).catch(() => undefined);
    await owner.newsPost.delete({ where: { id: newsPostId } }).catch(() => undefined);
    await owner.practiceSet.delete({ where: { id: practiceSetId } }).catch(() => undefined);
    await owner.navigationItem.delete({ where: { id: navItemId } }).catch(() => undefined);
    await owner.honorBoardPin.delete({ where: { id: honorPinId } }).catch(() => undefined);
    await owner.sessionDevice.deleteMany({ where: { id: { in: [studentDeviceId, otherDeviceId] } } });
    await owner.enrollment.deleteMany({ where: { courseId: { in: [courseId, scratchCourseId] } } });
    await owner.lesson.deleteMany({ where: { courseId: { in: [courseId, scratchCourseId] } } });
    await owner.courseSection.deleteMany({ where: { courseId: { in: [courseId, scratchCourseId] } } });
    await owner.course.deleteMany({ where: { id: { in: [courseId, scratchCourseId] } } });
    await owner.user.deleteMany({ where: { id: { in: [adminId, studentId, otherStudentId] } } });
    await owner.$disconnect();
    await prisma.$disconnect();
  });

  type Actor = 'anonymous' | 'student' | 'other' | 'admin';
  const apps = { anonymous: () => anonApp, student: () => studentApp, other: () => otherApp, admin: () => adminApp };

  /** A campaign body with a daily code, on a course that does not exist. */
  const dailyCouponCampaign = () => ({
    name: 'عرض',
    body: 'أهلاً {{الاسم}} {{الكود}}',
    audience: { ...EMPTY_AUDIENCE, extraPhones: ['01012345678'] },
    pacing: {
      minDelaySeconds: 30,
      maxDelaySeconds: 90,
      batchSize: 30,
      batchPauseMinutes: 10,
      dailyCap: 200,
      windowStartHour: 10,
      windowEndHour: 22,
    },
    dailyCoupon: {
      prefix: 'WELCOME',
      validDays: 3,
      courseIds: [MISSING_UUID],
      planAmounts: { monthly: 5_100, quarterly: null, term: 15_000, yearly: null },
    },
  });

  interface Row {
    label: string;
    method: 'get' | 'post' | 'put' | 'patch' | 'delete';
    path: () => string;
    actor: Actor;
    status: number;
    body?: () => unknown;
  }

  /**
   * A UUID deliberately absent from the database — reused across every
   * `:id` row that only needs to prove WHO gets past the guard, never what
   * the record looks like. Marketing's rows use it so seeding a real
   * campaign here cannot accidentally START one by fixture; the assistant
   * question rows below use it for the identical reason. A 404 for the admin
   * actor proves the guard let them through just as well as a 200 would.
   */
  const MISSING_UUID = '00000000-0000-7000-8000-000000000000';

  const MATRIX: Row[] = [
    // ── Public (health / taxonomy / catalog) — no session needed at all ──
    { label: 'health', method: 'get', path: () => '/api/health', actor: 'anonymous', status: 200 },
    { label: 'taxonomy', method: 'get', path: () => '/api/taxonomy', actor: 'anonymous', status: 200 },
    { label: 'catalog list', method: 'get', path: () => '/api/catalog/courses', actor: 'anonymous', status: 200 },
    // Anonymous and 200: the board is on the landing page. It answers with an
    // empty list until an instructor puts someone on it.
    { label: 'honor board', method: 'get', path: () => '/api/catalog/honor-board', actor: 'anonymous', status: 200 },
    { label: 'catalog course', method: 'get', path: () => `/api/catalog/courses/${courseId}`, actor: 'anonymous', status: 404 },

    // ── Session echo — authenticated only, no permission string ──
    { label: 'session: anonymous', method: 'get', path: () => '/api/session', actor: 'anonymous', status: 401 },
    { label: 'session: student', method: 'get', path: () => '/api/session', actor: 'student', status: 200 },

    // ── Profile — self-scoped, no id in the URL at all ──
    { label: 'profile me: anonymous', method: 'get', path: () => '/api/profile/me', actor: 'anonymous', status: 401 },
    { label: 'profile me: student', method: 'get', path: () => '/api/profile/me', actor: 'student', status: 200 },
    { label: 'profile onboarding: anonymous', method: 'patch', path: () => '/api/profile/onboarding', actor: 'anonymous', status: 401 },
    // The avatar upload's ONE authorization question. `profile:write` guards
    // it — the permission every student already holds — so unlike
    // `POST /api/media` there is no role to deny and no 403 row to write; the
    // signed-in/anonymous boundary is the whole of it. The 2xx is a documented
    // gap below.
    { label: 'profile avatar: anonymous', method: 'post', path: () => '/api/profile/avatar', actor: 'anonymous', status: 401 },
    // The section editor. Same self-scoped shape as onboarding above — the
    // userId comes from the session and never from the body, so there is no id
    // to tamper with and the anonymous/authenticated boundary is the whole
    // authorization question.
    //
    // `{ year: 1 }` is the smallest legal payload: every field on
    // `StudentSectionSchema` is optional, and year 1 is the one year that
    // needs neither a track nor an elective to be internally consistent.
    { label: 'profile section: anonymous', method: 'patch', path: () => '/api/profile/section', actor: 'anonymous', status: 401, body: () => ({ year: 1 }) },
    { label: 'profile section: student', method: 'patch', path: () => '/api/profile/section', actor: 'student', status: 200, body: () => ({ year: 1 }) },
    // Mass assignment, denied by the DTO rather than by the service: the
    // schema is `.strict()`, so a payload reaching for a column this route has
    // no business writing is a 400 before any handler runs. This is the row
    // that would catch someone "helpfully" relaxing that.
    { label: 'profile section: rejects a field outside the section', method: 'patch', path: () => '/api/profile/section', actor: 'student', status: 400, body: () => ({ year: 1, fullName: 'مش من حقه' }) },
    // «تغيير كلمة السر» on the student's own page. The student row is a 400,
    // not a 200: the fixture's password is not this test's to know, and a
    // wrong CURRENT password is refused by the handler — which is only reached
    // once the guard has let a signed-in student through.
    { label: 'profile change password: anonymous', method: 'post', path: () => '/api/profile/change-password', actor: 'anonymous', status: 401, body: () => ({ currentPassword: 'old', newPassword: 'new-password-1' }) },
    { label: 'profile change password: student, wrong current', method: 'post', path: () => '/api/profile/change-password', actor: 'student', status: 400, body: () => ({ currentPassword: 'not-the-password', newPassword: 'new-password-1' }) },

    // ── Sessions/devices — GONE for students, on purpose ──
    // A student freeing their own device slot was the device-limit loophole
    // (`modules/sessions/device-hold.ts`); only an operator frees one now,
    // from `/api/admin/students/:userId/sessions`. These rows fail the day
    // someone brings the self-service routes back.
    { label: 'sessions list: removed for students', method: 'get', path: () => '/api/sessions', actor: 'student', status: 404 },
    { label: 'revoke device: removed for the owner', method: 'delete', path: () => `/api/sessions/${studentDeviceId}`, actor: 'student', status: 404 },

    // ── Enrollment ──
    { label: 'enrollments list: anonymous', method: 'get', path: () => '/api/enrollments', actor: 'anonymous', status: 401 },
    { label: 'enrollments list: student', method: 'get', path: () => '/api/enrollments', actor: 'student', status: 200 },
    { label: 'enroll: anonymous', method: 'post', path: () => `/api/courses/${scratchCourseId}/enroll`, actor: 'anonymous', status: 401 },
    { label: 'enroll: draft course is 404', method: 'post', path: () => `/api/courses/${scratchCourseId}/enroll`, actor: 'other', status: 404 },

    // ── Progress — ownership is ENROLLMENT, not a permission string; both
    // students hold `progress:write`, so only enrollment distinguishes them.
    // (`heartbeat` is deliberately not exercised here: it 400s for anything
    // but a video-kind lesson, a business rule this fixture's text lesson
    // would trip regardless of actor -- open/dwell/complete already cover
    // the ownership dimension this matrix cares about.)
    { label: 'progress open: anonymous', method: 'post', path: () => `/api/lessons/${lessonId}/open`, actor: 'anonymous', status: 401, body: () => ({}) },
    { label: 'progress open: enrolled student', method: 'post', path: () => `/api/lessons/${lessonId}/open`, actor: 'student', status: 201, body: () => ({}) },
    { label: 'progress open: non-enrolled is 404', method: 'post', path: () => `/api/lessons/${lessonId}/open`, actor: 'other', status: 404, body: () => ({}) },
    { label: 'progress open: admin has no enrollment bypass', method: 'post', path: () => `/api/lessons/${lessonId}/open`, actor: 'admin', status: 404, body: () => ({}) },
    { label: 'progress dwell: non-enrolled is 404', method: 'post', path: () => `/api/lessons/${lessonId}/dwell`, actor: 'other', status: 404, body: () => ({}) },
    { label: 'progress complete: non-enrolled is 404', method: 'post', path: () => `/api/lessons/${lessonId}/complete`, actor: 'other', status: 404, body: () => ({}) },
    // «نرجّع الدرس؟» — the same enrolment ownership as the POST it undoes. No
    // enrolled-student row: this fixture's lesson is text-kind, which the undo
    // refuses for every actor (a business rule, like `heartbeat` above).
    { label: 'progress undo complete: anonymous', method: 'delete', path: () => `/api/lessons/${lessonId}/complete`, actor: 'anonymous', status: 401 },
    { label: 'progress undo complete: non-enrolled is 404', method: 'delete', path: () => `/api/lessons/${lessonId}/complete`, actor: 'other', status: 404 },

    // ── Player — course:read is held by students too (Plan 2), so the
    // ownership dimension is enrollment, exactly like progress. `outline`
    // takes the course SLUG, not its id.
    { label: 'player outline: anonymous', method: 'get', path: () => `/api/courses/${courseSlug}/outline`, actor: 'anonymous', status: 401 },
    { label: 'player outline: enrolled student', method: 'get', path: () => `/api/courses/${courseSlug}/outline`, actor: 'student', status: 200 },
    { label: 'player outline: non-enrolled is 404', method: 'get', path: () => `/api/courses/${courseSlug}/outline`, actor: 'other', status: 404 },
    { label: 'player outline: admin has no enrollment bypass', method: 'get', path: () => `/api/courses/${courseSlug}/outline`, actor: 'admin', status: 404 },
    { label: 'player lesson: enrolled student', method: 'get', path: () => `/api/lessons/${lessonId}/player`, actor: 'student', status: 200 },
    { label: 'player lesson: non-enrolled is 404', method: 'get', path: () => `/api/lessons/${lessonId}/player`, actor: 'other', status: 404 },
    { label: 'resource view: anonymous', method: 'get', path: () => `/api/lessons/${lessonId}/resources/${resourceId}/view`, actor: 'anonymous', status: 401 },
    { label: 'resource view: non-enrolled is 404', method: 'get', path: () => `/api/lessons/${lessonId}/resources/${resourceId}/view`, actor: 'other', status: 404 },
    { label: 'resource download: anonymous', method: 'get', path: () => `/api/lessons/${lessonId}/resources/${resourceId}/download`, actor: 'anonymous', status: 401 },
    { label: 'resource download: non-enrolled is 404', method: 'get', path: () => `/api/lessons/${lessonId}/resources/${resourceId}/download`, actor: 'other', status: 404 },

    /*
     * ── الواجب, the student's half ──
     *
     * `homework:submit` is self-scoped: every method reads `user.id` from the
     * session, and the LESSON goes through `LessonAccessService.require`, so
     * the ownership dimension is enrolment exactly as it is for the player
     * above. A non-enrolled caller is a 404 and never a 403 — a 403 would
     * confirm the lesson exists — and that holds for the ADMIN too, who holds
     * every permission and no enrolment.
     *
     * The fixture's lesson has no `lesson_homework` row, so an ENROLLED
     * student is a 404 too: «مفيش واجب هنا» is the honest answer, and the fact
     * that it is reached at all proves the permission gate ran and the request
     * got into real business logic. What each row is really pinning is the
     * distinction between 401 / 403 / 404, which is the whole subject of this
     * table.
     */
    { label: 'homework mine: anonymous', method: 'get', path: () => `/api/homework/lessons/${lessonId}`, actor: 'anonymous', status: 401 },
    { label: 'homework mine: enrolled student, no homework set', method: 'get', path: () => `/api/homework/lessons/${lessonId}`, actor: 'student', status: 200 },
    { label: 'homework mine: non-enrolled is 404', method: 'get', path: () => `/api/homework/lessons/${lessonId}`, actor: 'other', status: 404 },
    // `admin: '*'` holds `homework:submit` like every other permission, so the
    // gate passes — and the ENROLMENT still does not. Same «no bypass» row the
    // player and progress blocks above each carry, and the reason this endpoint
    // runs `access.require` at all: without it, the exercise text of any
    // published lecture would be readable by any signed-in account.
    { label: 'homework mine: admin has no enrollment bypass', method: 'get', path: () => `/api/homework/lessons/${lessonId}`, actor: 'admin', status: 404 },
    { label: 'homework image upload: anonymous', method: 'post', path: () => `/api/homework/lessons/${lessonId}/images`, actor: 'anonymous', status: 401 },
    { label: 'homework image upload: non-enrolled is 404', method: 'post', path: () => `/api/homework/lessons/${lessonId}/images`, actor: 'other', status: 404 },
    /*
     * Past the permission gate and into `requireOpenHomework`, which 404s
     * because this fixture lecture carries no PUBLISHED exercise.
     *
     * The same 404 the non-enrolled row above gets, and that is the point
     * rather than a weakness: the order is permission → enrolment → published
     * homework → payload, so a caller learns nothing about the shape of their
     * request until they are entitled to the lecture. The 400 for a missing
     * file lives behind all three (see `HomeworkService.uploadImage`), and the
     * enrolment distinction itself is pinned by the `homework mine` rows above,
     * which answer 200 and 404 for the same URL.
     */
    { label: 'homework image upload: enrolled student, no homework set', method: 'post', path: () => `/api/homework/lessons/${lessonId}/images`, actor: 'student', status: 404 },
    {
      label: 'homework submit: anonymous',
      method: 'post',
      path: () => `/api/homework/lessons/${lessonId}/submissions`,
      actor: 'anonymous',
      body: () => ({ images: [{ storageKey: 'hw/ab/00000000-0000-7000-8000-000000000000.webp', sizeBytes: 10 }] }),
      status: 401,
    },
    {
      label: 'homework submit: non-enrolled is 404',
      method: 'post',
      path: () => `/api/homework/lessons/${lessonId}/submissions`,
      actor: 'other',
      body: () => ({ images: [{ storageKey: 'hw/ab/00000000-0000-7000-8000-000000000000.webp', sizeBytes: 10 }] }),
      status: 404,
    },
    {
      // Enrolled, past the gate, and 404 because this lesson carries no
      // PUBLISHED homework — see the block comment above.
      label: 'homework submit: enrolled student, no homework set',
      method: 'post',
      path: () => `/api/homework/lessons/${lessonId}/submissions`,
      actor: 'student',
      body: () => ({ images: [{ storageKey: 'hw/ab/00000000-0000-7000-8000-000000000000.webp', sizeBytes: 10 }] }),
      status: 404,
    },
    // «اكتب الحل» — the same gates in the same order as `submissions`. The
    // device model is a Galaxy Tab here so the 404s below are the enrolment
    // and the missing homework, not the device check.
    {
      label: 'homework typed answer: anonymous',
      method: 'post',
      path: () => `/api/homework/lessons/${lessonId}/text`,
      actor: 'anonymous',
      body: () => ({ text: 'الحل', deviceModel: 'SM-X205' }),
      status: 401,
    },
    {
      label: 'homework typed answer: non-enrolled is 404',
      method: 'post',
      path: () => `/api/homework/lessons/${lessonId}/text`,
      actor: 'other',
      body: () => ({ text: 'الحل', deviceModel: 'SM-X205' }),
      status: 404,
    },
    {
      label: 'homework typed answer: enrolled student, no homework set',
      method: 'post',
      path: () => `/api/homework/lessons/${lessonId}/text`,
      actor: 'student',
      body: () => ({ text: 'الحل', deviceModel: 'SM-X205' }),
      status: 404,
    },
    { label: 'homework image: anonymous', method: 'get', path: () => `/api/homework/images/${randomUUID()}`, actor: 'anonymous', status: 401 },
    // A page belonging to nobody, asked for by a student who owns nothing: the
    // owner is compiled INTO the query, so this is the same 404 another
    // student's page would give — which is the point. A 403 would confirm the
    // id exists.
    { label: 'homework image: student, unknown page', method: 'get', path: () => `/api/homework/images/${randomUUID()}`, actor: 'student', status: 404 },
    { label: 'homework image: other student, unknown page', method: 'get', path: () => `/api/homework/images/${randomUUID()}`, actor: 'other', status: 404 },

    // ── Dashboard — self-scoped, no id in the URL ──
    { label: 'dashboard: anonymous', method: 'get', path: () => '/api/me/dashboard', actor: 'anonymous', status: 401 },
    { label: 'path: anonymous', method: 'get', path: () => '/api/me/path', actor: 'anonymous', status: 401 },
    { label: 'dashboard: student', method: 'get', path: () => '/api/me/dashboard', actor: 'student', status: 200 },
    { label: 'path: student', method: 'get', path: () => '/api/me/path', actor: 'student', status: 200 },
    { label: 'backlog: anonymous', method: 'get', path: () => '/api/me/backlog', actor: 'anonymous', status: 401 },
    { label: 'backlog: student', method: 'get', path: () => '/api/me/backlog', actor: 'student', status: 200 },
    { label: 'retired courses: anonymous', method: 'get', path: () => '/api/me/retired-courses', actor: 'anonymous', status: 401 },
    { label: 'retired courses: student', method: 'get', path: () => '/api/me/retired-courses', actor: 'student', status: 200 },
    // Same self-scoped shape, but guarded by `quiz:read` rather than the
    // dashboard's own permission — so it earns its own rows instead of riding
    // on theirs. There is no id to tamper with; the session IS the identity.
    { label: 'quiz history: anonymous', method: 'get', path: () => '/api/me/quizzes', actor: 'anonymous', status: 401 },
    { label: 'quiz history: student', method: 'get', path: () => '/api/me/quizzes', actor: 'student', status: 200 },
    // Mastery rides the same `quiz:read` permission and the same self-scoped
    // shape as the history above — it is the same attempts, grouped by the
    // topic their questions belong to. It gets its own rows regardless: the
    // assertion that this matrix accounts for every registered route only
    // holds if a new route is named, however closely it resembles a neighbour.
    { label: 'mastery: anonymous', method: 'get', path: () => '/api/me/mastery', actor: 'anonymous', status: 401 },
    { label: 'mastery: student', method: 'get', path: () => '/api/me/mastery', actor: 'student', status: 200 },
    // امتحانات الشهر, guarded by `quiz:read` like its two neighbours above. Its
    // own rows for the reason stated there: the assertion that this matrix
    // accounts for every registered route only holds if a new route is named,
    // however closely it resembles one already listed.
    { label: 'monthly exams: anonymous', method: 'get', path: () => '/api/me/exams', actor: 'anonymous', status: 401 },
    { label: 'monthly exams: student', method: 'get', path: () => '/api/me/exams', actor: 'student', status: 200 },
    // «تحدّي الأسئلة» — `quiz:read` + فيتشر `quizGame` (مفتوحة هنا لأن التستات
    // بتجري كستاك أيمن). سؤال مش في بنك الطالب بيرجّع 404 مش الإجابة.
    // «ساحة التحدي» — `quiz:read` + فلاج `arena.enabled` (مفتوح هنا لأن
    // التستات بتجري كستاك أيمن). الستريم زائر بس: طالب بيفتح ستريم مابيخلصش.
    // كورس مش من كورساته = ٤٠٣، وماتش مش بتاعه = ٤٠٤ (مش «مش من حقك»).
    { label: 'arena lobby: anonymous', method: 'get', path: () => '/api/me/arena', actor: 'anonymous', status: 401 },
    { label: 'arena lobby: student', method: 'get', path: () => '/api/me/arena', actor: 'student', status: 200 },
    { label: 'arena stream: anonymous', method: 'get', path: () => '/api/me/arena/stream', actor: 'anonymous', status: 401 },
    { label: 'arena queue: anonymous', method: 'post', path: () => '/api/me/arena/queue', actor: 'anonymous', status: 401, body: () => ({ courseId: randomUUID() }) },
    { label: 'arena queue: student, a course that is not theirs', method: 'post', path: () => '/api/me/arena/queue', actor: 'student', status: 403, body: () => ({ courseId: randomUUID() }) },
    // «تحدّي من اختيارك» وقبوله — طالب من غير سنة/اشتراك مايقدرش يفتح تحدّي
    // (٤٠٣)، وتحدّي مش موجود (أو مش من طابوره) = ٤٠٤.
    { label: 'arena challenge create: anonymous', method: 'post', path: () => '/api/me/arena/challenges', actor: 'anonymous', status: 401, body: () => ({ courseId: randomUUID(), topicIds: [randomUUID()] }) },
    { label: 'arena challenge create: student, a course that is not theirs', method: 'post', path: () => '/api/me/arena/challenges', actor: 'student', status: 403, body: () => ({ courseId: randomUUID(), topicIds: [randomUUID()] }) },
    { label: 'arena challenge accept: anonymous', method: 'post', path: () => `/api/me/arena/challenges/${randomUUID()}/accept`, actor: 'anonymous', status: 401 },
    { label: 'arena challenge accept: student, no such challenge', method: 'post', path: () => `/api/me/arena/challenges/${randomUUID()}/accept`, actor: 'student', status: 404 },
    { label: 'arena leave queue: anonymous', method: 'delete', path: () => '/api/me/arena/queue', actor: 'anonymous', status: 401 },
    { label: 'arena leave queue: student', method: 'delete', path: () => '/api/me/arena/queue', actor: 'student', status: 200 },
    { label: 'arena answer: anonymous', method: 'post', path: () => `/api/me/arena/matches/${randomUUID()}/answer`, actor: 'anonymous', status: 401, body: () => ({ index: 0, optionId: randomUUID() }) },
    { label: 'arena answer: student, not their match', method: 'post', path: () => `/api/me/arena/matches/${randomUUID()}/answer`, actor: 'student', status: 404, body: () => ({ index: 0, optionId: randomUUID() }) },
    { label: 'arena surrender: anonymous', method: 'post', path: () => `/api/me/arena/matches/${randomUUID()}/leave`, actor: 'anonymous', status: 401 },
    { label: 'arena surrender: student, not their match', method: 'post', path: () => `/api/me/arena/matches/${randomUUID()}/leave`, actor: 'student', status: 404 },
    { label: 'arena beat: anonymous', method: 'post', path: () => '/api/me/arena/beat', actor: 'anonymous', status: 401 },
    { label: 'arena beat: student', method: 'post', path: () => '/api/me/arena/beat', actor: 'student', status: 200 },
    { label: 'admin arena: anonymous', method: 'get', path: () => '/api/admin/arena', actor: 'anonymous', status: 401 },
    { label: 'admin arena: student', method: 'get', path: () => '/api/admin/arena', actor: 'student', status: 403 },
    { label: 'admin arena: admin', method: 'get', path: () => '/api/admin/arena', actor: 'admin', status: 200 },
    // «دفتر غلطاتي» — `quiz:read` + فلاج `mistakes.enabled` (مفتوح هنا لنفس
    // سبب الساحة فوق). سؤال مش من غلطات الطالب ده = ٤٠٤، مش «مش من حقك».
    { label: 'mistakes notebook: anonymous', method: 'get', path: () => '/api/me/mistakes', actor: 'anonymous', status: 401 },
    { label: 'mistakes notebook: student', method: 'get', path: () => '/api/me/mistakes', actor: 'student', status: 200 },
    { label: 'mistakes answer: anonymous', method: 'post', path: () => `/api/me/mistakes/${randomUUID()}/answer`, actor: 'anonymous', status: 401, body: () => ({ optionIds: [randomUUID()] }) },
    { label: 'mistakes answer: student, a question not in their mistakes', method: 'post', path: () => `/api/me/mistakes/${randomUUID()}/answer`, actor: 'student', status: 404, body: () => ({ optionIds: [randomUUID()] }) },
    // «كارت النتيجة» و«شهاداتي» — `quiz:read` + فيتشر `shareCards` (مفتوحة
    // هنا لأن التستات بتجري كستاك أيمن). محاولة مش بتاعته = ٤٠٤.
    { label: 'share cards certificates: anonymous', method: 'get', path: () => '/api/me/share-cards/certificates', actor: 'anonymous', status: 401 },
    { label: 'share cards certificates: student', method: 'get', path: () => '/api/me/share-cards/certificates', actor: 'student', status: 200 },
    { label: 'share cards result: anonymous', method: 'get', path: () => `/api/me/share-cards/attempts/${randomUUID()}`, actor: 'anonymous', status: 401 },
    { label: 'share cards result: student, an attempt that is not theirs', method: 'get', path: () => `/api/me/share-cards/attempts/${randomUUID()}`, actor: 'student', status: 404 },
    { label: 'share cards render failure: anonymous', method: 'post', path: () => '/api/me/share-cards/render-failures', actor: 'anonymous', status: 401, body: () => ({ card: 'result', stage: 'draw', errorName: 'Error', errorMessage: 'x', attempt: 0 }) },
    { label: 'share cards render failure: student', method: 'post', path: () => '/api/me/share-cards/render-failures', actor: 'student', status: 204, body: () => ({ card: 'result', stage: 'draw', errorName: 'Error', errorMessage: 'x', attempt: 0 }) },
    // Student engagement (`modules/engagement`). Every route is the session's
    // own: no student id in any path, so the rows are 401 for anonymous and the
    // student's own answer — a note or a lesson that is not theirs is 404.
    { label: 'daily question: anonymous', method: 'get', path: () => '/api/me/daily', actor: 'anonymous', status: 401 },
    { label: 'daily question: student', method: 'get', path: () => '/api/me/daily', actor: 'student', status: 200 },
    { label: 'daily answer: anonymous', method: 'post', path: () => '/api/me/daily/answer', actor: 'anonymous', status: 401, body: () => ({ optionId: randomUUID() }) },
    { label: 'daily answer: student, no card dealt today', method: 'post', path: () => '/api/me/daily/answer', actor: 'student', status: 404, body: () => ({ optionId: randomUUID() }) },
    { label: 'notes notebook: anonymous', method: 'get', path: () => '/api/me/notes', actor: 'anonymous', status: 401 },
    { label: 'notes notebook: student', method: 'get', path: () => '/api/me/notes', actor: 'student', status: 200 },
    { label: 'lesson notes: anonymous', method: 'get', path: () => `/api/me/lessons/${randomUUID()}/notes`, actor: 'anonymous', status: 401 },
    { label: 'lesson notes: student, a lesson that is not theirs', method: 'get', path: () => `/api/me/lessons/${randomUUID()}/notes`, actor: 'student', status: 404 },
    { label: 'lesson note create: anonymous', method: 'post', path: () => `/api/me/lessons/${randomUUID()}/notes`, actor: 'anonymous', status: 401, body: () => ({ body: 'x' }) },
    { label: 'lesson note create: student, a lesson that is not theirs', method: 'post', path: () => `/api/me/lessons/${randomUUID()}/notes`, actor: 'student', status: 404, body: () => ({ body: 'x' }) },
    { label: 'note edit: anonymous', method: 'patch', path: () => `/api/me/notes/${randomUUID()}`, actor: 'anonymous', status: 401, body: () => ({ body: 'x' }) },
    { label: 'note edit: student, a note that is not theirs', method: 'patch', path: () => `/api/me/notes/${randomUUID()}`, actor: 'student', status: 404, body: () => ({ body: 'x' }) },
    { label: 'note delete: anonymous', method: 'delete', path: () => `/api/me/notes/${randomUUID()}`, actor: 'anonymous', status: 401 },
    { label: 'note delete: student, a note that is not theirs', method: 'delete', path: () => `/api/me/notes/${randomUUID()}`, actor: 'student', status: 404 },
    { label: 'study plan: anonymous', method: 'get', path: () => '/api/me/plan', actor: 'anonymous', status: 401 },
    { label: 'study plan: student', method: 'get', path: () => '/api/me/plan', actor: 'student', status: 200 },
    { label: 'study plan save: anonymous', method: 'put', path: () => '/api/me/plan', actor: 'anonymous', status: 401, body: () => ({ examDate: '2027-06-01', daysOff: [] }) },
    { label: 'study plan clear: anonymous', method: 'delete', path: () => '/api/me/plan', actor: 'anonymous', status: 401 },
    { label: 'badges: anonymous', method: 'get', path: () => '/api/me/badges', actor: 'anonymous', status: 401 },
    { label: 'badges: student', method: 'get', path: () => '/api/me/badges', actor: 'student', status: 200 },
    { label: 'monthly recap: anonymous', method: 'get', path: () => '/api/me/recap', actor: 'anonymous', status: 401 },
    { label: 'monthly recap: student', method: 'get', path: () => '/api/me/recap', actor: 'student', status: 200 },
    { label: 'flash cards: anonymous', method: 'get', path: () => '/api/me/cards', actor: 'anonymous', status: 401 },
    { label: 'flash cards: student', method: 'get', path: () => '/api/me/cards', actor: 'student', status: 200 },
    { label: 'flash cards summary: anonymous', method: 'get', path: () => '/api/me/cards/summary', actor: 'anonymous', status: 401 },
    { label: 'flash cards summary: student', method: 'get', path: () => '/api/me/cards/summary', actor: 'student', status: 200 },
    { label: 'flash card review: anonymous', method: 'post', path: () => '/api/me/cards/review', actor: 'anonymous', status: 401, body: () => ({ bankEntryId: randomUUID(), courseId: randomUUID(), knew: true }) },
    { label: 'flash card review: student, not their course', method: 'post', path: () => '/api/me/cards/review', actor: 'student', status: 404, body: () => ({ bankEntryId: randomUUID(), courseId: randomUUID(), knew: true }) },
    { label: 'focus room: anonymous', method: 'get', path: () => '/api/me/focus', actor: 'anonymous', status: 401 },
    { label: 'focus room: student', method: 'get', path: () => '/api/me/focus', actor: 'student', status: 200 },
    { label: 'focus start: anonymous', method: 'post', path: () => '/api/me/focus/start', actor: 'anonymous', status: 401, body: () => ({ minutes: 25 }) },
    { label: 'focus stop: anonymous', method: 'post', path: () => '/api/me/focus/stop', actor: 'anonymous', status: 401 },
    { label: 'focus stop: student, nothing running', method: 'post', path: () => '/api/me/focus/stop', actor: 'student', status: 201 },
    { label: 'weekly league: anonymous', method: 'get', path: () => '/api/me/league', actor: 'anonymous', status: 401 },
    { label: 'weekly league: student', method: 'get', path: () => '/api/me/league', actor: 'student', status: 200 },
    { label: 'league summary: anonymous', method: 'get', path: () => '/api/me/league/summary', actor: 'anonymous', status: 401 },
    { label: 'league summary: student', method: 'get', path: () => '/api/me/league/summary', actor: 'student', status: 200 },
    { label: 'league settings: anonymous', method: 'put', path: () => '/api/me/league/settings', actor: 'anonymous', status: 401, body: () => ({ hidden: false }) },
    { label: 'league settings: student', method: 'put', path: () => '/api/me/league/settings', actor: 'student', status: 204, body: () => ({ hidden: false }) },
    // «دعوة صحابك» — `payment:submit` (self-scoped) + فيتشر `referrals`، مفتوحة هنا
    // لأن التستات بتجري كستاك أيمن. الأدمن: `marketing:read`/`marketing:write`،
    // والإلغاء `payment:review` لأنه بيرجّع فلوس من محفظتين.
    { label: 'my referrals: anonymous', method: 'get', path: () => '/api/me/referrals', actor: 'anonymous', status: 401 },
    { label: 'my referrals: student', method: 'get', path: () => '/api/me/referrals', actor: 'student', status: 200 },
    { label: 'admin referrals list: anonymous', method: 'get', path: () => '/api/admin/referrals', actor: 'anonymous', status: 401 },
    { label: 'admin referrals list: student', method: 'get', path: () => '/api/admin/referrals', actor: 'student', status: 403 },
    { label: 'admin referrals program: anonymous', method: 'get', path: () => '/api/admin/referrals/program', actor: 'anonymous', status: 401 },
    { label: 'admin referrals program: student', method: 'get', path: () => '/api/admin/referrals/program', actor: 'student', status: 403 },
    { label: 'admin referrals program update: anonymous', method: 'put', path: () => '/api/admin/referrals/program', actor: 'anonymous', status: 401, body: () => ({ enabled: true, referrerRewardCents: 5000, friendRewardCents: 2500, monthlyCap: 10, windowDays: 30, whatsappNotice: true }) },
    { label: 'admin referrals program update: student', method: 'put', path: () => '/api/admin/referrals/program', actor: 'student', status: 403, body: () => ({ enabled: true, referrerRewardCents: 5000, friendRewardCents: 2500, monthlyCap: 10, windowDays: 30, whatsappNotice: true }) },
    { label: 'admin referrals top: anonymous', method: 'get', path: () => '/api/admin/referrals/top', actor: 'anonymous', status: 401 },
    { label: 'admin referrals top: student', method: 'get', path: () => '/api/admin/referrals/top', actor: 'student', status: 403 },
    { label: 'admin referral void: anonymous', method: 'post', path: () => `/api/admin/referrals/${randomUUID()}/void`, actor: 'anonymous', status: 401, body: () => ({ reason: 'تجربة الصلاحيات' }) },
    { label: 'admin referral void: student', method: 'post', path: () => `/api/admin/referrals/${randomUUID()}/void`, actor: 'student', status: 403, body: () => ({ reason: 'تجربة الصلاحيات' }) },
    { label: 'game round: anonymous', method: 'get', path: () => '/api/me/game/round', actor: 'anonymous', status: 401 },
    { label: 'game round: student', method: 'get', path: () => '/api/me/game/round', actor: 'student', status: 200 },
    { label: 'game hub: anonymous', method: 'get', path: () => '/api/me/game/hub', actor: 'anonymous', status: 401 },
    // «أسئلة الألعاب» في الأدمن — `question:write` زي بنك الأسئلة.
    { label: 'admin game banks: student', method: 'get', path: () => '/api/admin/game-banks', actor: 'student', status: 403 },
    { label: 'admin game banks: admin', method: 'get', path: () => '/api/admin/game-banks', actor: 'admin', status: 200 },
    { label: 'admin game bank ensure: student', method: 'post', path: () => `/api/admin/game-banks/${randomUUID()}`, actor: 'student', status: 403 },
    { label: 'admin game bank ensure: admin, unknown course', method: 'post', path: () => `/api/admin/game-banks/${randomUUID()}`, actor: 'admin', status: 404 },
    // «امسح السؤال» من البنك — `question:write` زي باقي البنك. الخطة والمسح
    // بياخدوا `{ ids }`؛ ids مش في البنك = خطة فاضية ومسح مالوش أثر (200)، مش
    // خطأ — فصف الأدمن بيثبت إن الراوت بيعدّي الصلاحية من غير ما يلمس داتا.
    { label: 'admin question delete-plan: anonymous', method: 'post', path: () => '/api/admin/questions/delete-plan', actor: 'anonymous', status: 401, body: () => ({ ids: [randomUUID()] }) },
    { label: 'admin question delete-plan: student', method: 'post', path: () => '/api/admin/questions/delete-plan', actor: 'student', status: 403, body: () => ({ ids: [randomUUID()] }) },
    { label: 'admin question delete-plan: admin, unknown ids', method: 'post', path: () => '/api/admin/questions/delete-plan', actor: 'admin', status: 200, body: () => ({ ids: [randomUUID()] }) },
    { label: 'admin question delete-plan: admin, no ids', method: 'post', path: () => '/api/admin/questions/delete-plan', actor: 'admin', status: 400, body: () => ({ ids: [] }) },
    { label: 'admin question delete: anonymous', method: 'post', path: () => '/api/admin/questions/delete', actor: 'anonymous', status: 401, body: () => ({ ids: [randomUUID()] }) },
    { label: 'admin question delete: student', method: 'post', path: () => '/api/admin/questions/delete', actor: 'student', status: 403, body: () => ({ ids: [randomUUID()] }) },
    { label: 'admin question delete: admin, unknown ids', method: 'post', path: () => '/api/admin/questions/delete', actor: 'admin', status: 200, body: () => ({ ids: [randomUUID()] }) },
    // «انشر المسودات» — `question:write` زي باقي البنك. تصنيف مالوش مسودات =
    // `{ published: 0 }` (200)، فصف الأدمن بيثبت إن الراوت بيعدّي الصلاحية من
    // غير ما ينشر حاجة. الاتنين مع بعض أو ولا واحد = 400.
    { label: 'admin publish drafts: anonymous', method: 'post', path: () => '/api/admin/questions/publish-drafts', actor: 'anonymous', status: 401, body: () => ({ categoryId: randomUUID() }) },
    { label: 'admin publish drafts: student', method: 'post', path: () => '/api/admin/questions/publish-drafts', actor: 'student', status: 403, body: () => ({ categoryId: randomUUID() }) },
    { label: 'admin publish drafts: admin, unknown category', method: 'post', path: () => '/api/admin/questions/publish-drafts', actor: 'admin', status: 200, body: () => ({ categoryId: randomUUID() }) },
    { label: 'admin publish drafts: admin, unknown versions', method: 'post', path: () => '/api/admin/questions/publish-drafts', actor: 'admin', status: 200, body: () => ({ versionIds: [randomUUID()] }) },
    { label: 'admin publish drafts: admin, both scopes', method: 'post', path: () => '/api/admin/questions/publish-drafts', actor: 'admin', status: 400, body: () => ({ categoryId: randomUUID(), versionIds: [randomUUID()] }) },
    { label: 'admin publish drafts: admin, no scope', method: 'post', path: () => '/api/admin/questions/publish-drafts', actor: 'admin', status: 400, body: () => ({}) },
    { label: 'admin question restore: anonymous', method: 'post', path: () => `/api/admin/questions/${randomUUID()}/restore`, actor: 'anonymous', status: 401 },
    { label: 'admin question restore: student', method: 'post', path: () => `/api/admin/questions/${randomUUID()}/restore`, actor: 'student', status: 403 },
    { label: 'admin question restore: admin, unknown question', method: 'post', path: () => `/api/admin/questions/${randomUUID()}/restore`, actor: 'admin', status: 404 },
    { label: 'admin question regrade preview: anonymous', method: 'get', path: () => `/api/admin/questions/${randomUUID()}/regrade`, actor: 'anonymous', status: 401 },
    { label: 'admin question regrade preview: student', method: 'get', path: () => `/api/admin/questions/${randomUUID()}/regrade`, actor: 'student', status: 403 },
    { label: 'admin question regrade preview: admin, unknown id', method: 'get', path: () => `/api/admin/questions/${randomUUID()}/regrade`, actor: 'admin', status: 404 },
    { label: 'admin question regrade: anonymous', method: 'post', path: () => `/api/admin/questions/${randomUUID()}/regrade`, actor: 'anonymous', status: 401 },
    { label: 'admin question regrade: student', method: 'post', path: () => `/api/admin/questions/${randomUUID()}/regrade`, actor: 'student', status: 403 },
    { label: 'admin question regrade: admin, unknown id', method: 'post', path: () => `/api/admin/questions/${randomUUID()}/regrade`, actor: 'admin', status: 404 },
    // «أسئلة إجابتها الصح غالبًا متسجّلة غلط» — the overview band. `question:write`
    // like the rest of the bank; an admin gets 200 with whatever is suspect
    // (usually nothing), which proves the literal segment is not read as an id.
    { label: 'admin suspect keys: anonymous', method: 'get', path: () => '/api/admin/questions/suspect-keys', actor: 'anonymous', status: 401 },
    { label: 'admin suspect keys: student', method: 'get', path: () => '/api/admin/questions/suspect-keys', actor: 'student', status: 403 },
    { label: 'admin suspect keys: admin', method: 'get', path: () => '/api/admin/questions/suspect-keys', actor: 'admin', status: 200 },
    { label: 'admin suspect key confirm: anonymous', method: 'post', path: () => `/api/admin/questions/suspect-keys/${randomUUID()}/confirm`, actor: 'anonymous', status: 401 },
    { label: 'admin suspect key confirm: student', method: 'post', path: () => `/api/admin/questions/suspect-keys/${randomUUID()}/confirm`, actor: 'student', status: 403 },
    { label: 'admin suspect key confirm: admin, unknown version', method: 'post', path: () => `/api/admin/questions/suspect-keys/${randomUUID()}/confirm`, actor: 'admin', status: 404 },
    { label: 'admin quiz edits: anonymous', method: 'get', path: () => `/api/admin/quizzes/${randomUUID()}/edits`, actor: 'anonymous', status: 401 },
    { label: 'admin quiz edits: student', method: 'get', path: () => `/api/admin/quizzes/${randomUUID()}/edits`, actor: 'student', status: 403 },
    { label: 'admin quiz edits: admin, unknown id', method: 'get', path: () => `/api/admin/quizzes/${randomUUID()}/edits`, actor: 'admin', status: 404 },
    { label: 'admin quiz publish edits: anonymous', method: 'post', path: () => `/api/admin/quizzes/${randomUUID()}/publish-edits`, actor: 'anonymous', status: 401 },
    { label: 'admin quiz publish edits: student', method: 'post', path: () => `/api/admin/quizzes/${randomUUID()}/publish-edits`, actor: 'student', status: 403 },
    { label: 'admin quiz publish edits: admin, unknown id', method: 'post', path: () => `/api/admin/quizzes/${randomUUID()}/publish-edits`, actor: 'admin', status: 404 },
    { label: 'admin quiz regrade: anonymous', method: 'post', path: () => `/api/admin/quizzes/${randomUUID()}/regrade`, actor: 'anonymous', status: 401 },
    { label: 'admin quiz regrade: student', method: 'post', path: () => `/api/admin/quizzes/${randomUUID()}/regrade`, actor: 'student', status: 403 },
    { label: 'admin quiz regrade: admin, unknown id', method: 'post', path: () => `/api/admin/quizzes/${randomUUID()}/regrade`, actor: 'admin', status: 404 },
    { label: 'game hub: student', method: 'get', path: () => '/api/me/game/hub', actor: 'student', status: 200 },
    { label: 'game voice: anonymous', method: 'get', path: () => `/api/me/game/voice/${randomUUID()}/stem`, actor: 'anonymous', status: 401 },
    // من غير مفتاح Azure (زي CI) أو برّه بنك الطالب — 404 في الحالتين.
    { label: 'game voice: student', method: 'get', path: () => `/api/me/game/voice/${randomUUID()}/stem`, actor: 'student', status: 404 },
    { label: 'game lifeline: anonymous', method: 'post', path: () => '/api/me/game/lifeline', actor: 'anonymous', status: 401, body: () => ({ questionId: randomUUID(), kind: 'fifty' }) },
    { label: 'game lifeline: student, question outside their pool', method: 'post', path: () => '/api/me/game/lifeline', actor: 'student', status: 404, body: () => ({ questionId: randomUUID(), kind: 'audience' }) },
    { label: 'game answer: anonymous', method: 'post', path: () => '/api/me/game/answer', actor: 'anonymous', status: 401, body: () => ({ questionId: randomUUID(), optionId: null }) },
    { label: 'game answer: student, question outside their pool', method: 'post', path: () => '/api/me/game/answer', actor: 'student', status: 404, body: () => ({ questionId: randomUUID(), optionId: null }) },
    // الجولة المتسجّلة ونهايتها. طالب من غير كورسات = جولة فاضية (200)
    // ومابتتسجّلش؛ جولة مش بتاعته = 404.
    { label: 'game rounds: anonymous', method: 'post', path: () => '/api/me/game/rounds', actor: 'anonymous', status: 401, body: () => ({ mode: 'race' }) },
    { label: 'game rounds: student', method: 'post', path: () => '/api/me/game/rounds', actor: 'student', status: 200, body: () => ({ mode: 'millionaire', level: 'easy' }) },
    { label: 'game finish: anonymous', method: 'post', path: () => `/api/me/game/sessions/${randomUUID()}/finish`, actor: 'anonymous', status: 401, body: () => ({}) },
    { label: 'game finish: student, not their session', method: 'post', path: () => `/api/me/game/sessions/${randomUUID()}/finish`, actor: 'student', status: 404, body: () => ({}) },
    { label: 'game answer: student, session not theirs', method: 'post', path: () => '/api/me/game/answer', actor: 'student', status: 404, body: () => ({ questionId: randomUUID(), optionId: null, sessionId: randomUUID() }) },
    // «أسئلة الكتب الخارجية» للطالب — `quiz:read`
    { label: 'me external books list: anonymous', method: 'get', path: () => `/api/me/external-books/courses/${randomUUID()}`, actor: 'anonymous', status: 401 },
    { label: 'me external book detail: anonymous', method: 'get', path: () => `/api/me/external-books/${randomUUID()}`, actor: 'anonymous', status: 401 },
    { label: 'me external book detail: student, unknown book', method: 'get', path: () => `/api/me/external-books/${randomUUID()}`, actor: 'student', status: 404 },
    { label: 'me external book practice: anonymous', method: 'post', path: () => `/api/me/external-books/${randomUUID()}/practice`, actor: 'anonymous', status: 401, body: () => ({ scope: 'book', scopeId: randomUUID(), count: 10 }) },
    { label: 'me external book practice session: anonymous', method: 'get', path: () => `/api/me/external-books/practice/${randomUUID()}`, actor: 'anonymous', status: 401 },
    { label: 'me external book submit: anonymous', method: 'post', path: () => `/api/me/external-books/practice/${randomUUID()}/submit`, actor: 'anonymous', status: 401, body: () => ({ answers: [] }) },
    { label: 'me external book result: anonymous', method: 'get', path: () => `/api/me/external-books/practice/${randomUUID()}/result`, actor: 'anonymous', status: 401 },

    // «أسئلة الألعاب» لكورس واحد: الدروس والإعدادات — `question:write` زي الباقي.
    { label: 'admin game bank detail: student', method: 'get', path: () => `/api/admin/game-banks/${randomUUID()}`, actor: 'student', status: 403 },
    { label: 'admin game bank detail: admin, unknown course', method: 'get', path: () => `/api/admin/game-banks/${randomUUID()}`, actor: 'admin', status: 404 },
    { label: 'admin game lesson bank: student', method: 'post', path: () => `/api/admin/game-banks/${randomUUID()}/lessons/${randomUUID()}`, actor: 'student', status: 403 },
    { label: 'admin game lesson bank: admin, unknown lesson', method: 'post', path: () => `/api/admin/game-banks/${randomUUID()}/lessons/${randomUUID()}`, actor: 'admin', status: 404 },
    { label: 'admin game modes: student', method: 'put', path: () => `/api/admin/game-banks/${randomUUID()}/modes`, actor: 'student', status: 403, body: () => ({ modes: GAME_MODES_BODY }) },
    { label: 'admin game modes: admin, unknown course', method: 'put', path: () => `/api/admin/game-banks/${randomUUID()}/modes`, actor: 'admin', status: 404, body: () => ({ modes: GAME_MODES_BODY }) },
    // «قسم التحديات» — نفس باب «أسئلة الألعاب»: `question:write` + `quizGame`.
    // كورس مش موجود = ٤٠٤ للأدمن؛ الطالب مابيوصلش للسؤال ده أصلًا.
    { label: 'admin challenge topics: anonymous', method: 'get', path: () => `/api/admin/challenge-topics/${randomUUID()}`, actor: 'anonymous', status: 401 },
    { label: 'admin challenge topics: student', method: 'get', path: () => `/api/admin/challenge-topics/${randomUUID()}`, actor: 'student', status: 403 },
    { label: 'admin challenge topics: admin, unknown course', method: 'get', path: () => `/api/admin/challenge-topics/${randomUUID()}`, actor: 'admin', status: 404 },
    { label: 'admin challenge topic create: anonymous', method: 'post', path: () => `/api/admin/challenge-topics/${randomUUID()}`, actor: 'anonymous', status: 401, body: () => CHALLENGE_TOPIC_BODY },
    { label: 'admin challenge topic create: student', method: 'post', path: () => `/api/admin/challenge-topics/${randomUUID()}`, actor: 'student', status: 403, body: () => CHALLENGE_TOPIC_BODY },
    { label: 'admin challenge topic create: admin, unknown course', method: 'post', path: () => `/api/admin/challenge-topics/${randomUUID()}`, actor: 'admin', status: 404, body: () => CHALLENGE_TOPIC_BODY },
    { label: 'admin challenge topic create: admin, no unit or lesson', method: 'post', path: () => `/api/admin/challenge-topics/${randomUUID()}`, actor: 'admin', status: 400, body: () => ({ ...CHALLENGE_TOPIC_BODY, lessonIds: [] }) },
    { label: 'admin challenge topic order: anonymous', method: 'put', path: () => `/api/admin/challenge-topics/${randomUUID()}/order`, actor: 'anonymous', status: 401, body: () => ({ ids: [randomUUID()] }) },
    { label: 'admin challenge topic order: student', method: 'put', path: () => `/api/admin/challenge-topics/${randomUUID()}/order`, actor: 'student', status: 403, body: () => ({ ids: [randomUUID()] }) },
    { label: 'admin challenge topic order: admin, course with no topics', method: 'put', path: () => `/api/admin/challenge-topics/${randomUUID()}/order`, actor: 'admin', status: 404, body: () => ({ ids: [randomUUID()] }) },
    { label: 'admin challenge topic update: anonymous', method: 'patch', path: () => `/api/admin/challenge-topics/${randomUUID()}/${randomUUID()}`, actor: 'anonymous', status: 401, body: () => ({ isActive: false }) },
    { label: 'admin challenge topic update: student', method: 'patch', path: () => `/api/admin/challenge-topics/${randomUUID()}/${randomUUID()}`, actor: 'student', status: 403, body: () => ({ isActive: false }) },
    { label: 'admin challenge topic update: admin, unknown course', method: 'patch', path: () => `/api/admin/challenge-topics/${randomUUID()}/${randomUUID()}`, actor: 'admin', status: 404, body: () => ({ isActive: false }) },
    { label: 'admin challenge topic delete: anonymous', method: 'delete', path: () => `/api/admin/challenge-topics/${randomUUID()}/${randomUUID()}`, actor: 'anonymous', status: 401 },
    { label: 'admin challenge topic delete: student', method: 'delete', path: () => `/api/admin/challenge-topics/${randomUUID()}/${randomUUID()}`, actor: 'student', status: 403 },
    { label: 'admin challenge topic delete: admin, unknown topic', method: 'delete', path: () => `/api/admin/challenge-topics/${randomUUID()}/${randomUUID()}`, actor: 'admin', status: 404 },
    // «أسئلة كتب خارجية» — نفس `question:write` بالظبط، زي «أسئلة الألعاب».
    { label: 'admin external books: student', method: 'get', path: () => '/api/admin/external-books', actor: 'student', status: 403 },
    { label: 'admin external books: admin', method: 'get', path: () => '/api/admin/external-books', actor: 'admin', status: 200 },
    { label: 'admin external book create: student', method: 'post', path: () => '/api/admin/external-books', actor: 'student', status: 403, body: () => ({ title: 'كتاب' }) },
    { label: 'admin external book detail: student', method: 'get', path: () => `/api/admin/external-books/${randomUUID()}`, actor: 'student', status: 403 },
    { label: 'admin external book detail: admin, unknown book', method: 'get', path: () => `/api/admin/external-books/${randomUUID()}`, actor: 'admin', status: 404 },
    { label: 'admin external book update: student', method: 'patch', path: () => `/api/admin/external-books/${randomUUID()}`, actor: 'student', status: 403, body: () => ({ title: 'كتاب' }) },
    { label: 'admin external book update: admin, unknown book', method: 'patch', path: () => `/api/admin/external-books/${randomUUID()}`, actor: 'admin', status: 404, body: () => ({ title: 'كتاب' }) },
    { label: 'admin external book create unit: student', method: 'post', path: () => `/api/admin/external-books/${randomUUID()}/units`, actor: 'student', status: 403, body: () => ({ name: 'وحدة' }) },
    { label: 'admin external book create unit: admin, unknown book', method: 'post', path: () => `/api/admin/external-books/${randomUUID()}/units`, actor: 'admin', status: 404, body: () => ({ name: 'وحدة' }) },
    { label: 'admin external book create lesson: student', method: 'post', path: () => `/api/admin/external-books/${randomUUID()}/units/${randomUUID()}/lessons`, actor: 'student', status: 403, body: () => ({ name: 'درس' }) },
    { label: 'admin external book create lesson: admin, unknown unit', method: 'post', path: () => `/api/admin/external-books/${randomUUID()}/units/${randomUUID()}/lessons`, actor: 'admin', status: 404, body: () => ({ name: 'درس' }) },
    { label: 'admin external book adopt lesson: student', method: 'post', path: () => `/api/admin/external-books/${randomUUID()}/units/${randomUUID()}/adopt`, actor: 'student', status: 403, body: () => ({ categoryId: randomUUID() }) },
    { label: 'admin external book adopt lesson: admin, unknown unit', method: 'post', path: () => `/api/admin/external-books/${randomUUID()}/units/${randomUUID()}/adopt`, actor: 'admin', status: 404, body: () => ({ categoryId: randomUUID() }) },
    { label: 'admin external book move lesson: student', method: 'patch', path: () => `/api/admin/external-books/categories/${randomUUID()}/move`, actor: 'student', status: 403, body: () => ({ unitId: randomUUID() }) },
    { label: 'admin external book move lesson: admin, unknown lesson', method: 'patch', path: () => `/api/admin/external-books/categories/${randomUUID()}/move`, actor: 'admin', status: 404, body: () => ({ unitId: randomUUID() }) },
    { label: 'admin external book rename category: student', method: 'patch', path: () => `/api/admin/external-books/categories/${randomUUID()}`, actor: 'student', status: 403, body: () => ({ name: 'اسم' }) },
    { label: 'admin external book rename category: admin, unknown category', method: 'patch', path: () => `/api/admin/external-books/categories/${randomUUID()}`, actor: 'admin', status: 404, body: () => ({ name: 'اسم' }) },
    { label: 'admin external book delete category: student', method: 'delete', path: () => `/api/admin/external-books/categories/${randomUUID()}`, actor: 'student', status: 403 },
    { label: 'admin external book delete category: admin, unknown category', method: 'delete', path: () => `/api/admin/external-books/categories/${randomUUID()}`, actor: 'admin', status: 404 },
    // «إحصائيات الألعاب» — `analytics:read` زي «الفيديوهات».
    { label: 'admin game stats: anonymous', method: 'get', path: () => '/api/admin/game-stats', actor: 'anonymous', status: 401 },
    { label: 'admin game stats: student', method: 'get', path: () => '/api/admin/game-stats', actor: 'student', status: 403 },
    { label: 'admin game stats: admin', method: 'get', path: () => '/api/admin/game-stats?period=7d', actor: 'admin', status: 200 },
    { label: 'admin game stats student: student', method: 'get', path: () => `/api/admin/game-stats/students/${randomUUID()}`, actor: 'student', status: 403 },
    { label: 'admin game stats student: admin', method: 'get', path: () => `/api/admin/game-stats/students/${randomUUID()}`, actor: 'admin', status: 200 },
    // Same again for the activity feed, guarded by `progress:read` — the READ
    // half of the pair the heartbeat writes. Its own rows for the same reason
    // the quiz history has its own: a different permission is a different
    // authorization question, even where the URL shape is identical.
    { label: 'activity feed: anonymous', method: 'get', path: () => '/api/me/activity', actor: 'anonymous', status: 401 },
    { label: 'activity feed: student', method: 'get', path: () => '/api/me/activity', actor: 'student', status: 200 },
    // «ترتيبي على الدفعة» — `progress:read` زي الـfeed اللي فوقه، ومن غير id في
    // الرابط. صفوفه لوحدها لنفس السبب: كل راوت لازم يتسمّى.
    { label: 'cohort rank: anonymous', method: 'get', path: () => '/api/me/rank', actor: 'anonymous', status: 401 },
    { label: 'cohort rank: student', method: 'get', path: () => '/api/me/rank', actor: 'student', status: 200 },
    // «الطريق لفوق» — نفس الصلاحية ونفس الهوية من السيشن. اللي بيطلع في
    // القوايم واللي لأ متختبر في `rank-next.service.spec.ts`؛ هنا الباب بس.
    { label: 'rank next steps: anonymous', method: 'get', path: () => '/api/me/rank/next', actor: 'anonymous', status: 401 },
    { label: 'rank next steps: student', method: 'get', path: () => '/api/me/rank/next', actor: 'student', status: 200 },
    // Notifications (slice 4), guarded by `profile:read` for the two reads and
    // `profile:write` for the two writes — deliberately NOT `quiz:read`, even
    // though two of the three kinds are emitted by the quiz engine: the list is
    // about the CALLER, not about a quiz. Each permission is its own
    // authorization question, so each gets its own rows.
    { label: 'notifications feed: anonymous', method: 'get', path: () => '/api/me/notifications', actor: 'anonymous', status: 401 },
    { label: 'notifications feed: student', method: 'get', path: () => '/api/me/notifications', actor: 'student', status: 200 },
    /*
      The live stream, ANONYMOUS ONLY.

      There is deliberately no authenticated row for it. A 200 on this route
      does not end — it is an open `text/event-stream` that stays open until
      the client goes away — so a `supertest` request asserting it would hang
      until the suite timed out. What the matrix is here to prove is that the
      route is behind the guard at all, and the 401 proves exactly that: it is
      produced by `AuthGuard` before the handler ever writes a header.
    */
    { label: 'notifications stream: anonymous', method: 'get', path: () => '/api/me/notifications/stream', actor: 'anonymous', status: 401 },
    { label: 'notifications unread count: anonymous', method: 'get', path: () => '/api/me/notifications/unread-count', actor: 'anonymous', status: 401 },
    { label: 'notifications unread count: student', method: 'get', path: () => '/api/me/notifications/unread-count', actor: 'student', status: 200 },
    { label: 'notifications read-all: anonymous', method: 'post', path: () => '/api/me/notifications/read-all', actor: 'anonymous', status: 401 },
    { label: 'notifications read-all: student', method: 'post', path: () => '/api/me/notifications/read-all', actor: 'student', status: 204 },
    // A notification id that belongs to nobody. It answers 204 rather than 404
    // BY DESIGN: `markRead` scopes its `updateMany` on `{ id, userId }`, so a
    // guessed id updates zero rows and says nothing about whether it exists.
    // A 404 here would be an existence oracle over another student's ids.
    { label: 'notification read: anonymous', method: 'post', path: () => `/api/me/notifications/${randomUUID()}/read`, actor: 'anonymous', status: 401 },
    { label: 'notification read: student (someone else’s id is a silent no-op)', method: 'post', path: () => `/api/me/notifications/${randomUUID()}/read`, actor: 'student', status: 204 },
    // Web Push (assistant_question_received's delivery leg) — `profile:read`/
    // `profile:write`, same as every route above: this is a self-service
    // toggle on the CALLER'S OWN browser rather than a kind-specific
    // authority, so it needs no permission of its own.
    { label: 'push public key: anonymous', method: 'get', path: () => '/api/me/push/public-key', actor: 'anonymous', status: 401 },
    { label: 'push public key: student', method: 'get', path: () => '/api/me/push/public-key', actor: 'student', status: 200 },
    {
      label: 'push subscribe: anonymous',
      method: 'post',
      path: () => '/api/me/push/subscribe',
      actor: 'anonymous',
      status: 401,
      body: () => ({ endpoint: 'https://fcm.googleapis.com/fcm/send/matrix-x', keys: { p256dh: 'p', auth: 'a' } }),
    },
    {
      label: 'push subscribe: student',
      method: 'post',
      path: () => '/api/me/push/subscribe',
      actor: 'student',
      status: 204,
      body: () => ({ endpoint: 'https://fcm.googleapis.com/fcm/send/matrix-x', keys: { p256dh: 'p', auth: 'a' } }),
    },
    {
      label: 'push unsubscribe: anonymous',
      method: 'post',
      path: () => '/api/me/push/unsubscribe',
      actor: 'anonymous',
      status: 401,
      body: () => ({ endpoint: 'https://fcm.googleapis.com/fcm/send/matrix-x' }),
    },
    {
      label: 'push unsubscribe: student',
      method: 'post',
      path: () => '/api/me/push/unsubscribe',
      actor: 'student',
      status: 204,
      body: () => ({ endpoint: 'https://fcm.googleapis.com/fcm/send/matrix-x' }),
    },

    // ── بوابة ولي الأمر: عامة عن قصد، لأن اللي بيدخل مالوش حساب ─────────
    //
    // ولي الأمر مش مستخدم على المنصة — الكود هو اللي بيثبت إنه مصرّح له.
    // فالصفوف دي بتثبت إن الحارس مش بيطرده، وإن الرفض بيبقى على **الكود**
    // (401) أو على **الشكل** (400)، مش على الهوية.
    //
    // والطالب المسجّل دخوله بيوصل نفس الراوت: الأب بيستعمل تليفون ابنه كتير،
    // وجلسة موجودة مالهاش تمنع بوابة تانية على نفس المتصفح.
    // ── «نسيت كلمة السر»: عامة عن قصد — اللي بيطلبها مش قادر يدخل ─────────
    //
    // The refusals these rows pin are on SHAPE (400) and on the CODE (400
    // with one error code), never on identity: a signed-in student reaches
    // the same routes and gets the same answers. `request` answers 200
    // `unavailable` here because this fixture has no WhatsApp device and no
    // Turnstile key — which is also the answer every caller gets on a stack
    // that cannot send.
    { label: 'password reset request: anonymous, a stack with no device says unavailable (200)', method: 'post', path: () => '/api/password-reset/request', actor: 'anonymous', status: 200, body: () => ({ phoneNumber: '01012345678' }) },
    { label: 'password reset request: a malformed number is refused on SHAPE (400)', method: 'post', path: () => '/api/password-reset/request', actor: 'anonymous', status: 400, body: () => ({ phoneNumber: '12' }) },
    { label: 'password reset request: a signed-in student is not turned away', method: 'post', path: () => '/api/password-reset/request', actor: 'student', status: 200, body: () => ({ phoneNumber: '01012345678' }) },
    { label: 'password reset confirm: anonymous with a code nobody was sent is 400, not 403', method: 'post', path: () => '/api/password-reset/confirm', actor: 'anonymous', status: 400, body: () => ({ phoneNumber: '01012345678', handle: 'MMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMM', code: '123456', newPassword: 'matrix-pass-1' }) },
    { label: 'password reset confirm: a five-digit code is refused on SHAPE (400)', method: 'post', path: () => '/api/password-reset/confirm', actor: 'anonymous', status: 400, body: () => ({ phoneNumber: '01012345678', handle: 'MMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMM', code: '12345', newPassword: 'matrix-pass-1' }) },
    { label: 'password reset confirm: no handle is refused on SHAPE (400)', method: 'post', path: () => '/api/password-reset/confirm', actor: 'anonymous', status: 400, body: () => ({ phoneNumber: '01012345678', code: '123456', newPassword: 'matrix-pass-1' }) },
    { label: 'password reset confirm: a signed-in student gets the same 400', method: 'post', path: () => '/api/password-reset/confirm', actor: 'student', status: 400, body: () => ({ phoneNumber: '01012345678', handle: 'MMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMM', code: '123456', newPassword: 'matrix-pass-1' }) },

    { label: 'guardian sign-in: anonymous with a wrong code is 401, not 403', method: 'post', path: () => '/api/guardian/sign-in', actor: 'anonymous', status: 401, body: () => ({ code: 'AB2#CD' }) },
    { label: 'guardian sign-in: a malformed code is refused on SHAPE (400)', method: 'post', path: () => '/api/guardian/sign-in', actor: 'anonymous', status: 400, body: () => ({ code: 'short' }) },
    { label: 'guardian sign-in: a signed-in student is not turned away', method: 'post', path: () => '/api/guardian/sign-in', actor: 'student', status: 401, body: () => ({ code: 'AB2#CD' }) },
    { label: 'guardian sign-out: anonymous, always fine', method: 'post', path: () => '/api/guardian/sign-out', actor: 'anonymous', status: 201 },
    // والقراية نفسها: من غير كوكي بوابة، 401. الطالب المسجّل دخوله بياخد
    // نفس الرد — جلسة الطالب مش بديل عن جلسة ولي الأمر، والعكس.
    { label: 'guardian view: anonymous has no session to read', method: 'get', path: () => '/api/guardian/me', actor: 'anonymous', status: 401 },
    { label: 'guardian view: a student session is not a guardian session', method: 'get', path: () => '/api/guardian/me', actor: 'student', status: 401 },

    // ── المساعد: the visitor side is PUBLIC on purpose ──────────────────
    // These are the only public routes in the product that WRITE, which is
    // why they carry `@RequireCsrf()` on top of `@Public()`. CSRF is not what
    // this file tests (see the header — `SecurityModule` is excluded
    // deliberately), so what these rows prove is the other half: that an
    // anonymous visitor is not turned away by the auth guard, and that a
    // signed-in student reaches the same routes without a permission gate.
    { label: 'assistant my thread: anonymous (200 with null, never 401)', method: 'get', path: () => '/api/assistant/conversations/mine', actor: 'anonymous', status: 200 },
    { label: 'assistant my thread: student', method: 'get', path: () => '/api/assistant/conversations/mine', actor: 'student', status: 200 },
    // The launcher's probe: the same question, narrowed to what the unread dot
    // can act on, and the one route in this table a browser hits on EVERY page
    // load. It has to answer an anonymous visitor for exactly the reason the
    // row above does — a guest with a cookie has a thread too — and a 401 here
    // would be a failed request on the landing page of every visit.
    { label: 'assistant thread summary: anonymous (200 with zeroes, never 401)', method: 'get', path: () => '/api/assistant/conversations/mine/summary', actor: 'anonymous', status: 200 },
    { label: 'assistant thread summary: student', method: 'get', path: () => '/api/assistant/conversations/mine/summary', actor: 'student', status: 200 },
    // An anonymous open with no name or phone: reachable (not 401), and
    // rejected on its CONTENT (400) rather than on identity. If the guard
    // ever started gating this route, this row would turn into a 401 and say
    // so — a prospective student would silently lose the ability to ask.
    { label: 'assistant open: anonymous with no contact details is a 400, not a 401', method: 'post', path: () => '/api/assistant/conversations', actor: 'anonymous', status: 400, body: () => ({ entryPath: ['root'], message: 'الكورس بكام؟' }) },
    { label: 'assistant follow-up: anonymous with no thread', method: 'post', path: () => `/api/assistant/conversations/${randomUUID()}/messages`, actor: 'anonymous', status: 403, body: () => ({ message: 'تاني' }) },
    { label: 'assistant follow-up: student who owns no such thread', method: 'post', path: () => `/api/assistant/conversations/${randomUUID()}/messages`, actor: 'student', status: 404, body: () => ({ message: 'تاني' }) },
    // Scoped by `{ id, userId }` in an `updateMany`, so a guessed id updates
    // zero rows and returns 204 — the same existence-oracle reasoning as the
    // notification read route directly above.
    { label: 'assistant mark read: student (someone else’s id is a silent no-op)', method: 'post', path: () => `/api/assistant/conversations/${randomUUID()}/read`, actor: 'student', status: 204 },
    { label: 'assistant typing: anonymous with no thread (silent no-op)', method: 'post', path: () => `/api/assistant/conversations/${randomUUID()}/typing`, actor: 'anonymous', status: 204 },
    { label: 'assistant typing: student (someone else’s id is a silent no-op)', method: 'post', path: () => `/api/assistant/conversations/${randomUUID()}/typing`, actor: 'student', status: 204 },
    // The open chat. Public for the same reason the rest of المساعد is — the
    // visitor deciding whether to enrol is exactly who types «الكورس بكام؟»
    // into it, and they have no session. A 401 here would answer the question
    // for the people who already paid.
    { label: 'assistant ask: anonymous (streams an answer, never 401)', method: 'post', path: () => '/api/assistant/ask', actor: 'anonymous', status: 200, body: () => ({ question: 'الامتحانات شكلها إيه؟' }) },
    { label: 'assistant ask: student', method: 'post', path: () => '/api/assistant/ask', actor: 'student', status: 200, body: () => ({ question: 'الامتحانات شكلها إيه؟' }) },
    // Rejected on its CONTENT, not on identity — the same shape as the open
    // row above. An empty question is a 400 whoever sends it.
    { label: 'assistant ask: an empty question is a 400, not a 401', method: 'post', path: () => '/api/assistant/ask', actor: 'anonymous', status: 400, body: () => ({ question: '   ' }) },
    // «أسئلة الطلبة» — the open chat's log. Same permission as the inbox and
    // for the same reason: same authority, same material (a student's own
    // words addressed to the platform), only the answerer differs.
    { label: 'assistant questions log: anonymous', method: 'get', path: () => '/api/admin/assistant/questions', actor: 'anonymous', status: 401 },
    { label: 'assistant questions log: student has no business here', method: 'get', path: () => '/api/admin/assistant/questions', actor: 'student', status: 403 },
    { label: 'assistant questions log: admin', method: 'get', path: () => '/api/admin/assistant/questions', actor: 'admin', status: 200 },

    // A UUID deliberately absent from the database — same convention as
    // `MISSING_UUID` above: the dimension under test is who gets PAST
    // the guard, and a 404 for the admin proves that as well as a 200 would.
    { label: 'assistant question context: anonymous', method: 'get', path: () => `/api/admin/assistant/questions/${MISSING_UUID}/context`, actor: 'anonymous', status: 401 },
    { label: 'assistant question context: student', method: 'get', path: () => `/api/admin/assistant/questions/${MISSING_UUID}/context`, actor: 'student', status: 403 },
    { label: 'assistant question context: admin', method: 'get', path: () => `/api/admin/assistant/questions/${MISSING_UUID}/context`, actor: 'admin', status: 404 },

    /*
     * ── the error log ────────────────────────────────────────────────────
     *
     * The REPORT route is the only deliberately public write in this file
     * besides المساعد's, and the reason is worth stating where someone
     * reviewing permissions will read it: the failures most worth knowing
     * about include the ones a signed-out visitor hits on a course page opened
     * from a WhatsApp link, and gating this on a session would log only the
     * failures the instructor was already going to hear about. It is bounded
     * by its schema, throttled, and grouped on a fingerprint rather than
     * appended per call.
     *
     * `route` is asserted as well as the actor. It is pinned to a PATHNAME in
     * the contract precisely so a query string carrying a password-reset token
     * cannot be written into a table the instructor reads — a 400 here is that
     * guarantee, not a validation detail.
     */
    { label: 'error report: anonymous may write (that is the point)', method: 'post', path: () => '/api/errors', actor: 'anonymous', status: 204, body: () => ({ kind: 'client', route: '/courses/x', message: 'boom' }) },
    { label: 'error report: student may write', method: 'post', path: () => '/api/errors', actor: 'student', status: 204, body: () => ({ kind: 'client', route: '/dashboard', message: 'boom' }) },
    { label: 'error report: a full URL is refused, so a token cannot reach the log', method: 'post', path: () => '/api/errors', actor: 'anonymous', status: 400, body: () => ({ kind: 'client', route: 'https://x.test/reset?token=secret', message: 'boom' }) },

    // Reading the log and declaring something handled are separate
    // permissions, so they are separate authorization questions and get their
    // own rows — the same split as the inbox below.
    { label: 'error log list: anonymous', method: 'get', path: () => '/api/admin/errors', actor: 'anonymous', status: 401 },
    { label: 'error log list: student', method: 'get', path: () => '/api/admin/errors', actor: 'student', status: 403 },
    { label: 'error log list: admin', method: 'get', path: () => '/api/admin/errors', actor: 'admin', status: 200 },
    { label: 'error log resolve: anonymous', method: 'patch', path: () => '/api/admin/errors/1/resolve', actor: 'anonymous', status: 401 },
    { label: 'error log resolve: student', method: 'patch', path: () => '/api/admin/errors/1/resolve', actor: 'student', status: 403 },
    { label: 'error log resolve all: anonymous', method: 'patch', path: () => '/api/admin/errors/resolve-all', actor: 'anonymous', status: 401 },
    { label: 'error log resolve all: student', method: 'patch', path: () => '/api/admin/errors/resolve-all', actor: 'student', status: 403 },
    { label: 'error log resolve all: admin', method: 'patch', path: () => '/api/admin/errors/resolve-all', actor: 'admin', status: 204 },
    { label: 'error log reopen: student', method: 'patch', path: () => '/api/admin/errors/1/reopen', actor: 'student', status: 403 },

    // ── المساعد: the inbox is admin-only, on three separate permissions ──
    { label: 'inbox list: anonymous', method: 'get', path: () => '/api/admin/conversations', actor: 'anonymous', status: 401 },
    { label: 'inbox list: student', method: 'get', path: () => '/api/admin/conversations', actor: 'student', status: 403 },
    { label: 'inbox list: admin', method: 'get', path: () => '/api/admin/conversations', actor: 'admin', status: 200 },
    { label: 'inbox unread count: student', method: 'get', path: () => '/api/admin/conversations/unread-count', actor: 'student', status: 403 },
    { label: 'inbox unread count: admin', method: 'get', path: () => '/api/admin/conversations/unread-count', actor: 'admin', status: 200 },
    { label: 'inbox quick replies: anonymous', method: 'get', path: () => '/api/admin/conversations/quick-replies', actor: 'anonymous', status: 401 },
    { label: 'inbox quick replies: student', method: 'get', path: () => '/api/admin/conversations/quick-replies', actor: 'student', status: 403 },
    { label: 'inbox quick replies: admin', method: 'get', path: () => '/api/admin/conversations/quick-replies', actor: 'admin', status: 200 },
    { label: 'inbox save quick replies: anonymous', method: 'put', path: () => '/api/admin/conversations/quick-replies', actor: 'anonymous', status: 401, body: () => ({ quickReplies: ['تمام'] }) },
    { label: 'inbox save quick replies: student', method: 'put', path: () => '/api/admin/conversations/quick-replies', actor: 'student', status: 403, body: () => ({ quickReplies: ['تمام'] }) },
    { label: 'inbox detail: anonymous', method: 'get', path: () => `/api/admin/conversations/${randomUUID()}`, actor: 'anonymous', status: 401 },
    { label: 'inbox detail: student', method: 'get', path: () => `/api/admin/conversations/${randomUUID()}`, actor: 'student', status: 403 },
    // `conversation:reply` is a DIFFERENT permission from `conversation:read`,
    // so it is a different authorization question and gets its own rows —
    // exactly the split that lets a reply-but-never-close role exist later.
    { label: 'inbox reply: anonymous', method: 'post', path: () => `/api/admin/conversations/${randomUUID()}/reply`, actor: 'anonymous', status: 401, body: () => ({ message: 'أهلاً' }) },
    { label: 'inbox reply: student', method: 'post', path: () => `/api/admin/conversations/${randomUUID()}/reply`, actor: 'student', status: 403, body: () => ({ message: 'أهلاً' }) },
    { label: 'inbox pin: anonymous', method: 'patch', path: () => `/api/admin/conversations/${randomUUID()}/pin`, actor: 'anonymous', status: 401, body: () => ({ pinned: true }) },
    { label: 'inbox pin: student', method: 'patch', path: () => `/api/admin/conversations/${randomUUID()}/pin`, actor: 'student', status: 403, body: () => ({ pinned: true }) },
    { label: 'inbox pin: admin (unknown id is a silent no-op)', method: 'patch', path: () => `/api/admin/conversations/${randomUUID()}/pin`, actor: 'admin', status: 204, body: () => ({ pinned: true }) },
    { label: 'inbox note: anonymous', method: 'put', path: () => `/api/admin/conversations/${randomUUID()}/note`, actor: 'anonymous', status: 401, body: () => ({ body: 'ملاحظة' }) },
    { label: 'inbox note: student', method: 'put', path: () => `/api/admin/conversations/${randomUUID()}/note`, actor: 'student', status: 403, body: () => ({ body: 'ملاحظة' }) },
    { label: 'inbox note: admin, unknown thread', method: 'put', path: () => `/api/admin/conversations/${randomUUID()}/note`, actor: 'admin', status: 404, body: () => ({ body: 'ملاحظة' }) },
    { label: 'inbox typing: anonymous', method: 'post', path: () => `/api/admin/conversations/${randomUUID()}/typing`, actor: 'anonymous', status: 401 },
    { label: 'inbox typing: student', method: 'post', path: () => `/api/admin/conversations/${randomUUID()}/typing`, actor: 'student', status: 403 },
    { label: 'inbox typing: admin (unknown id is a silent no-op)', method: 'post', path: () => `/api/admin/conversations/${randomUUID()}/typing`, actor: 'admin', status: 204 },
    // «أعدل عليها» / «أمسحها» — the same `conversation:reply`, for the reason
    // the reaction route documents: both land on a student's screen under the
    // instructor's name, so a role trusted to write words there is trusted to
    // correct and remove them, and a role that is not must not get either as a
    // loophole.
    { label: 'inbox edit message: anonymous', method: 'patch', path: () => `/api/admin/conversations/${randomUUID()}/messages/${randomUUID()}`, actor: 'anonymous', status: 401, body: () => ({ message: 'تعديل' }) },
    { label: 'inbox edit message: student', method: 'patch', path: () => `/api/admin/conversations/${randomUUID()}/messages/${randomUUID()}`, actor: 'student', status: 403, body: () => ({ message: 'تعديل' }) },
    { label: 'inbox delete message: anonymous', method: 'delete', path: () => `/api/admin/conversations/${randomUUID()}/messages/${randomUUID()}`, actor: 'anonymous', status: 401 },
    { label: 'inbox delete message: student', method: 'delete', path: () => `/api/admin/conversations/${randomUUID()}/messages/${randomUUID()}`, actor: 'student', status: 403 },
    // «ردّ بإيموجي» carries `conversation:reply`, not a permission of its own:
    // a reaction IS a reply, the smallest one, and it lands on a student's
    // screen under his name exactly as typed words would.
    { label: 'inbox reaction: anonymous', method: 'put', path: () => `/api/admin/conversations/${randomUUID()}/messages/${randomUUID()}/reaction`, actor: 'anonymous', status: 401, body: () => ({ reaction: '👍' }) },
    { label: 'inbox reaction: student', method: 'put', path: () => `/api/admin/conversations/${randomUUID()}/messages/${randomUUID()}/reaction`, actor: 'student', status: 403, body: () => ({ reaction: '👍' }) },
    { label: 'inbox reaction: admin (unknown ids are a silent no-op)', method: 'put', path: () => `/api/admin/conversations/${randomUUID()}/messages/${randomUUID()}/reaction`, actor: 'admin', status: 204, body: () => ({ reaction: '👍' }) },
    { label: 'inbox reaction: admin cannot invent an emoji', method: 'put', path: () => `/api/admin/conversations/${randomUUID()}/messages/${randomUUID()}/reaction`, actor: 'admin', status: 400, body: () => ({ reaction: '🍆' }) },
    { label: 'inbox status: anonymous', method: 'patch', path: () => `/api/admin/conversations/${randomUUID()}/status`, actor: 'anonymous', status: 401, body: () => ({ status: 'closed' }) },
    { label: 'inbox status: student', method: 'patch', path: () => `/api/admin/conversations/${randomUUID()}/status`, actor: 'student', status: 403, body: () => ({ status: 'closed' }) },
    /*
     * Attachments carry `conversation:reply` to WRITE and `conversation:read`
     * to fetch, matching the two halves of the screen rather than
     * `media:write`. Attaching a file is a stronger form of putting words on a
     * student's screen, not a weaker one: a role trusted to answer is trusted
     * to attach, and a role that is not must not reach it through the media
     * permission instead.
     */
    { label: 'inbox attach: anonymous', method: 'post', path: () => '/api/admin/conversations/attachments', actor: 'anonymous', status: 401 },
    { label: 'inbox attach: student', method: 'post', path: () => '/api/admin/conversations/attachments', actor: 'student', status: 403 },
    { label: 'inbox attachment fetch: anonymous', method: 'get', path: () => `/api/admin/conversations/${randomUUID()}/messages/${randomUUID()}/attachment`, actor: 'anonymous', status: 401 },
    { label: 'inbox attachment fetch: student', method: 'get', path: () => `/api/admin/conversations/${randomUUID()}/messages/${randomUUID()}/attachment`, actor: 'student', status: 403 },
    // An admin who may read every thread still gets nothing for ids that name
    // no message — ownership and existence are both in the WHERE.
    { label: 'inbox attachment fetch: admin, unknown ids', method: 'get', path: () => `/api/admin/conversations/${randomUUID()}/messages/${randomUUID()}/attachment`, actor: 'admin', status: 404 },

    /*
     * The VISITOR's copy of the same bytes. `@Public()`, because a guest with
     * only the `__Host-assistant` cookie owns a thread too — so the gate is
     * `ownerWhere` inside the query, not the auth guard.
     *
     * A signed-in STUDENT with no thread of that id is the important row: the
     * filter is `{ userId }` on the message's own conversation, so someone
     * else's attachment resolves to zero rows rather than to a file. Anonymous
     * is 403 rather than 404 — there is nothing to disclose either way, and
     * «you are not signed in» is the true answer.
     */
    { label: 'assistant attachment: anonymous with no cookie', method: 'get', path: () => `/api/assistant/conversations/${randomUUID()}/messages/${randomUUID()}/attachment`, actor: 'anonymous', status: 403 },
    { label: 'assistant attachment: another student’s thread', method: 'get', path: () => `/api/assistant/conversations/${randomUUID()}/messages/${randomUUID()}/attachment`, actor: 'student', status: 404 },

    // ── «ضغطت على لينك الواتساب» — the signal that stops the invitation ──
    //
    // `profile:write`, the permission a student already holds to write their
    // OWN profile: the id comes from the session and is never read from the
    // request, so there is no id to tamper with and no cross-student reach.
    { label: 'whatsapp opened: anonymous', method: 'post', path: () => '/api/profile/whatsapp-opened', actor: 'anonymous', status: 401 },
    { label: 'whatsapp opened: student (their own profile, idempotent)', method: 'post', path: () => '/api/profile/whatsapp-opened', actor: 'student', status: 204 },
    { label: 'whatsapp opened: admin also holds profile:write', method: 'post', path: () => '/api/profile/whatsapp-opened', actor: 'admin', status: 204 },

    // ── «رسايل م. أيمن»: the log of what the platform said in his name ──
    //
    // `outreach:read`, NOT `conversation:read` — reading what a student asked
    // and auditing what was sent under your name without you are different
    // authorities, so they are a different authorization question and get
    // their own rows. A student reaching any of these would be reading every
    // other student's messages.
    { label: 'outreach log: anonymous', method: 'get', path: () => '/api/admin/outreach', actor: 'anonymous', status: 401 },
    { label: 'outreach log: student', method: 'get', path: () => '/api/admin/outreach', actor: 'student', status: 403 },
    { label: 'outreach log: admin', method: 'get', path: () => '/api/admin/outreach', actor: 'admin', status: 200 },
    { label: 'outreach stats: student', method: 'get', path: () => '/api/admin/outreach/stats', actor: 'student', status: 403 },
    { label: 'outreach stats: admin', method: 'get', path: () => '/api/admin/outreach/stats', actor: 'admin', status: 200 },
    { label: 'outreach preview: anonymous', method: 'get', path: () => '/api/admin/outreach/preview', actor: 'anonymous', status: 401 },
    { label: 'outreach preview: student', method: 'get', path: () => '/api/admin/outreach/preview', actor: 'student', status: 403 },
    { label: 'outreach preview: admin', method: 'get', path: () => '/api/admin/outreach/preview', actor: 'admin', status: 200 },
    // «رسايل الواتساب التلقائية» — the card. `outreach:read` like the log.
    { label: 'auto outreach: anonymous', method: 'get', path: () => '/api/admin/outreach/auto', actor: 'anonymous', status: 401 },
    { label: 'auto outreach: student', method: 'get', path: () => '/api/admin/outreach/auto', actor: 'student', status: 403 },
    { label: 'auto outreach: admin', method: 'get', path: () => '/api/admin/outreach/auto', actor: 'admin', status: 200 },
    // «فتحت خطوة الدفع» — `payment:submit`, the student's own row only. An
    // unknown course is a 404 AFTER the gate: proof the permission check ran
    // and that an id that is not on sale writes nothing.
    {
      label: 'checkout intent: anonymous',
      method: 'post',
      path: () => '/api/checkout-intents',
      actor: 'anonymous',
      status: 401,
      body: () => ({ target: 'course', targetId: randomUUID() }),
    },
    {
      label: 'checkout intent: student, unknown course',
      method: 'post',
      path: () => '/api/checkout-intents',
      actor: 'student',
      status: 404,
      body: () => ({ target: 'course', targetId: randomUUID() }),
    },
    {
      label: 'checkout intent: student, someone else\'s order',
      method: 'post',
      path: () => '/api/checkout-intents',
      actor: 'student',
      status: 404,
      body: () => ({ target: 'book_order', targetId: randomUUID() }),
    },

    // ── التسويق: حملات واتساب. FOUR permissions across one controller
    // (`marketing:read` / `:write` / `:send` / `:device`), and the rows below
    // exercise every route — the two that can actually speak to the outside
    // world (`start`, and pairing the device) are the whole reason the split
    // exists, so they are covered at both `anonymous` and `student`. ──
    { label: 'marketing device: anonymous', method: 'get', path: () => '/api/admin/marketing/device', actor: 'anonymous', status: 401 },
    { label: 'marketing device: student', method: 'get', path: () => '/api/admin/marketing/device', actor: 'student', status: 403 },
    { label: 'marketing device: admin', method: 'get', path: () => '/api/admin/marketing/device', actor: 'admin', status: 200 },
    // «الإرسال في آخر ٢٤ ساعة» — reads the `whatsapp_sends` ledger, sends
    // nothing; `marketing:read` like the device status beside it. The admin
    // row is meaningful: it answers 200 with a disabled device, from the DB.
    { label: 'marketing device health: anonymous', method: 'get', path: () => '/api/admin/marketing/device/health', actor: 'anonymous', status: 401 },
    { label: 'marketing device health: student', method: 'get', path: () => '/api/admin/marketing/device/health', actor: 'student', status: 403 },
    { label: 'marketing device health: admin', method: 'get', path: () => '/api/admin/marketing/device/health', actor: 'admin', status: 200 },
    { label: 'marketing device link: anonymous', method: 'post', path: () => '/api/admin/marketing/device/link', actor: 'anonymous', status: 401 },
    { label: 'marketing device link: student', method: 'post', path: () => '/api/admin/marketing/device/link', actor: 'student', status: 403 },
    { label: 'marketing device unlink: anonymous', method: 'post', path: () => '/api/admin/marketing/device/unlink', actor: 'anonymous', status: 401 },
    { label: 'marketing device unlink: student', method: 'post', path: () => '/api/admin/marketing/device/unlink', actor: 'student', status: 403 },

    // «رسالة تجربة» — `marketing:send`, the same authority as starting a
    // campaign, because it puts a real message on a real phone. The receipt
    // read beside it is `marketing:read`: it sends nothing.
    { label: 'marketing test-send: anonymous', method: 'post', path: () => '/api/admin/marketing/device/test-send', actor: 'anonymous', status: 401, body: () => ({ phone: '+201000000000' }) },
    { label: 'marketing test-send: student', method: 'post', path: () => '/api/admin/marketing/device/test-send', actor: 'student', status: 403, body: () => ({ phone: '+201000000000' }) },
    { label: 'marketing test-send receipt: anonymous', method: 'get', path: () => '/api/admin/marketing/device/test-send/ABC123', actor: 'anonymous', status: 401 },
    { label: 'marketing test-send receipt: student', method: 'get', path: () => '/api/admin/marketing/device/test-send/ABC123', actor: 'student', status: 403 },

    // «احفظهم في واتساب» — reading is `marketing:read`; starting and stopping
    // are `marketing:device`, since a run writes into the linked number's own
    // account. Behind `whatsapp.contacts`, open here because the fixture runs
    // as Ayman's stack. No admin `start` row: with no sidecar configured it
    // answers 409 by design, and it must never reach a real device from a test.
    { label: 'wa-contacts status: anonymous', method: 'get', path: () => '/api/admin/marketing/wa-contacts', actor: 'anonymous', status: 401 },
    { label: 'wa-contacts status: student', method: 'get', path: () => '/api/admin/marketing/wa-contacts', actor: 'student', status: 403 },
    { label: 'wa-contacts status: admin', method: 'get', path: () => '/api/admin/marketing/wa-contacts', actor: 'admin', status: 200 },
    { label: 'wa-contacts start: anonymous', method: 'post', path: () => '/api/admin/marketing/wa-contacts/start', actor: 'anonymous', status: 401, body: () => ({ limit: 5 }) },
    { label: 'wa-contacts start: student', method: 'post', path: () => '/api/admin/marketing/wa-contacts/start', actor: 'student', status: 403, body: () => ({ limit: 5 }) },
    { label: 'wa-contacts pause: anonymous', method: 'post', path: () => '/api/admin/marketing/wa-contacts/pause', actor: 'anonymous', status: 401 },
    { label: 'wa-contacts pause: student', method: 'post', path: () => '/api/admin/marketing/wa-contacts/pause', actor: 'student', status: 403 },

    { label: 'marketing opt-outs: anonymous', method: 'get', path: () => '/api/admin/marketing/opt-outs', actor: 'anonymous', status: 401 },
    { label: 'marketing opt-outs: student', method: 'get', path: () => '/api/admin/marketing/opt-outs', actor: 'student', status: 403 },
    { label: 'marketing opt-outs: admin', method: 'get', path: () => '/api/admin/marketing/opt-outs', actor: 'admin', status: 200 },
    { label: 'marketing opt-out add: student', method: 'post', path: () => '/api/admin/marketing/opt-outs', actor: 'student', status: 403 },
    { label: 'marketing opt-out remove: student', method: 'delete', path: () => '/api/admin/marketing/opt-outs/%2B201000000000', actor: 'student', status: 403 },

    { label: 'marketing audience preview: anonymous', method: 'post', path: () => '/api/admin/marketing/audience-preview', actor: 'anonymous', status: 401 },
    { label: 'marketing audience preview: student', method: 'post', path: () => '/api/admin/marketing/audience-preview', actor: 'student', status: 403 },

    { label: 'marketing campaigns: anonymous', method: 'get', path: () => '/api/admin/marketing/campaigns', actor: 'anonymous', status: 401 },
    { label: 'marketing campaigns: student', method: 'get', path: () => '/api/admin/marketing/campaigns', actor: 'student', status: 403 },
    { label: 'marketing campaigns: admin', method: 'get', path: () => '/api/admin/marketing/campaigns', actor: 'admin', status: 200 },
    { label: 'marketing campaign create: anonymous', method: 'post', path: () => '/api/admin/marketing/campaigns', actor: 'anonymous', status: 401 },
    { label: 'marketing campaign create: student', method: 'post', path: () => '/api/admin/marketing/campaigns', actor: 'student', status: 403 },
    /*
      «كود خصم لكل يوم» — a body carrying `dailyCoupon` also needs
      `payment:review` (the controller checks it on top of the guard; the
      staff-without-it case is `marketing.controller.coupon-permission.spec`).
      The admin row proves it passes authorization: the course id is absent,
      so the service answers 400, not 403.
    */
    { label: 'marketing campaign create with daily coupon: anonymous', method: 'post', path: () => '/api/admin/marketing/campaigns', actor: 'anonymous', status: 401, body: () => dailyCouponCampaign() },
    { label: 'marketing campaign create with daily coupon: student', method: 'post', path: () => '/api/admin/marketing/campaigns', actor: 'student', status: 403, body: () => dailyCouponCampaign() },
    { label: 'marketing campaign create with daily coupon: admin', method: 'post', path: () => '/api/admin/marketing/campaigns', actor: 'admin', status: 400, body: () => dailyCouponCampaign() },
    { label: 'marketing campaign detail: anonymous', method: 'get', path: () => `/api/admin/marketing/campaigns/${MISSING_UUID}`, actor: 'anonymous', status: 401 },
    { label: 'marketing campaign detail: student', method: 'get', path: () => `/api/admin/marketing/campaigns/${MISSING_UUID}`, actor: 'student', status: 403 },
    // 404, not 200: the id is deliberately one that does not exist. What this
    // row asserts is that an admin gets PAST the guard — a 403 here would be
    // the regression, and a fixture campaign would add a write to this file
    // for no authorization dimension it does not already cover.
    { label: 'marketing campaign detail: admin', method: 'get', path: () => `/api/admin/marketing/campaigns/${MISSING_UUID}`, actor: 'admin', status: 404 },
    { label: 'marketing campaign recipients: student', method: 'get', path: () => `/api/admin/marketing/campaigns/${MISSING_UUID}/recipients`, actor: 'student', status: 403 },
    { label: 'marketing campaign recipients: admin', method: 'get', path: () => `/api/admin/marketing/campaigns/${MISSING_UUID}/recipients`, actor: 'admin', status: 200 },
    { label: 'marketing campaign patch: student', method: 'patch', path: () => `/api/admin/marketing/campaigns/${MISSING_UUID}`, actor: 'student', status: 403 },
    { label: 'marketing campaign start: anonymous', method: 'post', path: () => `/api/admin/marketing/campaigns/${MISSING_UUID}/start`, actor: 'anonymous', status: 401 },
    { label: 'marketing campaign start: student', method: 'post', path: () => `/api/admin/marketing/campaigns/${MISSING_UUID}/start`, actor: 'student', status: 403 },
    { label: 'marketing campaign pause: student', method: 'post', path: () => `/api/admin/marketing/campaigns/${MISSING_UUID}/pause`, actor: 'student', status: 403 },
    { label: 'marketing campaign cancel: student', method: 'post', path: () => `/api/admin/marketing/campaigns/${MISSING_UUID}/cancel`, actor: 'student', status: 403 },
    { label: 'marketing campaign delete: anonymous', method: 'delete', path: () => `/api/admin/marketing/campaigns/${MISSING_UUID}`, actor: 'anonymous', status: 401 },
    { label: 'marketing campaign delete: student', method: 'delete', path: () => `/api/admin/marketing/campaigns/${MISSING_UUID}`, actor: 'student', status: 403 },

    // ── «الرد الآلي»: the WhatsApp bot, «المهتمين» and the WhatsApp inbox.
    // The campaigns' own permission split — read / write / send (a typed
    // reply leaves the instructor's number, like starting a campaign) — and
    // the `whatsapp.bot` entitlement, which is on here because the matrix
    // runs as Ayman's stack (see the `FeatureGuard` note in the fixture).
    { label: 'wa-bot settings: anonymous', method: 'get', path: () => '/api/admin/wa-bot/settings', actor: 'anonymous', status: 401 },
    { label: 'wa-bot settings: student', method: 'get', path: () => '/api/admin/wa-bot/settings', actor: 'student', status: 403 },
    { label: 'wa-bot settings: admin', method: 'get', path: () => '/api/admin/wa-bot/settings', actor: 'admin', status: 200 },
    { label: 'wa-bot settings save: anonymous', method: 'put', path: () => '/api/admin/wa-bot/settings', actor: 'anonymous', status: 401 },
    { label: 'wa-bot settings save: student', method: 'put', path: () => '/api/admin/wa-bot/settings', actor: 'student', status: 403 },
    { label: 'wa-bot answers: anonymous', method: 'get', path: () => '/api/admin/wa-bot/answers', actor: 'anonymous', status: 401 },
    { label: 'wa-bot answers: student', method: 'get', path: () => '/api/admin/wa-bot/answers', actor: 'student', status: 403 },
    { label: 'wa-bot answers: admin', method: 'get', path: () => '/api/admin/wa-bot/answers', actor: 'admin', status: 200 },
    { label: 'wa-bot answer create: anonymous', method: 'post', path: () => '/api/admin/wa-bot/answers', actor: 'anonymous', status: 401 },
    { label: 'wa-bot answer create: student', method: 'post', path: () => '/api/admin/wa-bot/answers', actor: 'student', status: 403 },
    { label: 'wa-bot answer update: anonymous', method: 'put', path: () => '/api/admin/wa-bot/answers/price', actor: 'anonymous', status: 401 },
    { label: 'wa-bot answer update: student', method: 'put', path: () => '/api/admin/wa-bot/answers/price', actor: 'student', status: 403 },
    { label: 'wa-bot answer reset: anonymous', method: 'delete', path: () => '/api/admin/wa-bot/answers/price', actor: 'anonymous', status: 401 },
    { label: 'wa-bot answer reset: student', method: 'delete', path: () => '/api/admin/wa-bot/answers/price', actor: 'student', status: 403 },
    { label: 'wa-bot preview: anonymous', method: 'post', path: () => '/api/admin/wa-bot/preview', actor: 'anonymous', status: 401 },
    { label: 'wa-bot preview: student', method: 'post', path: () => '/api/admin/wa-bot/preview', actor: 'student', status: 403 },
    { label: 'wa-bot leads: anonymous', method: 'get', path: () => '/api/admin/wa-bot/leads', actor: 'anonymous', status: 401 },
    { label: 'wa-bot leads: student', method: 'get', path: () => '/api/admin/wa-bot/leads', actor: 'student', status: 403 },
    { label: 'wa-bot leads: admin', method: 'get', path: () => '/api/admin/wa-bot/leads', actor: 'admin', status: 200 },
    { label: 'wa-bot leads csv: anonymous', method: 'get', path: () => '/api/admin/wa-bot/leads.csv', actor: 'anonymous', status: 401 },
    { label: 'wa-bot leads csv: student', method: 'get', path: () => '/api/admin/wa-bot/leads.csv', actor: 'student', status: 403 },
    { label: 'wa-bot leads csv: admin', method: 'get', path: () => '/api/admin/wa-bot/leads.csv', actor: 'admin', status: 200 },
    { label: 'wa-bot lead patch: anonymous', method: 'patch', path: () => `/api/admin/wa-bot/leads/${MISSING_UUID}`, actor: 'anonymous', status: 401 },
    { label: 'wa-bot lead patch: student', method: 'patch', path: () => `/api/admin/wa-bot/leads/${MISSING_UUID}`, actor: 'student', status: 403 },
    { label: 'wa-bot chats: anonymous', method: 'get', path: () => '/api/admin/wa-bot/chats', actor: 'anonymous', status: 401 },
    { label: 'wa-bot chats: student', method: 'get', path: () => '/api/admin/wa-bot/chats', actor: 'student', status: 403 },
    { label: 'wa-bot chats: admin', method: 'get', path: () => '/api/admin/wa-bot/chats', actor: 'admin', status: 200 },
    { label: 'wa-bot student chat: anonymous', method: 'get', path: () => '/api/admin/wa-bot/students/missing-user/chat', actor: 'anonymous', status: 401 },
    { label: 'wa-bot student chat: student', method: 'get', path: () => '/api/admin/wa-bot/students/missing-user/chat', actor: 'student', status: 403 },
    { label: 'wa-bot student chat: admin', method: 'get', path: () => '/api/admin/wa-bot/students/missing-user/chat', actor: 'admin', status: 200 },
    { label: 'wa-bot chat: anonymous', method: 'get', path: () => `/api/admin/wa-bot/chats/${MISSING_UUID}`, actor: 'anonymous', status: 401 },
    { label: 'wa-bot chat: student', method: 'get', path: () => `/api/admin/wa-bot/chats/${MISSING_UUID}`, actor: 'student', status: 403 },
    { label: 'wa-bot chat: admin', method: 'get', path: () => `/api/admin/wa-bot/chats/${MISSING_UUID}`, actor: 'admin', status: 404 },
    { label: 'wa-bot chat reply: anonymous', method: 'post', path: () => `/api/admin/wa-bot/chats/${MISSING_UUID}/reply`, actor: 'anonymous', status: 401 },
    { label: 'wa-bot chat reply: student', method: 'post', path: () => `/api/admin/wa-bot/chats/${MISSING_UUID}/reply`, actor: 'student', status: 403 },
    { label: 'wa-bot chat patch: anonymous', method: 'patch', path: () => `/api/admin/wa-bot/chats/${MISSING_UUID}`, actor: 'anonymous', status: 401 },
    { label: 'wa-bot chat patch: student', method: 'patch', path: () => `/api/admin/wa-bot/chats/${MISSING_UUID}`, actor: 'student', status: 403 },

    // ── «/admin/broadcast»: the instructor's own words, sent on purpose —
    // deliberately `conversation:reply`, not `outreach:read` (see the
    // controller's own header for why this is a separate screen from the
    // read-only log above it, and the same permission `AdminInboxController`
    // guards its own reply route with).
    { label: 'broadcast recipient count: anonymous', method: 'get', path: () => '/api/admin/broadcast/recipient-count?type=all', actor: 'anonymous', status: 401 },
    { label: 'broadcast recipient count: student', method: 'get', path: () => '/api/admin/broadcast/recipient-count?type=all', actor: 'student', status: 403 },
    { label: 'broadcast recipient count: admin', method: 'get', path: () => '/api/admin/broadcast/recipient-count?type=all', actor: 'admin', status: 200 },
    { label: 'broadcast send: anonymous', method: 'post', path: () => '/api/admin/broadcast', actor: 'anonymous', status: 401, body: () => ({ body: 'أهلاً', target: { type: 'all' } }) },
    { label: 'broadcast send: student', method: 'post', path: () => '/api/admin/broadcast', actor: 'student', status: 403, body: () => ({ body: 'أهلاً', target: { type: 'all' } }) },

    // ── «/admin/follow-up»: who stopped, who never started.
    //
    // TWO permissions across one controller, which is the thing worth
    // asserting here rather than trusting: reading the queue is `student:read`
    // (the rows are students and their progress, and each links to a record
    // that same permission opens), and sending is `conversation:reply` — the
    // authority `AdminInboxController` and `AdminBroadcastController` already
    // use for putting words on a student's screen. A role holding only the
    // first must get the list and be refused the send.
    { label: 'follow-up list: anonymous', method: 'get', path: () => '/api/admin/follow-up', actor: 'anonymous', status: 401 },
    { label: 'follow-up list: student', method: 'get', path: () => '/api/admin/follow-up', actor: 'student', status: 403 },
    { label: 'follow-up list: admin', method: 'get', path: () => '/api/admin/follow-up', actor: 'admin', status: 200 },
    { label: 'follow-up idle list: anonymous', method: 'get', path: () => '/api/admin/follow-up/idle', actor: 'anonymous', status: 401 },
    { label: 'follow-up idle list: student', method: 'get', path: () => '/api/admin/follow-up/idle', actor: 'student', status: 403 },
    { label: 'follow-up idle list: admin', method: 'get', path: () => '/api/admin/follow-up/idle', actor: 'admin', status: 200 },
    { label: 'follow-up send: anonymous', method: 'post', path: () => '/api/admin/follow-up/send', actor: 'anonymous', status: 401, body: () => ({ userId: 'nobody', courseId: MISSING_UUID, window: 2 }) },
    { label: 'follow-up send: student', method: 'post', path: () => '/api/admin/follow-up/send', actor: 'student', status: 403, body: () => ({ userId: 'nobody', courseId: MISSING_UUID, window: 2 }) },
    /*
     * 2xx with every count at zero, NOT 404 — a student who is no longer in
     * the selection is the good outcome this route reports rather than an
     * error (see the controller). `MISSING_UUID` guarantees an empty
     * selection, so this row asserts that shape as well as the permission.
     *
     * 201 rather than 200 because it is a POST and nothing here overrides
     * Nest's default, exactly like every other write in this file.
     */
    { label: 'follow-up send: admin', method: 'post', path: () => '/api/admin/follow-up/send', actor: 'admin', status: 201, body: () => ({ userId: 'nobody', courseId: MISSING_UUID, window: 2 }) },
    { label: 'follow-up send-all: anonymous', method: 'post', path: () => '/api/admin/follow-up/send-all', actor: 'anonymous', status: 401, body: () => ({ courseId: MISSING_UUID, window: 2 }) },
    { label: 'follow-up send-all: student', method: 'post', path: () => '/api/admin/follow-up/send-all', actor: 'student', status: 403, body: () => ({ courseId: MISSING_UUID, window: 2 }) },
    { label: 'subscribe nudge send: anonymous', method: 'post', path: () => '/api/admin/follow-up/subscribe/send', actor: 'anonymous', status: 401, body: () => ({ userId: 'nobody' }) },
    { label: 'subscribe nudge send: student', method: 'post', path: () => '/api/admin/follow-up/subscribe/send', actor: 'student', status: 403, body: () => ({ userId: 'nobody' }) },
    { label: 'subscribe nudge send: admin', method: 'post', path: () => '/api/admin/follow-up/subscribe/send', actor: 'admin', status: 201, body: () => ({ userId: 'nobody' }) },
    { label: 'subscribe nudge send-all: anonymous', method: 'post', path: () => '/api/admin/follow-up/subscribe/send-all', actor: 'anonymous', status: 401, body: () => ({ reason: 'never' }) },
    { label: 'subscribe nudge send-all: student', method: 'post', path: () => '/api/admin/follow-up/subscribe/send-all', actor: 'student', status: 403, body: () => ({ reason: 'never' }) },

    // ── Content admin: course/section/lesson — admin-only CRUD, no per-
    // resource ownership dimension (any admin may touch any course). ──
    { label: 'admin courses list: anonymous', method: 'get', path: () => '/api/admin/courses', actor: 'anonymous', status: 401 },
    { label: 'admin courses list: student', method: 'get', path: () => '/api/admin/courses', actor: 'student', status: 403 },
    { label: 'admin courses list: admin', method: 'get', path: () => '/api/admin/courses', actor: 'admin', status: 200 },
    { label: 'admin course detail: student', method: 'get', path: () => `/api/admin/courses/${courseId}`, actor: 'student', status: 403 },
    { label: 'admin course detail: admin', method: 'get', path: () => `/api/admin/courses/${courseId}`, actor: 'admin', status: 200 },
    { label: 'admin course create: anonymous', method: 'post', path: () => '/api/admin/courses', actor: 'anonymous', status: 401 },
    { label: 'admin course create: student', method: 'post', path: () => '/api/admin/courses', actor: 'student', status: 403 },
    { label: 'admin course update: student', method: 'patch', path: () => `/api/admin/courses/${scratchCourseId}`, actor: 'student', status: 403 },
    { label: 'admin course status: student', method: 'patch', path: () => `/api/admin/courses/${scratchCourseId}/status`, actor: 'student', status: 403 },
    // The one-press cascade carries the same `course:publish` as `:id/status`:
    // it reaches further down the tree, not onto looser terms.
    { label: 'admin course publish-all: anonymous', method: 'post', path: () => `/api/admin/courses/${scratchCourseId}/publish-all`, actor: 'anonymous', status: 401 },
    { label: 'admin course publish-all: student', method: 'post', path: () => `/api/admin/courses/${scratchCourseId}/publish-all`, actor: 'student', status: 403 },
    // Reading the course's video health is `course:read-admin`, same as reading
    // the course itself — it writes nothing.
    { label: 'admin course video-check: anonymous', method: 'get', path: () => `/api/admin/courses/${scratchCourseId}/video-check`, actor: 'anonymous', status: 401 },
    { label: 'admin course video-check: student', method: 'get', path: () => `/api/admin/courses/${scratchCourseId}/video-check`, actor: 'student', status: 403 },
    { label: 'admin course delete: anonymous', method: 'delete', path: () => `/api/admin/courses/${scratchCourseId}`, actor: 'anonymous', status: 401 },
    { label: 'admin course delete: student', method: 'delete', path: () => `/api/admin/courses/${scratchCourseId}`, actor: 'student', status: 403 },

    { label: 'admin section reorder: anonymous', method: 'patch', path: () => `/api/admin/courses/${scratchCourseId}/sections/order`, actor: 'anonymous', status: 401 },
    { label: 'admin section reorder: student', method: 'patch', path: () => `/api/admin/courses/${scratchCourseId}/sections/order`, actor: 'student', status: 403 },
    { label: 'admin section create: anonymous', method: 'post', path: () => `/api/admin/courses/${scratchCourseId}/sections`, actor: 'anonymous', status: 401 },
    { label: 'admin section create: student', method: 'post', path: () => `/api/admin/courses/${scratchCourseId}/sections`, actor: 'student', status: 403 },
    {
      label: 'admin section create: admin',
      method: 'post',
      path: () => `/api/admin/courses/${scratchCourseId}/sections`,
      actor: 'admin',
      status: 201,
      body: () => ({ title: 'قسم من المصفوفة', summary: null, isPublished: false }),
    },
    { label: 'admin section update: student', method: 'patch', path: () => `/api/admin/sections/${scratchSectionId}`, actor: 'student', status: 403 },
    { label: 'admin section delete: anonymous', method: 'delete', path: () => `/api/admin/sections/${scratchSectionId}`, actor: 'anonymous', status: 401 },
    { label: 'admin section delete: student', method: 'delete', path: () => `/api/admin/sections/${scratchSectionId}`, actor: 'student', status: 403 },

    // الترم الأول / الترم الثاني — `section:write` throughout, same authority
    // as the sections it groups (see `TermController`'s own doc).
    { label: 'admin term list: anonymous', method: 'get', path: () => `/api/admin/courses/${scratchCourseId}/terms`, actor: 'anonymous', status: 401 },
    { label: 'admin term list: student', method: 'get', path: () => `/api/admin/courses/${scratchCourseId}/terms`, actor: 'student', status: 403 },
    { label: 'admin term list: admin', method: 'get', path: () => `/api/admin/courses/${scratchCourseId}/terms`, actor: 'admin', status: 200 },
    { label: 'admin term create: anonymous', method: 'post', path: () => `/api/admin/courses/${scratchCourseId}/terms`, actor: 'anonymous', status: 401 },
    { label: 'admin term create: student', method: 'post', path: () => `/api/admin/courses/${scratchCourseId}/terms`, actor: 'student', status: 403 },
    {
      label: 'admin term create: admin',
      method: 'post',
      path: () => `/api/admin/courses/${scratchCourseId}/terms`,
      actor: 'admin',
      status: 201,
      body: () => ({ title: 'ترم من المصفوفة', priceCents: null }),
    },
    // MISSING_UUID rows: the dimension under test is who gets PAST the guard —
    // a 404 for the admin proves that as well as a 200 would, same convention
    // as `assistant question context` above.
    { label: 'admin term update: anonymous', method: 'patch', path: () => `/api/admin/terms/${MISSING_UUID}`, actor: 'anonymous', status: 401, body: () => ({ title: 'ترم' }) },
    { label: 'admin term update: student', method: 'patch', path: () => `/api/admin/terms/${MISSING_UUID}`, actor: 'student', status: 403, body: () => ({ title: 'ترم' }) },
    { label: 'admin term update: admin, unknown term', method: 'patch', path: () => `/api/admin/terms/${MISSING_UUID}`, actor: 'admin', status: 404, body: () => ({ title: 'ترم' }) },
    // The open/close switch — its own route, its own permission check (see
    // `TermService.setOpen`'s own doc for why it is not folded into the PATCH
    // above).
    { label: 'admin term open/close: anonymous', method: 'patch', path: () => `/api/admin/terms/${MISSING_UUID}/open`, actor: 'anonymous', status: 401, body: () => ({ isOpen: false }) },
    { label: 'admin term open/close: student', method: 'patch', path: () => `/api/admin/terms/${MISSING_UUID}/open`, actor: 'student', status: 403, body: () => ({ isOpen: false }) },
    { label: 'admin term open/close: admin, unknown term', method: 'patch', path: () => `/api/admin/terms/${MISSING_UUID}/open`, actor: 'admin', status: 404, body: () => ({ isOpen: false }) },

    // «شهور المنهج» — `section:write` throughout, the same authority as the
    // terms above and for the same stated reason (see `CourseMonthController`).
    // Note there is no `…/open` route to cover: a month's `isOpen` rides the
    // PATCH, because closing one revokes nothing.
    { label: 'admin month list: anonymous', method: 'get', path: () => `/api/admin/courses/${scratchCourseId}/months`, actor: 'anonymous', status: 401 },
    { label: 'admin month list: student', method: 'get', path: () => `/api/admin/courses/${scratchCourseId}/months`, actor: 'student', status: 403 },
    { label: 'admin month list: admin', method: 'get', path: () => `/api/admin/courses/${scratchCourseId}/months`, actor: 'admin', status: 200 },
    { label: 'admin month create: anonymous', method: 'post', path: () => `/api/admin/courses/${scratchCourseId}/months`, actor: 'anonymous', status: 401 },
    { label: 'admin month create: student', method: 'post', path: () => `/api/admin/courses/${scratchCourseId}/months`, actor: 'student', status: 403 },
    {
      /*
       * `isOpen: false` deliberately. The open switch refuses with a 409 while
       * the course still has a published lecture carrying no month, and the
       * scratch course has exactly one — so `isOpen: true` here would assert
       * 201 against a row that is CORRECTLY a conflict, and the failure would
       * read as an authorization regression. The untagged guard is proved in
       * `course-month.service.spec.ts`, where it is the subject.
       */
      label: 'admin month create: admin',
      method: 'post',
      path: () => `/api/admin/courses/${scratchCourseId}/months`,
      actor: 'admin',
      status: 201,
      body: () => ({ monthIndex: 1, title: 'شهر من المصفوفة', isOpen: false, startsOn: null }),
    },
    // MISSING_UUID rows, same convention as the terms above: the dimension
    // under test is who gets PAST the guard, and a 404 for the admin proves it.
    // «حط كل المحاضرات في الشهر ده». The admin row names a month that does not
    // exist, so it 404s — the matrix asserts who may reach the route, not what
    // a real adoption does.
    { label: 'admin month adopt untagged: anonymous', method: 'post', path: () => `/api/admin/courses/${scratchCourseId}/months/${MISSING_UUID}/adopt-untagged`, actor: 'anonymous', status: 401 },
    { label: 'admin month adopt untagged: student', method: 'post', path: () => `/api/admin/courses/${scratchCourseId}/months/${MISSING_UUID}/adopt-untagged`, actor: 'student', status: 403 },
    { label: 'admin month adopt untagged: admin, unknown month', method: 'post', path: () => `/api/admin/courses/${scratchCourseId}/months/${MISSING_UUID}/adopt-untagged`, actor: 'admin', status: 404 },
    // «كمّل الشهور لحد شهر ١٠». The admin row names a course that does not
    // exist, so it 404s — on the scratch course it would WRITE nine months, and
    // whether it did would depend on the row above having run first.
    { label: 'admin month fill: anonymous', method: 'post', path: () => `/api/admin/courses/${scratchCourseId}/months/fill`, actor: 'anonymous', status: 401, body: () => ({ upTo: 10 }) },
    { label: 'admin month fill: student', method: 'post', path: () => `/api/admin/courses/${scratchCourseId}/months/fill`, actor: 'student', status: 403, body: () => ({ upTo: 10 }) },
    { label: 'admin month fill: admin, unknown course', method: 'post', path: () => `/api/admin/courses/${MISSING_UUID}/months/fill`, actor: 'admin', status: 404, body: () => ({ upTo: 10 }) },
    // «افتح الشهر ده للمشتركين الحاليين». `dryRun` defaults true, so nothing is
    // written even on the admin row — and the month is unknown, so it 404s
    // before it would have counted anybody.
    { label: 'admin month open for subscribers: anonymous', method: 'post', path: () => `/api/admin/courses/${scratchCourseId}/months/open-for-subscribers`, actor: 'anonymous', status: 401, body: () => ({ monthId: MISSING_UUID }) },
    { label: 'admin month open for subscribers: student', method: 'post', path: () => `/api/admin/courses/${scratchCourseId}/months/open-for-subscribers`, actor: 'student', status: 403, body: () => ({ monthId: MISSING_UUID }) },
    { label: 'admin month open for subscribers: admin, unknown month', method: 'post', path: () => `/api/admin/courses/${scratchCourseId}/months/open-for-subscribers`, actor: 'admin', status: 404, body: () => ({ monthId: MISSING_UUID }) },
    { label: 'admin month update: anonymous', method: 'patch', path: () => `/api/admin/courses/${scratchCourseId}/months/${MISSING_UUID}`, actor: 'anonymous', status: 401, body: () => ({ title: 'شهر' }) },
    { label: 'admin month update: student', method: 'patch', path: () => `/api/admin/courses/${scratchCourseId}/months/${MISSING_UUID}`, actor: 'student', status: 403, body: () => ({ title: 'شهر' }) },
    { label: 'admin month update: admin, unknown month', method: 'patch', path: () => `/api/admin/courses/${scratchCourseId}/months/${MISSING_UUID}`, actor: 'admin', status: 404, body: () => ({ title: 'شهر' }) },
    { label: 'admin month delete: anonymous', method: 'delete', path: () => `/api/admin/courses/${scratchCourseId}/months/${MISSING_UUID}`, actor: 'anonymous', status: 401 },
    { label: 'admin month delete: student', method: 'delete', path: () => `/api/admin/courses/${scratchCourseId}/months/${MISSING_UUID}`, actor: 'student', status: 403 },
    { label: 'admin month delete: admin, unknown month', method: 'delete', path: () => `/api/admin/courses/${scratchCourseId}/months/${MISSING_UUID}`, actor: 'admin', status: 404 },
    // A LESSON path on the months controller — see its own doc for why. The
    // admin row sends the empty set, which is «شيل الشهور من المحاضرة دي»: a
    // legal, idempotent write that needs no month to exist first.
    { label: 'admin lesson months: anonymous', method: 'put', path: () => `/api/admin/lessons/${scratchLessonId}/months`, actor: 'anonymous', status: 401, body: () => ({ primaryMonthId: null, extraMonthIds: [] }) },
    { label: 'admin lesson months: student', method: 'put', path: () => `/api/admin/lessons/${scratchLessonId}/months`, actor: 'student', status: 403, body: () => ({ primaryMonthId: null, extraMonthIds: [] }) },
    { label: 'admin lesson months: admin', method: 'put', path: () => `/api/admin/lessons/${scratchLessonId}/months`, actor: 'admin', status: 200, body: () => ({ primaryMonthId: null, extraMonthIds: [] }) },

    { label: 'admin lesson reorder: student', method: 'patch', path: () => `/api/admin/sections/${scratchSectionId}/lessons/order`, actor: 'student', status: 403 },
    { label: 'admin lesson create: anonymous', method: 'post', path: () => `/api/admin/sections/${scratchSectionId}/lessons`, actor: 'anonymous', status: 401 },
    { label: 'admin lesson create: student', method: 'post', path: () => `/api/admin/sections/${scratchSectionId}/lessons`, actor: 'student', status: 403 },
    {
      label: 'admin lesson create: admin',
      method: 'post',
      path: () => `/api/admin/sections/${scratchSectionId}/lessons`,
      actor: 'admin',
      status: 201,
      body: () => ({
        title: 'درس من المصفوفة',
        kind: 'text',
        isPublished: false,
        isFreePreview: false,
        estimatedSeconds: 0,
        completionMode: 'manual',
        completionMinViewSeconds: null,
        completionPassGrade: null,
      }),
    },
    { label: 'admin lesson update: student', method: 'patch', path: () => `/api/admin/lessons/${scratchLessonId}`, actor: 'student', status: 403 },
    { label: 'admin lesson delete: anonymous', method: 'delete', path: () => `/api/admin/lessons/${scratchLessonId}`, actor: 'anonymous', status: 401 },
    { label: 'admin lesson delete: student', method: 'delete', path: () => `/api/admin/lessons/${scratchLessonId}`, actor: 'student', status: 403 },
    { label: 'admin lesson video put: student', method: 'put', path: () => `/api/admin/lessons/${scratchLessonId}/video`, actor: 'student', status: 403 },
    // The duration probe. An endpoint that FETCHES a URL on request is a proxy
    // however narrow its allowlist, so the three rows below are the point of
    // it being behind `lesson:write` at all. The admin row carries no `url` on
    // purpose: 400 proves the guard let them reach the handler, and no query
    // string means the rendered path still matches the registered route (this
    // matrix compares path SEGMENTS) and no request leaves CI for YouTube.
    { label: 'admin lesson video duration: anonymous', method: 'get', path: () => `/api/admin/lessons/video-duration`, actor: 'anonymous', status: 401 },
    { label: 'admin lesson video duration: student', method: 'get', path: () => `/api/admin/lessons/video-duration`, actor: 'student', status: 403 },
    { label: 'admin lesson video duration: admin', method: 'get', path: () => `/api/admin/lessons/video-duration`, actor: 'admin', status: 400 },
    { label: 'admin lesson video delete: student', method: 'delete', path: () => `/api/admin/lessons/${scratchLessonId}/video`, actor: 'student', status: 403 },
    // «حاول تاني» on the mirror. Same permission as replacing the video, and
    // for the same reason — but it is a POST that costs the platform a
    // gigabyte of transfer and a worker slot, so an unauthenticated or
    // student caller reaching it would be a free denial of service on the one
    // queue that keeps ministry-tablet students able to watch anything.
    { label: 'admin lesson video remirror: anonymous', method: 'post', path: () => `/api/admin/lessons/${scratchLessonId}/video/mirror`, actor: 'anonymous', status: 401, body: () => ({}) },
    { label: 'admin lesson video remirror: student', method: 'post', path: () => `/api/admin/lessons/${scratchLessonId}/video/mirror`, actor: 'student', status: 403, body: () => ({}) },
    // «الرفع المباشر». These four sign, seal, cancel and report on an upload
    // that goes straight to the bucket — so an unauthenticated caller reaching
    // any of them would be handed WRITE credentials for our object storage.
    { label: 'admin lesson video upload start: anonymous', method: 'post', path: () => `/api/admin/lessons/${scratchLessonId}/video/upload`, actor: 'anonymous', status: 401, body: () => ({ fileName: 'a.mp4', sizeBytes: 1024, contentType: 'video/mp4' }) },
    { label: 'admin lesson video upload start: student', method: 'post', path: () => `/api/admin/lessons/${scratchLessonId}/video/upload`, actor: 'student', status: 403, body: () => ({ fileName: 'a.mp4', sizeBytes: 1024, contentType: 'video/mp4' }) },
    { label: 'admin lesson video upload complete: anonymous', method: 'post', path: () => `/api/admin/lessons/${scratchLessonId}/video/upload/complete`, actor: 'anonymous', status: 401, body: () => ({ videoId: 'a'.repeat(32), uploadId: 'u', parts: [{ partNumber: 1, etag: 'e' }] }) },
    { label: 'admin lesson video upload complete: student', method: 'post', path: () => `/api/admin/lessons/${scratchLessonId}/video/upload/complete`, actor: 'student', status: 403, body: () => ({ videoId: 'a'.repeat(32), uploadId: 'u', parts: [{ partNumber: 1, etag: 'e' }] }) },
    { label: 'admin lesson video upload abort: anonymous', method: 'post', path: () => `/api/admin/lessons/${scratchLessonId}/video/upload/abort`, actor: 'anonymous', status: 401, body: () => ({ videoId: 'a'.repeat(32), uploadId: 'u' }) },
    { label: 'admin lesson video upload abort: student', method: 'post', path: () => `/api/admin/lessons/${scratchLessonId}/video/upload/abort`, actor: 'student', status: 403, body: () => ({ videoId: 'a'.repeat(32), uploadId: 'u' }) },
    { label: 'admin lesson video upload resume: anonymous', method: 'post', path: () => `/api/admin/lessons/${scratchLessonId}/video/upload/resume`, actor: 'anonymous', status: 401, body: () => ({ videoId: 'a'.repeat(32), uploadId: 'u', sizeBytes: 1024 }) },
    { label: 'admin lesson video upload resume: student', method: 'post', path: () => `/api/admin/lessons/${scratchLessonId}/video/upload/resume`, actor: 'student', status: 403, body: () => ({ videoId: 'a'.repeat(32), uploadId: 'u', sizeBytes: 1024 }) },
    { label: 'admin lesson video upload status: anonymous', method: 'get', path: () => `/api/admin/lessons/${scratchLessonId}/video/upload/status`, actor: 'anonymous', status: 401 },
    { label: 'admin lesson video upload status: student', method: 'get', path: () => `/api/admin/lessons/${scratchLessonId}/video/upload/status`, actor: 'student', status: 403 },
    { label: 'admin lesson video upload progress: anonymous', method: 'get', path: () => `/api/admin/lessons/${scratchLessonId}/video/upload/progress`, actor: 'anonymous', status: 401 },
    { label: 'admin lesson video upload progress: student', method: 'get', path: () => `/api/admin/lessons/${scratchLessonId}/video/upload/progress`, actor: 'student', status: 403 },
    { label: 'admin lesson video upgrade state: anonymous', method: 'get', path: () => `/api/admin/lessons/${scratchLessonId}/video/upgrade`, actor: 'anonymous', status: 401 },
    { label: 'admin lesson video upgrade state: student', method: 'get', path: () => `/api/admin/lessons/${scratchLessonId}/video/upgrade`, actor: 'student', status: 403 },
    { label: 'admin lesson video upgrade request: anonymous', method: 'post', path: () => `/api/admin/lessons/${scratchLessonId}/video/upgrade`, actor: 'anonymous', status: 401 },
    { label: 'admin lesson video upgrade request: student', method: 'post', path: () => `/api/admin/lessons/${scratchLessonId}/video/upgrade`, actor: 'student', status: 403 },
    { label: 'admin lesson video trim: anonymous', method: 'put', path: () => `/api/admin/lessons/${scratchLessonId}/video/trim`, actor: 'anonymous', status: 401, body: () => ({ trim: null }) },
    { label: 'admin lesson video trim: student', method: 'put', path: () => `/api/admin/lessons/${scratchLessonId}/video/trim`, actor: 'student', status: 403, body: () => ({ trim: null }) },
    { label: 'admin lesson video poster: anonymous', method: 'put', path: () => `/api/admin/lessons/${scratchLessonId}/video/poster`, actor: 'anonymous', status: 401, body: () => ({ posterKey: null }) },
    { label: 'admin lesson video poster: student', method: 'put', path: () => `/api/admin/lessons/${scratchLessonId}/video/poster`, actor: 'student', status: 403, body: () => ({ posterKey: null }) },
    // The key of an encrypted lecture: signed-in only, and a video the
    // student cannot watch is the same 404 as one that does not exist.
    { label: 'video key: anonymous', method: 'get', path: () => `/api/videos/${'a'.repeat(32)}/key`, actor: 'anonymous', status: 401 },
    { label: 'video key: student, not theirs', method: 'get', path: () => `/api/videos/${'a'.repeat(32)}/key`, actor: 'student', status: 404 },
    // The iPhone native ticket: same door as the key, so a lecture the
    // student cannot watch gets the same 404 and no ticket.
    { label: 'video native ticket: anonymous', method: 'post', path: () => `/api/videos/${'a'.repeat(32)}/native`, actor: 'anonymous', status: 401 },
    { label: 'video native ticket: student, not theirs', method: 'post', path: () => `/api/videos/${'a'.repeat(32)}/native`, actor: 'student', status: 404 },
    { label: 'admin video library list: anonymous', method: 'get', path: () => `/api/admin/videos`, actor: 'anonymous', status: 401 },
    { label: 'admin video library list: student', method: 'get', path: () => `/api/admin/videos`, actor: 'student', status: 403 },
    { label: 'admin video upload slot: anonymous', method: 'post', path: () => `/api/admin/videos/upload-slot`, actor: 'anonymous', status: 401, body: () => ({ title: 'x' }) },
    { label: 'admin video upload slot: student', method: 'post', path: () => `/api/admin/videos/upload-slot`, actor: 'student', status: 403, body: () => ({ title: 'x' }) },
    { label: 'admin video library delete: anonymous', method: 'delete', path: () => `/api/admin/videos/${'a'.repeat(32)}`, actor: 'anonymous', status: 401 },
    { label: 'admin video library delete: student', method: 'delete', path: () => `/api/admin/videos/${'a'.repeat(32)}`, actor: 'student', status: 403 },
    { label: 'admin video library restore: anonymous', method: 'post', path: () => `/api/admin/videos/${'a'.repeat(32)}/restore`, actor: 'anonymous', status: 401, body: () => ({ lessonId: scratchLessonId }) },
    { label: 'admin video library restore: student', method: 'post', path: () => `/api/admin/videos/${'a'.repeat(32)}/restore`, actor: 'student', status: 403, body: () => ({ lessonId: scratchLessonId }) },
    { label: 'admin video reusable list: anonymous', method: 'get', path: () => `/api/admin/videos/reusable`, actor: 'anonymous', status: 401 },
    { label: 'admin video reusable list: student', method: 'get', path: () => `/api/admin/videos/reusable`, actor: 'student', status: 403 },
    { label: 'admin video attach: anonymous', method: 'post', path: () => `/api/admin/videos/${'a'.repeat(32)}/attach`, actor: 'anonymous', status: 401, body: () => ({ lessonId: scratchLessonId }) },
    { label: 'admin video attach: student', method: 'post', path: () => `/api/admin/videos/${'a'.repeat(32)}/attach`, actor: 'student', status: 403, body: () => ({ lessonId: scratchLessonId }) },
    { label: 'admin lesson text put: anonymous', method: 'put', path: () => `/api/admin/lessons/${scratchLessonId}/text`, actor: 'anonymous', status: 401 },
    { label: 'admin lesson text put: student', method: 'put', path: () => `/api/admin/lessons/${scratchLessonId}/text`, actor: 'student', status: 403 },
    /*
     * الواجب, the AUTHORING half — `lesson:write`, like the video and the text,
     * because this is the lecture's own content. Reading and DECIDING what
     * students hand back is `homework:*` and lives on its own controller
     * below.
     */
    { label: 'admin lesson homework put: anonymous', method: 'put', path: () => `/api/admin/lessons/${scratchLessonId}/homework`, actor: 'anonymous', status: 401 },
    { label: 'admin lesson homework put: student', method: 'put', path: () => `/api/admin/lessons/${scratchLessonId}/homework`, actor: 'student', status: 403 },
    {
      label: 'admin lesson homework put: admin',
      method: 'put',
      path: () => `/api/admin/lessons/${scratchLessonId}/homework`,
      actor: 'admin',
      body: () => ({ body: 'حل تمرين ٣', maxImages: 2, isPublished: false }),
      status: 200,
    },
    { label: 'admin lesson homework delete: anonymous', method: 'delete', path: () => `/api/admin/lessons/${scratchLessonId}/homework`, actor: 'anonymous', status: 401 },
    { label: 'admin lesson homework delete: student', method: 'delete', path: () => `/api/admin/lessons/${scratchLessonId}/homework`, actor: 'student', status: 403 },
    // Idempotent by design — removing an exercise that is not there answers the
    // same 200 as removing one that is, so a double-tap on a slow connection is
    // not an error. See `LessonService.removeHomework`.
    { label: 'admin lesson homework delete: admin', method: 'delete', path: () => `/api/admin/lessons/${scratchLessonId}/homework`, actor: 'admin', status: 200 },
    {
      label: 'admin lesson text put: admin',
      method: 'put',
      path: () => `/api/admin/lessons/${scratchLessonId}/text`,
      actor: 'admin',
      status: 200,
      body: () => ({ bodyHtml: '<p>محدث من المصفوفة</p>' }),
    },
    { label: 'admin lesson resources post: student', method: 'post', path: () => `/api/admin/lessons/${scratchLessonId}/resources`, actor: 'student', status: 403 },
    { label: 'admin course exam put: anonymous', method: 'put', path: () => `/api/admin/courses/${scratchCourseId}/exam`, actor: 'anonymous', status: 401 },
    { label: 'admin course exam put: student', method: 'put', path: () => `/api/admin/courses/${scratchCourseId}/exam`, actor: 'student', status: 403 },
    // Scaffolding an exam takes TWO authorities: `course:update` on the
    // decorator (it adds a section and a lesson) and `quiz:write` checked
    // inside the controller (it creates the quiz). A student holds neither, so
    // both actors below are refused by the decorator before that second check
    // is ever reached — which is the point: the explicit check exists for a
    // future role that holds one and not the other, and this matrix is where
    // that role's rows will go when it is added.
    { label: 'admin course exam scaffold: anonymous', method: 'post', path: () => `/api/admin/courses/${scratchCourseId}/exam/scaffold`, actor: 'anonymous', status: 401 },
    { label: 'admin course exam scaffold: student', method: 'post', path: () => `/api/admin/courses/${scratchCourseId}/exam/scaffold`, actor: 'student', status: 403 },
    { label: 'admin resource delete: anonymous', method: 'delete', path: () => `/api/admin/resources/${randomUUID()}`, actor: 'anonymous', status: 401 },
    { label: 'admin resource delete: student', method: 'delete', path: () => `/api/admin/resources/${randomUUID()}`, actor: 'student', status: 403 },
    { label: 'admin resource download: anonymous', method: 'get', path: () => `/api/admin/resources/${resourceId}/download`, actor: 'anonymous', status: 401 },
    { label: 'admin resource download: student', method: 'get', path: () => `/api/admin/resources/${resourceId}/download`, actor: 'student', status: 403 },
    { label: 'admin resource patch: student', method: 'patch', path: () => `/api/admin/resources/${randomUUID()}`, actor: 'student', status: 403 },
    { label: 'admin resource reorder: student', method: 'patch', path: () => `/api/admin/lessons/${lessonId}/resources/order`, actor: 'student', status: 403 },
    { label: 'document upload: student', method: 'post', path: () => `/api/media/documents`, actor: 'student', status: 403 },
    { label: 'document upload: anonymous', method: 'post', path: () => `/api/media/documents`, actor: 'anonymous', status: 401 },
    // «رفع فيديو» in a lesson's materials — the lecture's upload, for a material row.
    { label: 'admin resource video upload start: anonymous', method: 'post', path: () => `/api/admin/lessons/${scratchLessonId}/resources/video-upload`, actor: 'anonymous', status: 401, body: () => ({ title: 'حل', fileName: 'a.mp4', sizeBytes: 1024, contentType: 'video/mp4' }) },
    { label: 'admin resource video upload start: student', method: 'post', path: () => `/api/admin/lessons/${scratchLessonId}/resources/video-upload`, actor: 'student', status: 403, body: () => ({ title: 'حل', fileName: 'a.mp4', sizeBytes: 1024, contentType: 'video/mp4' }) },
    { label: 'admin resource video upload complete: anonymous', method: 'post', path: () => `/api/admin/resources/${randomUUID()}/video-upload/complete`, actor: 'anonymous', status: 401, body: () => ({ videoId: 'a'.repeat(32), uploadId: 'u', parts: [{ partNumber: 1, etag: 'e' }] }) },
    { label: 'admin resource video upload complete: student', method: 'post', path: () => `/api/admin/resources/${randomUUID()}/video-upload/complete`, actor: 'student', status: 403, body: () => ({ videoId: 'a'.repeat(32), uploadId: 'u', parts: [{ partNumber: 1, etag: 'e' }] }) },
    { label: 'admin resource video upload resume: anonymous', method: 'post', path: () => `/api/admin/resources/${randomUUID()}/video-upload/resume`, actor: 'anonymous', status: 401, body: () => ({ videoId: 'a'.repeat(32), uploadId: 'u', sizeBytes: 1024 }) },
    { label: 'admin resource video upload resume: student', method: 'post', path: () => `/api/admin/resources/${randomUUID()}/video-upload/resume`, actor: 'student', status: 403, body: () => ({ videoId: 'a'.repeat(32), uploadId: 'u', sizeBytes: 1024 }) },
    { label: 'admin resource video upload abort: anonymous', method: 'post', path: () => `/api/admin/resources/${randomUUID()}/video-upload/abort`, actor: 'anonymous', status: 401, body: () => ({ videoId: 'a'.repeat(32), uploadId: 'u' }) },
    { label: 'admin resource video upload abort: student', method: 'post', path: () => `/api/admin/resources/${randomUUID()}/video-upload/abort`, actor: 'student', status: 403, body: () => ({ videoId: 'a'.repeat(32), uploadId: 'u' }) },
    { label: 'admin resource video upload status: anonymous', method: 'get', path: () => `/api/admin/resources/${randomUUID()}/video-upload/status`, actor: 'anonymous', status: 401 },
    { label: 'admin resource video upload status: student', method: 'get', path: () => `/api/admin/resources/${randomUUID()}/video-upload/status`, actor: 'student', status: 403 },

    // ── Media — admin-only ──
    { label: 'media upload: anonymous', method: 'post', path: () => '/api/media', actor: 'anonymous', status: 401 },
    { label: 'media upload: student', method: 'post', path: () => '/api/media', actor: 'student', status: 403 },
    { label: 'media admin list: anonymous', method: 'get', path: () => '/api/admin/media', actor: 'anonymous', status: 401 },
    { label: 'media admin list: student', method: 'get', path: () => '/api/admin/media', actor: 'student', status: 403 },
    { label: 'media admin list: admin', method: 'get', path: () => '/api/admin/media', actor: 'admin', status: 200 },
    { label: 'media patch: student', method: 'patch', path: () => `/api/admin/media/${randomUUID()}`, actor: 'student', status: 403 },
    { label: 'media archive: anonymous', method: 'post', path: () => `/api/admin/media/${randomUUID()}/archive`, actor: 'anonymous', status: 401 },
    { label: 'media archive: student', method: 'post', path: () => `/api/admin/media/${randomUUID()}/archive`, actor: 'student', status: 403 },
    { label: 'media restore: student', method: 'post', path: () => `/api/admin/media/${randomUUID()}/restore`, actor: 'student', status: 403 },
    // Permanent delete — `media:delete`, the same permission archive holds.
    // Both denial rows, because this is the one media route whose success
    // cannot be undone by calling its neighbour.
    { label: 'media delete: anonymous', method: 'delete', path: () => `/api/admin/media/${randomUUID()}`, actor: 'anonymous', status: 401 },
    { label: 'media delete: student', method: 'delete', path: () => `/api/admin/media/${randomUUID()}`, actor: 'student', status: 403 },
    // The delete dialog's "what would this break" read. `media:read`, not
    // `media:delete`: it destroys nothing, and an actor allowed to list the
    // library is already allowed to see what each asset is used for.
    { label: 'media usage: anonymous', method: 'get', path: () => `/api/admin/media/${randomUUID()}/usage`, actor: 'anonymous', status: 401 },
    { label: 'media usage: student', method: 'get', path: () => `/api/admin/media/${randomUUID()}/usage`, actor: 'student', status: 403 },
    // Re-crop. `media:write` rather than `media:delete` — the bytes change but
    // the asset survives with every reference intact, so this is an edit.
    { label: 'media replace: anonymous', method: 'post', path: () => `/api/admin/media/${randomUUID()}/replace`, actor: 'anonymous', status: 401 },
    { label: 'media replace: student', method: 'post', path: () => `/api/admin/media/${randomUUID()}/replace`, actor: 'student', status: 403 },
    // Public by design (Global Constraint: media is served from its own
    // origin, outside /api's auth boundary) -- a nonexistent key 404s
    // without ever reaching a permission check, which is itself the proof.
    { label: 'media serve: anonymous, nonexistent key', method: 'get', path: () => '/api/media/ab/nonexistent.webp', actor: 'anonymous', status: 404 },

    // ── Settings — two public reads, admin-only read/write ──
    { label: 'settings branding: anonymous', method: 'get', path: () => '/api/settings/branding', actor: 'anonymous', status: 200 },
    { label: 'settings public: anonymous', method: 'get', path: () => '/api/settings/public', actor: 'anonymous', status: 200 },
    { label: 'settings admin read: anonymous', method: 'get', path: () => '/api/admin/settings', actor: 'anonymous', status: 401 },
    { label: 'settings admin read: student', method: 'get', path: () => '/api/admin/settings', actor: 'student', status: 403 },
    { label: 'settings admin read: admin', method: 'get', path: () => '/api/admin/settings', actor: 'admin', status: 200 },
    { label: 'settings admin write: anonymous', method: 'patch', path: () => '/api/admin/settings/contact', actor: 'anonymous', status: 401 },
    { label: 'settings admin write: student', method: 'patch', path: () => '/api/admin/settings/contact', actor: 'student', status: 403 },
    // «عدد السوشيال ميديا» — its own routes behind `@RequireFeature('socialCounts')`
    // (open on this suite's stack). The read is public: the landing page draws it.
    { label: 'social counts read: anonymous', method: 'get', path: () => '/api/settings/social-counts', actor: 'anonymous', status: 200 },
    { label: 'social counts write: anonymous', method: 'patch', path: () => '/api/admin/social-counts', actor: 'anonymous', status: 401 },
    { label: 'social counts write: student', method: 'patch', path: () => '/api/admin/social-counts', actor: 'student', status: 403 },

    // ── Admin Profile — self-service admin profile & credentials ──
    { label: 'admin profile: anonymous', method: 'get', path: () => '/api/admin/profile', actor: 'anonymous', status: 401 },
    { label: 'admin profile: student', method: 'get', path: () => '/api/admin/profile', actor: 'student', status: 403 },
    { label: 'admin profile: admin', method: 'get', path: () => '/api/admin/profile', actor: 'admin', status: 200 },
    { label: 'admin profile update: anonymous', method: 'patch', path: () => '/api/admin/profile', actor: 'anonymous', status: 401, body: () => ({ name: 'أدمن' }) },
    { label: 'admin profile update: student', method: 'patch', path: () => '/api/admin/profile', actor: 'student', status: 403, body: () => ({ name: 'أدمن' }) },
    { label: 'admin profile change password: anonymous', method: 'post', path: () => '/api/admin/profile/change-password', actor: 'anonymous', status: 401, body: () => ({ currentPassword: 'old', newPassword: 'new' }) },
    { label: 'admin profile change password: student', method: 'post', path: () => '/api/admin/profile/change-password', actor: 'student', status: 403, body: () => ({ currentPassword: 'old', newPassword: 'new' }) },

    // ── Students admin — admin manages OTHER students; no self-service route ──
    { label: 'students list: anonymous', method: 'get', path: () => '/api/admin/students', actor: 'anonymous', status: 401 },
    { label: 'students list: student', method: 'get', path: () => '/api/admin/students', actor: 'student', status: 403 },
    { label: 'students list: admin', method: 'get', path: () => '/api/admin/students', actor: 'admin', status: 200 },
    { label: 'students contacts export: anonymous', method: 'post', path: () => '/api/admin/students/contacts', actor: 'anonymous', status: 401, body: () => ({}) },
    { label: 'students contacts export: student', method: 'post', path: () => '/api/admin/students/contacts', actor: 'student', status: 403, body: () => ({}) },
    { label: 'student detail: student', method: 'get', path: () => `/api/admin/students/${studentId}`, actor: 'student', status: 403 },
    { label: 'student detail: admin', method: 'get', path: () => `/api/admin/students/${studentId}`, actor: 'admin', status: 200 },
    // `conversation:read`, NOT `student:read` — the payload is message bodies.
    { label: 'student conversation: anonymous', method: 'get', path: () => `/api/admin/students/${studentId}/conversation`, actor: 'anonymous', status: 401 },
    { label: 'student conversation: student', method: 'get', path: () => `/api/admin/students/${studentId}/conversation`, actor: 'student', status: 403 },
    { label: 'student conversation: admin', method: 'get', path: () => `/api/admin/students/${studentId}/conversation`, actor: 'admin', status: 200 },
    { label: 'student patch: anonymous', method: 'patch', path: () => `/api/admin/students/${studentId}`, actor: 'anonymous', status: 401 },
    { label: 'student patch: student', method: 'patch', path: () => `/api/admin/students/${studentId}`, actor: 'student', status: 403 },
    { label: 'student role change: anonymous', method: 'post', path: () => `/api/admin/students/${studentId}/role`, actor: 'anonymous', status: 401 },
    { label: 'student role change: student', method: 'post', path: () => `/api/admin/students/${studentId}/role`, actor: 'student', status: 403 },

    // `student:set-password`, deliberately separate from `student:write` —
    // see the permission catalogue's own note: overwriting a credential is a
    // different authority from correcting a profile field.
    { label: 'student set-password: anonymous', method: 'post', path: () => `/api/admin/students/${studentId}/set-password`, actor: 'anonymous', status: 401 },
    { label: 'student set-password: student', method: 'post', path: () => `/api/admin/students/${studentId}/set-password`, actor: 'student', status: 403 },
    /*
     * «رابط دخول». Both sends need `student:set-password` — the permission
     * that already means «may give a way into a student's account». The list
     * is `student:read`. The admin rows reach the service: with no device in
     * CI the single send answers `unavailable`, and the bulk one finds nobody
     * signed out by the old cookie in a fixture database (`queued: 0`).
     */
    { label: 'login-link send: anonymous', method: 'post', path: () => `/api/admin/students/${studentId}/login-link`, actor: 'anonymous', status: 401 },
    { label: 'login-link send: student', method: 'post', path: () => `/api/admin/students/${studentId}/login-link`, actor: 'student', status: 403 },
    { label: 'login-link send: admin', method: 'post', path: () => `/api/admin/students/${studentId}/login-link`, actor: 'admin', status: 200 },
    { label: 'login-link logged-out list: anonymous', method: 'get', path: () => '/api/admin/login-links/logged-out', actor: 'anonymous', status: 401 },
    { label: 'login-link logged-out list: student', method: 'get', path: () => '/api/admin/login-links/logged-out', actor: 'student', status: 403 },
    { label: 'login-link logged-out list: admin', method: 'get', path: () => '/api/admin/login-links/logged-out?withinDays=3', actor: 'admin', status: 200 },
    { label: 'login-link bulk: anonymous', method: 'post', path: () => '/api/admin/login-links/bulk', actor: 'anonymous', status: 401, body: () => ({ withinDays: 0 }) },
    { label: 'login-link bulk: student', method: 'post', path: () => '/api/admin/login-links/bulk', actor: 'student', status: 403, body: () => ({ withinDays: 0 }) },

    /*
     * `staff:set-password` — الباب المقابل على المساعدين. في أساس كل
     * `owner` (مش محجوبة زي الصلاحية اللي فوقها)، فالحارس الحقيقي داخل
     * `setStaffPassword` نفسها مش هنا: صاحب المنصة بس. مفيش حساب مساعد في
     * الفيكستشر ده، فالصف الأخير بيثبت نص الحارس التاني بدلها — هدف طالب
     * مرفوض بـ403 حتى من الـ`admin` (اللي هو نفسه صاحب المنصة هنا).
     */
    { label: 'staff set-password: anonymous', method: 'post', path: () => `/api/admin/students/${studentId}/staff-password`, actor: 'anonymous', status: 401, body: () => ({ newPassword: 'a-very-strong-pass-1' }) },
    { label: 'staff set-password: student', method: 'post', path: () => `/api/admin/students/${studentId}/staff-password`, actor: 'student', status: 403, body: () => ({ newPassword: 'a-very-strong-pass-1' }) },
    { label: 'staff set-password: admin, target is a student', method: 'post', path: () => `/api/admin/students/${studentId}/staff-password`, actor: 'admin', status: 403, body: () => ({ newPassword: 'a-very-strong-pass-1' }) },

    // ── سجل الحساب — who did what to this student, in order. `student:read`,
    // the same permission as the profile it renders inside: it composes rows
    // that permission already reaches (grants, subscriptions, book orders) and
    // adds no field that is not on one of them. NOT `audit:read` — see
    // `StudentHistoryService`'s own note on why it reads the domain tables
    // rather than the tamper-evident log. ──
    { label: 'student history: anonymous', method: 'get', path: () => `/api/admin/students/${studentId}/history`, actor: 'anonymous', status: 401 },
    { label: 'student history: student', method: 'get', path: () => `/api/admin/students/${studentId}/history`, actor: 'student', status: 403 },
    { label: 'student history: admin', method: 'get', path: () => `/api/admin/students/${studentId}/history`, actor: 'admin', status: 200 },

    // «الأجهزة المفتوحة» على صفحة الطالب. نفس تدرّج `student:read` اللي فوقه
    // بالظبط — مجهول 401، طالب 403، أدمن 200 — لأن الراوت على نفس الصلاحية.
    { label: 'student sessions: anonymous', method: 'get', path: () => `/api/admin/students/${studentId}/sessions`, actor: 'anonymous', status: 401 },
    { label: 'student sessions: student', method: 'get', path: () => `/api/admin/students/${studentId}/sessions`, actor: 'student', status: 403 },
    { label: 'student sessions: admin', method: 'get', path: () => `/api/admin/students/${studentId}/sessions`, actor: 'admin', status: 200 },

    // «سجّل خروج» و«مسموح له بكام جهاز» — `student:write`، مش `student:read`
    // اللي الليستة عليه: كتابة على حساب حد تاني. الطالب مايوصلش لأي واحد
    // فيهم، وأقل حاجة إن id جهاز حد تاني مايبقاش طريق يطلّعه. صف الأدمن على
    // جهاز مش موجود بيرجع 404 — الراوت وصل للسيرفيس ومالقاش حاجة يقفلها.
    { label: 'student revoke session: anonymous', method: 'delete', path: () => `/api/admin/students/${studentId}/sessions/${randomUUID()}`, actor: 'anonymous', status: 401 },
    { label: 'student revoke session: student', method: 'delete', path: () => `/api/admin/students/${studentId}/sessions/${randomUUID()}`, actor: 'student', status: 403 },
    { label: 'student revoke session: admin, unknown device', method: 'delete', path: () => `/api/admin/students/${studentId}/sessions/${randomUUID()}`, actor: 'admin', status: 404 },
    { label: 'student revoke all sessions: anonymous', method: 'delete', path: () => `/api/admin/students/${studentId}/sessions`, actor: 'anonymous', status: 401 },
    { label: 'student revoke all sessions: student', method: 'delete', path: () => `/api/admin/students/${studentId}/sessions`, actor: 'student', status: 403 },
    { label: 'student device limit: anonymous', method: 'put', path: () => `/api/admin/students/${studentId}/device-limit`, actor: 'anonymous', status: 401, body: () => ({ maxDevices: 3 }) },
    { label: 'student device limit: student', method: 'put', path: () => `/api/admin/students/${studentId}/device-limit`, actor: 'student', status: 403, body: () => ({ maxDevices: 3 }) },
    // The range is the schema's before it is the column's: 11 is a 400 with a
    // reason, never a 500 from the CHECK.
    { label: 'student device limit: admin, out of range', method: 'put', path: () => `/api/admin/students/${studentId}/device-limit`, actor: 'admin', status: 400, body: () => ({ maxDevices: 11 }) },

    /*
     * الباب الضيّق لتعيين مساعد. `staff:manage` — والمدرّس ماسكها بالأساس،
     * فde أول راوت في الملف ده الـ`owner` بيعدّي منه والـ`student` لأ.
     *
     * ⚠️ والصف اللي بعده هو اللي بيهم فعلًا: `admin` مرفوض بـ400 من السكيما
     * نفسها، مش بشرط في الكود. لو حد وسّع `AdminStaffRoleSchema` بعدين،
     * الصف ده بيقع.
     */
    { label: 'staff role: anonymous', method: 'post', path: () => `/api/admin/students/${studentId}/staff-role`, actor: 'anonymous', status: 401, body: () => ({ role: 'owner', reason: 'مساعد' }) },
    { label: 'staff role: student', method: 'post', path: () => `/api/admin/students/${studentId}/staff-role`, actor: 'student', status: 403, body: () => ({ role: 'owner', reason: 'مساعد' }) },
    { label: 'staff role: admin cannot mint an admin through it', method: 'post', path: () => `/api/admin/students/${studentId}/staff-role`, actor: 'admin', status: 400, body: () => ({ role: 'admin', reason: 'محاولة' }) },

    // ── Course grants — opening a CLOSED course for one student. Reads take
    // `student:read`, writes `student:write`; a student may not see or change
    // their own entitlements, which is the point of the whole table. ──
    { label: 'student grants list: anonymous', method: 'get', path: () => `/api/admin/students/${studentId}/grants`, actor: 'anonymous', status: 401 },
    { label: 'student grants list: student', method: 'get', path: () => `/api/admin/students/${studentId}/grants`, actor: 'student', status: 403 },
    { label: 'student grants list: admin', method: 'get', path: () => `/api/admin/students/${studentId}/grants`, actor: 'admin', status: 200 },
    { label: 'student grant course: anonymous', method: 'post', path: () => `/api/admin/students/${studentId}/grants`, actor: 'anonymous', status: 401 },
    { label: 'student grant course: student', method: 'post', path: () => `/api/admin/students/${studentId}/grants`, actor: 'student', status: 403 },
    { label: 'student revoke grant: anonymous', method: 'delete', path: () => `/api/admin/students/${studentId}/grants/${randomUUID()}`, actor: 'anonymous', status: 401 },
    { label: 'student revoke grant: student', method: 'delete', path: () => `/api/admin/students/${studentId}/grants/${randomUUID()}`, actor: 'student', status: 403 },

    // ── حظر ومسح الحساب. Two permissions, deliberately NOT `student:write`:
    // editing a year is a correction, locking someone out is a disciplinary
    // act, and erasing them is irreversible. A student must never reach any of
    // the three — least of all `DELETE`, where the target id is another
    // student's and the only thing between them is this table. ──
    { label: 'student ban: anonymous', method: 'post', path: () => `/api/admin/students/${studentId}/ban`, actor: 'anonymous', status: 401 },
    { label: 'student ban: student', method: 'post', path: () => `/api/admin/students/${studentId}/ban`, actor: 'student', status: 403 },
    { label: 'student unban: anonymous', method: 'post', path: () => `/api/admin/students/${studentId}/unban`, actor: 'anonymous', status: 401 },
    { label: 'student unban: student', method: 'post', path: () => `/api/admin/students/${studentId}/unban`, actor: 'student', status: 403 },
    { label: 'student delete: anonymous', method: 'delete', path: () => `/api/admin/students/${studentId}`, actor: 'anonymous', status: 401 },
    { label: 'student delete: student', method: 'delete', path: () => `/api/admin/students/${studentId}`, actor: 'student', status: 403 },
    // The COLLECTION delete. A separate route from the one above and therefore
    // a separate row: `student:delete` on `/students/:id` says nothing about
    // who may call `/students`, and this is the call that takes a hundred ids.
    { label: 'student bulk delete: anonymous', method: 'delete', path: () => '/api/admin/students', actor: 'anonymous', status: 401 },
    { label: 'student bulk delete: student', method: 'delete', path: () => '/api/admin/students', actor: 'student', status: 403 },

    // ── Admin taxonomy — reads split off with `taxonomy:read`, writes need
    // `taxonomy:write`; neither is granted to `student`. ──
    { label: 'admin taxonomy governorates: anonymous', method: 'get', path: () => '/api/admin/taxonomy/governorates', actor: 'anonymous', status: 401 },
    { label: 'admin taxonomy governorates: student', method: 'get', path: () => '/api/admin/taxonomy/governorates', actor: 'student', status: 403 },
    { label: 'admin taxonomy governorates: admin', method: 'get', path: () => '/api/admin/taxonomy/governorates', actor: 'admin', status: 200 },
    { label: 'admin taxonomy governorate patch: anonymous', method: 'patch', path: () => `/api/admin/taxonomy/governorates/${governorateCode}`, actor: 'anonymous', status: 401 },
    { label: 'admin taxonomy governorate patch: student', method: 'patch', path: () => `/api/admin/taxonomy/governorates/${governorateCode}`, actor: 'student', status: 403 },
    { label: 'admin taxonomy systems: admin', method: 'get', path: () => '/api/admin/taxonomy/systems', actor: 'admin', status: 200 },
    { label: 'admin taxonomy system patch: student', method: 'patch', path: () => `/api/admin/taxonomy/systems/${randomUUID()}`, actor: 'student', status: 403 },
    { label: 'admin taxonomy academic-year patch: anonymous', method: 'patch', path: () => `/api/admin/taxonomy/academic-years/${randomUUID()}`, actor: 'anonymous', status: 401 },
    { label: 'admin taxonomy academic-year patch: student', method: 'patch', path: () => `/api/admin/taxonomy/academic-years/${randomUUID()}`, actor: 'student', status: 403 },
    { label: 'admin taxonomy tracks: admin', method: 'get', path: () => '/api/admin/taxonomy/tracks', actor: 'admin', status: 200 },
    { label: 'admin taxonomy track create: anonymous', method: 'post', path: () => '/api/admin/taxonomy/tracks', actor: 'anonymous', status: 401 },
    { label: 'admin taxonomy track create: student', method: 'post', path: () => '/api/admin/taxonomy/tracks', actor: 'student', status: 403 },
    { label: 'admin taxonomy track patch: student', method: 'patch', path: () => `/api/admin/taxonomy/tracks/${randomUUID()}`, actor: 'student', status: 403 },
    { label: 'admin taxonomy subjects: admin', method: 'get', path: () => '/api/admin/taxonomy/subjects', actor: 'admin', status: 200 },
    { label: 'admin taxonomy subject create: anonymous', method: 'post', path: () => '/api/admin/taxonomy/subjects', actor: 'anonymous', status: 401 },
    { label: 'admin taxonomy subject create: student', method: 'post', path: () => '/api/admin/taxonomy/subjects', actor: 'student', status: 403 },
    { label: 'admin taxonomy subject patch: student', method: 'patch', path: () => `/api/admin/taxonomy/subjects/${randomUUID()}`, actor: 'student', status: 403 },
    { label: 'admin taxonomy subject delete: anonymous', method: 'delete', path: () => `/api/admin/taxonomy/subjects/${randomUUID()}`, actor: 'anonymous', status: 401 },
    { label: 'admin taxonomy subject delete: student', method: 'delete', path: () => `/api/admin/taxonomy/subjects/${randomUUID()}`, actor: 'student', status: 403 },
    { label: 'admin taxonomy subject-offerings: admin', method: 'get', path: () => '/api/admin/taxonomy/subject-offerings', actor: 'admin', status: 200 },
    { label: 'admin taxonomy subject-offering create: student', method: 'post', path: () => '/api/admin/taxonomy/subject-offerings', actor: 'student', status: 403 },
    { label: 'admin taxonomy subject-offering patch: student', method: 'patch', path: () => `/api/admin/taxonomy/subject-offerings/${randomUUID()}`, actor: 'student', status: 403 },

    // ── Navigation — one public read, admin-only write ──
    { label: 'navigation public: anonymous', method: 'get', path: () => '/api/navigation', actor: 'anonymous', status: 200 },
    { label: 'navigation admin read: anonymous', method: 'get', path: () => '/api/admin/navigation', actor: 'anonymous', status: 401 },
    { label: 'navigation admin read: student', method: 'get', path: () => '/api/admin/navigation', actor: 'student', status: 403 },
    { label: 'navigation admin read: admin', method: 'get', path: () => '/api/admin/navigation', actor: 'admin', status: 200 },
    { label: 'navigation create: anonymous', method: 'post', path: () => '/api/admin/navigation', actor: 'anonymous', status: 401 },
    { label: 'navigation create: student', method: 'post', path: () => '/api/admin/navigation', actor: 'student', status: 403 },
    { label: 'navigation patch: student', method: 'patch', path: () => `/api/admin/navigation/${navItemId}`, actor: 'student', status: 403 },
    {
      label: 'navigation patch: admin',
      method: 'patch',
      path: () => `/api/admin/navigation/${navItemId}`,
      actor: 'admin',
      status: 200,
      body: () => ({ labelAr: 'مصفوفة محدثة' }),
    },
    { label: 'navigation delete: anonymous', method: 'delete', path: () => `/api/admin/navigation/${navItemId}`, actor: 'anonymous', status: 401 },
    { label: 'navigation delete: student', method: 'delete', path: () => `/api/admin/navigation/${navItemId}`, actor: 'student', status: 403 },
    { label: 'navigation restore: student', method: 'post', path: () => `/api/admin/navigation/${navItemId}/restore`, actor: 'student', status: 403 },
    { label: 'navigation order: anonymous', method: 'post', path: () => '/api/admin/navigation/order', actor: 'anonymous', status: 401 },
    { label: 'navigation order: student', method: 'post', path: () => '/api/admin/navigation/order', actor: 'student', status: 403 },

    // ── Home blocks — one public read, admin-only write ──
    { label: 'home-blocks public: anonymous', method: 'get', path: () => '/api/home-blocks', actor: 'anonymous', status: 200 },
    { label: 'home-blocks admin read: anonymous', method: 'get', path: () => '/api/admin/home-blocks', actor: 'anonymous', status: 401 },
    { label: 'home-blocks admin read: student', method: 'get', path: () => '/api/admin/home-blocks', actor: 'student', status: 403 },
    { label: 'home-blocks admin read: admin', method: 'get', path: () => '/api/admin/home-blocks', actor: 'admin', status: 200 },
    { label: 'home-blocks create: anonymous', method: 'post', path: () => '/api/admin/home-blocks', actor: 'anonymous', status: 401 },
    { label: 'home-blocks create: student', method: 'post', path: () => '/api/admin/home-blocks', actor: 'student', status: 403 },
    { label: 'home-blocks patch: student', method: 'patch', path: () => `/api/admin/home-blocks/${homeBlockId}`, actor: 'student', status: 403 },
    {
      label: 'home-blocks published toggle: admin',
      method: 'patch',
      path: () => `/api/admin/home-blocks/${homeBlockId}/published`,
      actor: 'admin',
      status: 200,
      body: () => ({ isPublished: true }),
    },
    { label: 'home-blocks published toggle: student', method: 'patch', path: () => `/api/admin/home-blocks/${homeBlockId}/published`, actor: 'student', status: 403 },
    { label: 'home-blocks delete: anonymous', method: 'delete', path: () => `/api/admin/home-blocks/${homeBlockId}`, actor: 'anonymous', status: 401 },
    { label: 'home-blocks delete: student', method: 'delete', path: () => `/api/admin/home-blocks/${homeBlockId}`, actor: 'student', status: 403 },
    { label: 'home-blocks restore: student', method: 'post', path: () => `/api/admin/home-blocks/${homeBlockId}/restore`, actor: 'student', status: 403 },
    { label: 'home-blocks order: anonymous', method: 'post', path: () => '/api/admin/home-blocks/order', actor: 'anonymous', status: 401 },
    { label: 'home-blocks order: student', method: 'post', path: () => '/api/admin/home-blocks/order', actor: 'student', status: 403 },

    // ── «مصادر التسجيل» ──
    // The claim is self-scoped (`profile:write`, the account off the session) and
    // ungated. The touch below is older than a browser may keep one, so the 200 is
    // a refusal: the guard is proved and nothing is written.
    { label: 'acquisition claim: anonymous', method: 'post', path: () => '/api/me/acquisition', actor: 'anonymous', status: 401, body: () => ({ source: 'facebook', medium: 'paid', campaign: 'matrix', content: null, term: null, fbclid: null, landingPath: '/', ageSeconds: 40 * 24 * 60 * 60 }) },
    { label: 'acquisition claim: student', method: 'post', path: () => '/api/me/acquisition', actor: 'student', status: 200, body: () => ({ source: 'facebook', medium: 'paid', campaign: 'matrix', content: null, term: null, fbclid: null, landingPath: '/', ageSeconds: 40 * 24 * 60 * 60 }) },
    // The report is money per campaign: `payment:read`, behind `signupSources`
    // (open here because the fixture runs as Ayman's stack).
    { label: 'acquisition report: anonymous', method: 'get', path: () => '/api/admin/acquisition/report', actor: 'anonymous', status: 401 },
    { label: 'acquisition report: student', method: 'get', path: () => '/api/admin/acquisition/report', actor: 'student', status: 403 },
    { label: 'acquisition report: admin', method: 'get', path: () => '/api/admin/acquisition/report?from=2026-01-01', actor: 'admin', status: 200 },

    // ── «المشتركين» — names and phones, so `student:read` on every route ──
    // Behind `subscribersReport`, open here because the fixture runs as Ayman's stack.
    { label: 'subscribers overview: anonymous', method: 'get', path: () => '/api/admin/subscribers/overview', actor: 'anonymous', status: 401 },
    { label: 'subscribers overview: student', method: 'get', path: () => '/api/admin/subscribers/overview', actor: 'student', status: 403 },
    { label: 'subscribers overview: admin', method: 'get', path: () => '/api/admin/subscribers/overview', actor: 'admin', status: 200 },
    { label: 'subscribers list: anonymous', method: 'get', path: () => '/api/admin/subscribers', actor: 'anonymous', status: 401 },
    { label: 'subscribers list: student', method: 'get', path: () => '/api/admin/subscribers', actor: 'student', status: 403 },
    { label: 'subscribers list: admin', method: 'get', path: () => '/api/admin/subscribers?perPage=10', actor: 'admin', status: 200 },
    { label: 'subscribers meta csv: anonymous', method: 'get', path: () => '/api/admin/subscribers/export/meta.csv', actor: 'anonymous', status: 401 },
    { label: 'subscribers meta csv: student', method: 'get', path: () => '/api/admin/subscribers/export/meta.csv', actor: 'student', status: 403 },
    { label: 'subscribers xlsx: anonymous', method: 'get', path: () => '/api/admin/subscribers/export/students.xlsx', actor: 'anonymous', status: 401 },
    { label: 'subscribers xlsx: student', method: 'get', path: () => '/api/admin/subscribers/export/students.xlsx', actor: 'student', status: 403 },

    // ── «متابعة التنزيل» — names and phones, so `student:read`.
    // Behind `videoKeyWatch`, open here because the fixture runs as Ayman's stack.
    { label: 'video-key flags summary: anonymous', method: 'get', path: () => '/api/admin/video-key-flags/summary', actor: 'anonymous', status: 401 },
    { label: 'video-key flags summary: student', method: 'get', path: () => '/api/admin/video-key-flags/summary', actor: 'student', status: 403 },
    { label: 'video-key flags summary: admin', method: 'get', path: () => '/api/admin/video-key-flags/summary', actor: 'admin', status: 200 },
    { label: 'video-key flags list: anonymous', method: 'get', path: () => '/api/admin/video-key-flags', actor: 'anonymous', status: 401 },
    { label: 'video-key flags list: student', method: 'get', path: () => '/api/admin/video-key-flags', actor: 'student', status: 403 },
    { label: 'video-key flags list: admin', method: 'get', path: () => '/api/admin/video-key-flags?perPage=10', actor: 'admin', status: 200 },

    // ── «ربط Claude» — agent keys. `admin:access` on the screen's routes;
    // `/api/agent/me` answers a key only, so a session (even admin) is a 404.
    // Behind `agentTokens`, open here because the fixture runs as Ayman's stack.
    { label: 'agent-tokens list: anonymous', method: 'get', path: () => '/api/admin/agent-tokens', actor: 'anonymous', status: 401 },
    { label: 'agent-tokens list: student', method: 'get', path: () => '/api/admin/agent-tokens', actor: 'student', status: 403 },
    { label: 'agent-tokens list: admin', method: 'get', path: () => '/api/admin/agent-tokens', actor: 'admin', status: 200 },
    { label: 'agent-tokens create: anonymous', method: 'post', path: () => '/api/admin/agent-tokens', actor: 'anonymous', status: 401 },
    { label: 'agent-tokens create: student', method: 'post', path: () => '/api/admin/agent-tokens', actor: 'student', status: 403 },
    { label: 'agent-tokens revoke: anonymous', method: 'post', path: () => '/api/admin/agent-tokens/00000000-0000-7000-8000-000000000000/revoke', actor: 'anonymous', status: 401 },
    { label: 'agent-tokens revoke: student', method: 'post', path: () => '/api/admin/agent-tokens/00000000-0000-7000-8000-000000000000/revoke', actor: 'student', status: 403 },
    { label: 'agent me: anonymous', method: 'get', path: () => '/api/agent/me', actor: 'anonymous', status: 401 },
    { label: 'agent me: admin session', method: 'get', path: () => '/api/agent/me', actor: 'admin', status: 404 },

    // ── «مين كلّمني على واتساب» — counts of the linked number's old chats,
    // `marketing:read` like the device status. The ingest beside it is the
    // sidecar's (`KNOWN_GAPS`). ──
    { label: 'wa-history summary: anonymous', method: 'get', path: () => '/api/admin/wa-history/summary', actor: 'anonymous', status: 401 },
    { label: 'wa-history summary: student', method: 'get', path: () => '/api/admin/wa-history/summary', actor: 'student', status: 403 },
    { label: 'wa-history summary: admin', method: 'get', path: () => '/api/admin/wa-history/summary', actor: 'admin', status: 200 },

    // ── «البانرات الترويجية» — one public read, admin-only on `home:*` ──
    // Behind `promoBanners`, open here because the fixture runs as Ayman's stack.
    { label: 'promo-banners public: anonymous', method: 'get', path: () => '/api/promo-banners', actor: 'anonymous', status: 200 },
    { label: 'promo-banners admin read: anonymous', method: 'get', path: () => '/api/admin/promo-banners', actor: 'anonymous', status: 401 },
    { label: 'promo-banners admin read: student', method: 'get', path: () => '/api/admin/promo-banners', actor: 'student', status: 403 },
    { label: 'promo-banners admin read: admin', method: 'get', path: () => '/api/admin/promo-banners', actor: 'admin', status: 200 },
    { label: 'promo-banners create: anonymous', method: 'post', path: () => '/api/admin/promo-banners', actor: 'anonymous', status: 401 },
    { label: 'promo-banners create: student', method: 'post', path: () => '/api/admin/promo-banners', actor: 'student', status: 403 },
    { label: 'promo-banners patch: anonymous', method: 'patch', path: () => `/api/admin/promo-banners/${randomUUID()}`, actor: 'anonymous', status: 401 },
    { label: 'promo-banners patch: student', method: 'patch', path: () => `/api/admin/promo-banners/${randomUUID()}`, actor: 'student', status: 403 },
    { label: 'promo-banners delete: anonymous', method: 'delete', path: () => `/api/admin/promo-banners/${randomUUID()}`, actor: 'anonymous', status: 401 },
    { label: 'promo-banners delete: student', method: 'delete', path: () => `/api/admin/promo-banners/${randomUUID()}`, actor: 'student', status: 403 },
    { label: 'promo-banners order: anonymous', method: 'post', path: () => '/api/admin/promo-banners/order', actor: 'anonymous', status: 401 },
    { label: 'promo-banners order: student', method: 'post', path: () => '/api/admin/promo-banners/order', actor: 'student', status: 403 },

    /*
     * ── لوحة الشرف بالإيد ──────────────────────────────────────────────
     *
     * كل صف هنا بينشر — أو بيشيل — اسم طالب قاصر من صفحة عامة، فالتلات
     * مستويات لازم يبقوا مثبّتين: مش مسجّل ٤٠١، طالب ٤٠٣، أدمن ٢٠٠.
     *
     * والبحث (`/students`) على نفس الدرجة: هو كشف أسماء وتليفونات لو اتفتح،
     * وهو ورا `honor:read` مش ورا «أي حد داخل».
     */
    { label: 'honor-board read: anonymous', method: 'get', path: () => '/api/admin/honor-board', actor: 'anonymous', status: 401 },
    { label: 'honor-board read: student', method: 'get', path: () => '/api/admin/honor-board', actor: 'student', status: 403 },
    { label: 'honor-board read: admin', method: 'get', path: () => '/api/admin/honor-board', actor: 'admin', status: 200 },
    { label: 'honor-board student search: anonymous', method: 'get', path: () => '/api/admin/honor-board/students?q=مص', actor: 'anonymous', status: 401 },
    { label: 'honor-board student search: student', method: 'get', path: () => '/api/admin/honor-board/students?q=مص', actor: 'student', status: 403 },
    { label: 'honor-board student search: admin', method: 'get', path: () => '/api/admin/honor-board/students?q=مص', actor: 'admin', status: 200 },
    { label: 'honor-board create: anonymous', method: 'post', path: () => '/api/admin/honor-board', actor: 'anonymous', status: 401 },
    { label: 'honor-board create: student', method: 'post', path: () => '/api/admin/honor-board', actor: 'student', status: 403 },
    { label: 'honor-board patch: anonymous', method: 'patch', path: () => `/api/admin/honor-board/${honorPinId}`, actor: 'anonymous', status: 401 },
    { label: 'honor-board patch: student', method: 'patch', path: () => `/api/admin/honor-board/${honorPinId}`, actor: 'student', status: 403 },
    { label: 'honor-board delete: anonymous', method: 'delete', path: () => `/api/admin/honor-board/${honorPinId}`, actor: 'anonymous', status: 401 },
    { label: 'honor-board delete: student', method: 'delete', path: () => `/api/admin/honor-board/${honorPinId}`, actor: 'student', status: 403 },
    // «الأوائل من امتحان الشهر». The id is a well-formed uuid nobody owns —
    // the guard answers before the service ever looks it up.
    { label: 'honor-board exams: anonymous', method: 'get', path: () => '/api/admin/honor-board/exams', actor: 'anonymous', status: 401 },
    { label: 'honor-board exams: student', method: 'get', path: () => '/api/admin/honor-board/exams', actor: 'student', status: 403 },
    { label: 'honor-board exams: admin', method: 'get', path: () => '/api/admin/honor-board/exams', actor: 'admin', status: 200 },
    { label: 'honor-board exam board: anonymous', method: 'get', path: () => '/api/admin/honor-board/exams/0199a000-0000-7000-8000-000000000001', actor: 'anonymous', status: 401 },
    { label: 'honor-board exam board: student', method: 'get', path: () => '/api/admin/honor-board/exams/0199a000-0000-7000-8000-000000000001', actor: 'student', status: 403 },
    { label: 'honor-board exam publish: anonymous', method: 'put', path: () => '/api/admin/honor-board/exams/0199a000-0000-7000-8000-000000000001', actor: 'anonymous', status: 401 },
    { label: 'honor-board exam publish: student', method: 'put', path: () => '/api/admin/honor-board/exams/0199a000-0000-7000-8000-000000000001', actor: 'student', status: 403 },

    // ── «نيوز» — two public reads, admin-only everything else ──
    //
    // The public detail route is asserted at a slug that does not exist: a 404
    // there is the POINT. A draft and a missing article must be
    // indistinguishable, or the status code tells a stranger which unpublished
    // articles are sitting on the site.
    { label: 'news public list: anonymous', method: 'get', path: () => '/api/news', actor: 'anonymous', status: 200 },
    { label: 'news public detail: anonymous', method: 'get', path: () => '/api/news/no-such-article', actor: 'anonymous', status: 404 },
    { label: 'news admin list: anonymous', method: 'get', path: () => '/api/admin/news', actor: 'anonymous', status: 401 },
    { label: 'news admin list: student', method: 'get', path: () => '/api/admin/news', actor: 'student', status: 403 },
    { label: 'news admin list: admin', method: 'get', path: () => '/api/admin/news', actor: 'admin', status: 200 },
    { label: 'news admin detail: student', method: 'get', path: () => `/api/admin/news/${newsPostId}`, actor: 'student', status: 403 },
    { label: 'news create: anonymous', method: 'post', path: () => '/api/admin/news', actor: 'anonymous', status: 401 },
    { label: 'news create: student', method: 'post', path: () => '/api/admin/news', actor: 'student', status: 403 },
    { label: 'news patch: anonymous', method: 'patch', path: () => `/api/admin/news/${newsPostId}`, actor: 'anonymous', status: 401 },
    { label: 'news patch: student', method: 'patch', path: () => `/api/admin/news/${newsPostId}`, actor: 'student', status: 403 },
    { label: 'news publish: anonymous', method: 'patch', path: () => `/api/admin/news/${newsPostId}/published`, actor: 'anonymous', status: 401 },
    { label: 'news publish: student', method: 'patch', path: () => `/api/admin/news/${newsPostId}/published`, actor: 'student', status: 403 },
    { label: 'news delete: anonymous', method: 'delete', path: () => `/api/admin/news/${newsPostId}`, actor: 'anonymous', status: 401 },
    { label: 'news delete: student', method: 'delete', path: () => `/api/admin/news/${newsPostId}`, actor: 'student', status: 403 },
    { label: 'pdfs public list: anonymous', method: 'get', path: () => '/api/pdfs', actor: 'anonymous', status: 200 },
    { label: 'pdfs public detail: anonymous', method: 'get', path: () => '/api/pdfs/no-such-pdf', actor: 'anonymous', status: 404 },
    { label: 'pdfs download: anonymous, unknown', method: 'get', path: () => '/api/pdfs/no-such-pdf/download', actor: 'anonymous', status: 404 },
    { label: 'pdfs view: anonymous, unknown', method: 'get', path: () => '/api/pdfs/no-such-pdf/view', actor: 'anonymous', status: 404 },
    { label: 'pdfs admin list: anonymous', method: 'get', path: () => '/api/admin/pdfs', actor: 'anonymous', status: 401 },
    { label: 'pdfs admin list: student', method: 'get', path: () => '/api/admin/pdfs', actor: 'student', status: 403 },
    { label: 'pdfs admin list: admin', method: 'get', path: () => '/api/admin/pdfs', actor: 'admin', status: 200 },
    { label: 'pdfs admin detail: student', method: 'get', path: () => `/api/admin/pdfs/${randomUUID()}`, actor: 'student', status: 403 },
    { label: 'pdfs create: anonymous', method: 'post', path: () => '/api/admin/pdfs', actor: 'anonymous', status: 401 },
    { label: 'pdfs create: student', method: 'post', path: () => '/api/admin/pdfs', actor: 'student', status: 403 },
    { label: 'pdfs patch: student', method: 'patch', path: () => `/api/admin/pdfs/${randomUUID()}`, actor: 'student', status: 403 },
    { label: 'pdfs publish: student', method: 'patch', path: () => `/api/admin/pdfs/${randomUUID()}/published`, actor: 'student', status: 403 },
    { label: 'pdfs delete: student', method: 'delete', path: () => `/api/admin/pdfs/${randomUUID()}`, actor: 'student', status: 403 },
    // «ستوديو التصميم» — every route closed to a student. The designer's own
    // role (studio yes, publish and everything else no) is pinned in
    // `permissions.spec.ts`; a design that does not exist is a 404, not a 500.
    { label: 'designs studio: anonymous', method: 'get', path: () => '/api/designs', actor: 'anonymous', status: 401 },
    { label: 'designs studio: student', method: 'get', path: () => '/api/designs', actor: 'student', status: 403 },
    { label: 'designs folder create: anonymous', method: 'post', path: () => '/api/designs/folders', actor: 'anonymous', status: 401 },
    { label: 'designs folder create: student', method: 'post', path: () => '/api/designs/folders', actor: 'student', status: 403 },
    { label: 'designs folder detail: anonymous', method: 'get', path: () => `/api/designs/folders/${randomUUID()}`, actor: 'anonymous', status: 401 },
    { label: 'designs folder detail: student', method: 'get', path: () => `/api/designs/folders/${randomUUID()}`, actor: 'student', status: 403 },
    { label: 'designs folder patch: anonymous', method: 'patch', path: () => `/api/designs/folders/${randomUUID()}`, actor: 'anonymous', status: 401 },
    { label: 'designs folder patch: student', method: 'patch', path: () => `/api/designs/folders/${randomUUID()}`, actor: 'student', status: 403 },
    { label: 'designs folder delete: anonymous', method: 'delete', path: () => `/api/designs/folders/${randomUUID()}`, actor: 'anonymous', status: 401 },
    { label: 'designs folder delete: student', method: 'delete', path: () => `/api/designs/folders/${randomUUID()}`, actor: 'student', status: 403 },
    { label: 'designs upload: anonymous', method: 'post', path: () => `/api/designs/folders/${randomUUID()}/assets`, actor: 'anonymous', status: 401 },
    { label: 'designs upload: student', method: 'post', path: () => `/api/designs/folders/${randomUUID()}/assets`, actor: 'student', status: 403 },
    { label: 'designs asset patch: anonymous', method: 'patch', path: () => `/api/designs/assets/${randomUUID()}`, actor: 'anonymous', status: 401 },
    { label: 'designs asset patch: student', method: 'patch', path: () => `/api/designs/assets/${randomUUID()}`, actor: 'student', status: 403 },
    { label: 'designs asset replace: anonymous', method: 'post', path: () => `/api/designs/assets/${randomUUID()}/replace`, actor: 'anonymous', status: 401 },
    { label: 'designs asset replace: student', method: 'post', path: () => `/api/designs/assets/${randomUUID()}/replace`, actor: 'student', status: 403 },
    { label: 'designs asset delete: anonymous', method: 'delete', path: () => `/api/designs/assets/${randomUUID()}`, actor: 'anonymous', status: 401 },
    { label: 'designs asset delete: student', method: 'delete', path: () => `/api/designs/assets/${randomUUID()}`, actor: 'student', status: 403 },
    { label: 'designs asset preview: anonymous', method: 'get', path: () => `/api/designs/assets/${randomUUID()}/preview`, actor: 'anonymous', status: 401 },
    { label: 'designs asset preview: student', method: 'get', path: () => `/api/designs/assets/${randomUUID()}/preview`, actor: 'student', status: 403 },
    { label: 'designs asset download: anonymous', method: 'get', path: () => `/api/designs/assets/${randomUUID()}/download`, actor: 'anonymous', status: 401 },
    { label: 'designs asset download: student', method: 'get', path: () => `/api/designs/assets/${randomUUID()}/download`, actor: 'student', status: 403 },
    { label: 'designs publish: anonymous', method: 'post', path: () => `/api/admin/designs/assets/${randomUUID()}/publish`, actor: 'anonymous', status: 401 },
    { label: 'designs publish: student', method: 'post', path: () => `/api/admin/designs/assets/${randomUUID()}/publish`, actor: 'student', status: 403 },
    { label: 'designs studio: admin', method: 'get', path: () => '/api/designs', actor: 'admin', status: 200 },
    // «استوديو البوستات» — `socialPosts` is open here (no TENANT_KEY = Ayman's stack).
    { label: 'social posts list: anonymous', method: 'get', path: () => '/api/admin/social/posts', actor: 'anonymous', status: 401 },
    { label: 'social posts list: student', method: 'get', path: () => '/api/admin/social/posts', actor: 'student', status: 403 },
    { label: 'social post detail: anonymous', method: 'get', path: () => `/api/admin/social/posts/${randomUUID()}`, actor: 'anonymous', status: 401 },
    { label: 'social post detail: student', method: 'get', path: () => `/api/admin/social/posts/${randomUUID()}`, actor: 'student', status: 403 },
    { label: 'social scan: anonymous', method: 'post', path: () => '/api/admin/social/scan', actor: 'anonymous', status: 401 },
    { label: 'social scan: student', method: 'post', path: () => '/api/admin/social/scan', actor: 'student', status: 403 },
    { label: 'social post patch: anonymous', method: 'patch', path: () => `/api/admin/social/posts/${randomUUID()}`, actor: 'anonymous', status: 401 },
    { label: 'social post patch: student', method: 'patch', path: () => `/api/admin/social/posts/${randomUUID()}`, actor: 'student', status: 403 },
    { label: 'social post image: anonymous', method: 'post', path: () => `/api/admin/social/posts/${randomUUID()}/image`, actor: 'anonymous', status: 401 },
    { label: 'social post image: student', method: 'post', path: () => `/api/admin/social/posts/${randomUUID()}/image`, actor: 'student', status: 403 },
    { label: 'social post publish: anonymous', method: 'post', path: () => `/api/admin/social/posts/${randomUUID()}/publish`, actor: 'anonymous', status: 401 },
    { label: 'social post publish: student', method: 'post', path: () => `/api/admin/social/posts/${randomUUID()}/publish`, actor: 'student', status: 403 },
    { label: 'social post mark published: anonymous', method: 'post', path: () => `/api/admin/social/posts/${randomUUID()}/mark-published`, actor: 'anonymous', status: 401 },
    { label: 'social post mark published: student', method: 'post', path: () => `/api/admin/social/posts/${randomUUID()}/mark-published`, actor: 'student', status: 403 },
    { label: 'social connection read: anonymous', method: 'get', path: () => '/api/admin/social/connection', actor: 'anonymous', status: 401 },
    { label: 'social connection read: student', method: 'get', path: () => '/api/admin/social/connection', actor: 'student', status: 403 },
    { label: 'social connection write: anonymous', method: 'put', path: () => '/api/admin/social/connection', actor: 'anonymous', status: 401 },
    { label: 'social connection write: student', method: 'put', path: () => '/api/admin/social/connection', actor: 'student', status: 403 },
    { label: 'social connection test: anonymous', method: 'post', path: () => '/api/admin/social/connection/test', actor: 'anonymous', status: 401 },
    { label: 'social connection test: student', method: 'post', path: () => '/api/admin/social/connection/test', actor: 'student', status: 403 },
    // The token is write-only: the admin read answers tokenSet, never the value.
    { label: 'social connection read: admin', method: 'get', path: () => '/api/admin/social/connection', actor: 'admin', status: 200 },
    { label: 'social post detail: admin, unknown', method: 'get', path: () => `/api/admin/social/posts/${randomUUID()}`, actor: 'admin', status: 404 },
    { label: 'social post detail: admin, not a uuid', method: 'get', path: () => '/api/admin/social/posts/not-a-uuid', actor: 'admin', status: 404 },
    // «يوتيوب» — `youtubeStudio` is open here (no TENANT_KEY = Ayman's stack).
    // The OAuth callback is NOT public: Google's redirect back is a top-level
    // GET that carries the SameSite=Lax session cookie, and the state is
    // bound to that session's user (`oauth-state.ts`).
    { label: 'youtube state: anonymous', method: 'get', path: () => '/api/admin/youtube', actor: 'anonymous', status: 401 },
    { label: 'youtube state: student', method: 'get', path: () => '/api/admin/youtube', actor: 'student', status: 403 },
    { label: 'youtube oauth start: anonymous', method: 'post', path: () => '/api/admin/youtube/oauth/start', actor: 'anonymous', status: 401 },
    { label: 'youtube oauth start: student', method: 'post', path: () => '/api/admin/youtube/oauth/start', actor: 'student', status: 403 },
    { label: 'youtube oauth callback: anonymous', method: 'get', path: () => '/api/admin/youtube/oauth/callback?code=x&state=y', actor: 'anonymous', status: 401 },
    { label: 'youtube oauth callback: student', method: 'get', path: () => '/api/admin/youtube/oauth/callback?code=x&state=y', actor: 'student', status: 403 },
    { label: 'youtube disconnect: anonymous', method: 'delete', path: () => '/api/admin/youtube/connection', actor: 'anonymous', status: 401 },
    { label: 'youtube disconnect: student', method: 'delete', path: () => '/api/admin/youtube/connection', actor: 'student', status: 403 },
    { label: 'youtube videos: anonymous', method: 'get', path: () => '/api/admin/youtube/videos', actor: 'anonymous', status: 401 },
    { label: 'youtube videos: student', method: 'get', path: () => '/api/admin/youtube/videos', actor: 'student', status: 403 },
    { label: 'youtube video detail: anonymous', method: 'get', path: () => '/api/admin/youtube/videos/dQw4w9WgXcQ', actor: 'anonymous', status: 401 },
    { label: 'youtube video detail: student', method: 'get', path: () => '/api/admin/youtube/videos/dQw4w9WgXcQ', actor: 'student', status: 403 },
    { label: 'youtube video update: anonymous', method: 'patch', path: () => '/api/admin/youtube/videos/dQw4w9WgXcQ', actor: 'anonymous', status: 401 },
    { label: 'youtube video update: student', method: 'patch', path: () => '/api/admin/youtube/videos/dQw4w9WgXcQ', actor: 'student', status: 403 },
    { label: 'youtube video thumbnail: anonymous', method: 'post', path: () => '/api/admin/youtube/videos/dQw4w9WgXcQ/thumbnail', actor: 'anonymous', status: 401 },
    { label: 'youtube video thumbnail: student', method: 'post', path: () => '/api/admin/youtube/videos/dQw4w9WgXcQ/thumbnail', actor: 'student', status: 403 },
    { label: 'youtube video handled: anonymous', method: 'post', path: () => '/api/admin/youtube/videos/dQw4w9WgXcQ/handled', actor: 'anonymous', status: 401 },
    { label: 'youtube video handled: student', method: 'post', path: () => '/api/admin/youtube/videos/dQw4w9WgXcQ/handled', actor: 'student', status: 403 },
    { label: 'youtube video suggest: anonymous', method: 'post', path: () => '/api/admin/youtube/videos/dQw4w9WgXcQ/suggest', actor: 'anonymous', status: 401 },
    { label: 'youtube video suggest: student', method: 'post', path: () => '/api/admin/youtube/videos/dQw4w9WgXcQ/suggest', actor: 'student', status: 403 },
    // No channel on a fresh fixture: the read answers «not connected», and a
    // callback with a forged state goes back to the screen, never to Google.
    { label: 'youtube state: admin', method: 'get', path: () => '/api/admin/youtube', actor: 'admin', status: 200 },
    { label: 'youtube oauth callback: admin, forged state', method: 'get', path: () => '/api/admin/youtube/oauth/callback?code=x&state=forged', actor: 'admin', status: 303 },
    { label: 'youtube video detail: admin, malformed id', method: 'get', path: () => '/api/admin/youtube/videos/not-an-id', actor: 'admin', status: 404 },
    // «البث المباشر» — `live` is open here (no TENANT_KEY). The admin half is
    // the social family (`social:read` / `social:publish`); the students' half
    // is any signed-in account, and WHICH broadcast it may watch is decided in
    // the service by a live grant, never by the route.
    { label: 'live state: anonymous', method: 'get', path: () => '/api/admin/live', actor: 'anonymous', status: 401 },
    { label: 'live state: student', method: 'get', path: () => '/api/admin/live', actor: 'student', status: 403 },
    { label: 'live create: anonymous', method: 'post', path: () => '/api/admin/live', actor: 'anonymous', status: 401 },
    { label: 'live create: student', method: 'post', path: () => '/api/admin/live', actor: 'student', status: 403 },
    { label: 'live one: anonymous', method: 'get', path: () => `/api/admin/live/${randomUUID()}`, actor: 'anonymous', status: 401 },
    { label: 'live one: student', method: 'get', path: () => `/api/admin/live/${randomUUID()}`, actor: 'student', status: 403 },
    { label: 'live transition: anonymous', method: 'post', path: () => `/api/admin/live/${randomUUID()}/transition`, actor: 'anonymous', status: 401 },
    { label: 'live transition: student', method: 'post', path: () => `/api/admin/live/${randomUUID()}/transition`, actor: 'student', status: 403 },
    { label: 'live delete: anonymous', method: 'delete', path: () => `/api/admin/live/${randomUUID()}`, actor: 'anonymous', status: 401 },
    { label: 'live delete: student', method: 'delete', path: () => `/api/admin/live/${randomUUID()}`, actor: 'student', status: 403 },
    { label: 'live state: admin', method: 'get', path: () => '/api/admin/live', actor: 'admin', status: 200 },
    { label: 'live one: admin, unknown', method: 'get', path: () => `/api/admin/live/${randomUUID()}`, actor: 'admin', status: 404 },
    { label: 'live now: anonymous', method: 'get', path: () => '/api/live/now', actor: 'anonymous', status: 401 },
    { label: 'live now: student', method: 'get', path: () => '/api/live/now', actor: 'student', status: 200 },
    { label: 'live watch: anonymous', method: 'get', path: () => `/api/live/${randomUUID()}`, actor: 'anonymous', status: 401 },
    { label: 'live watch: student, unknown', method: 'get', path: () => `/api/live/${randomUUID()}`, actor: 'student', status: 404 },
    // Phase 2: settings, thumbnail and the chat. The teacher's half is the
    // social family again; a student reaches only `/api/live/:id/chat*`, and
    // the service decides by the same watch check as the player.
    { label: 'live settings: anonymous', method: 'post', path: () => `/api/admin/live/${randomUUID()}/settings`, actor: 'anonymous', status: 401, body: () => ({ privacy: 'public' }) },
    { label: 'live settings: student', method: 'post', path: () => `/api/admin/live/${randomUUID()}/settings`, actor: 'student', status: 403, body: () => ({ privacy: 'public' }) },
    { label: 'live thumbnail: anonymous', method: 'post', path: () => `/api/admin/live/${randomUUID()}/thumbnail`, actor: 'anonymous', status: 401 },
    { label: 'live thumbnail: student', method: 'post', path: () => `/api/admin/live/${randomUUID()}/thumbnail`, actor: 'student', status: 403 },
    { label: 'live playlists: anonymous', method: 'get', path: () => '/api/admin/live/playlists', actor: 'anonymous', status: 401 },
    { label: 'live playlists: student', method: 'get', path: () => '/api/admin/live/playlists', actor: 'student', status: 403 },
    { label: 'live ad break: anonymous', method: 'post', path: () => `/api/admin/live/${randomUUID()}/ad-break`, actor: 'anonymous', status: 401, body: () => ({ durationSecs: 30 }) },
    { label: 'live ad break: student', method: 'post', path: () => `/api/admin/live/${randomUUID()}/ad-break`, actor: 'student', status: 403, body: () => ({ durationSecs: 30 }) },
    { label: 'live save lesson: anonymous', method: 'post', path: () => `/api/admin/live/${randomUUID()}/lesson`, actor: 'anonymous', status: 401, body: () => ({ sectionId: randomUUID(), title: 'x' }) },
    { label: 'live save lesson: student', method: 'post', path: () => `/api/admin/live/${randomUUID()}/lesson`, actor: 'student', status: 403, body: () => ({ sectionId: randomUUID(), title: 'x' }) },
    { label: 'live admin chat: anonymous', method: 'get', path: () => `/api/admin/live/${randomUUID()}/chat`, actor: 'anonymous', status: 401 },
    { label: 'live admin chat: student', method: 'get', path: () => `/api/admin/live/${randomUUID()}/chat`, actor: 'student', status: 403 },
    { label: 'live admin chat stream: anonymous', method: 'get', path: () => `/api/admin/live/${randomUUID()}/chat/stream`, actor: 'anonymous', status: 401 },
    { label: 'live admin chat stream: student', method: 'get', path: () => `/api/admin/live/${randomUUID()}/chat/stream`, actor: 'student', status: 403 },
    { label: 'live admin chat export: anonymous', method: 'get', path: () => `/api/admin/live/${randomUUID()}/chat/export`, actor: 'anonymous', status: 401 },
    { label: 'live admin chat export: student', method: 'get', path: () => `/api/admin/live/${randomUUID()}/chat/export`, actor: 'student', status: 403 },
    { label: 'live teacher post: anonymous', method: 'post', path: () => `/api/admin/live/${randomUUID()}/chat`, actor: 'anonymous', status: 401, body: () => ({ body: 'x' }) },
    { label: 'live teacher post: student', method: 'post', path: () => `/api/admin/live/${randomUUID()}/chat`, actor: 'student', status: 403, body: () => ({ body: 'x' }) },
    { label: 'live chat clear: anonymous', method: 'delete', path: () => `/api/admin/live/${randomUUID()}/chat`, actor: 'anonymous', status: 401 },
    { label: 'live chat clear: student', method: 'delete', path: () => `/api/admin/live/${randomUUID()}/chat`, actor: 'student', status: 403 },
    { label: 'live chat pin: anonymous', method: 'post', path: () => `/api/admin/live/${randomUUID()}/chat/${randomUUID()}/pin`, actor: 'anonymous', status: 401 },
    { label: 'live chat pin: student', method: 'post', path: () => `/api/admin/live/${randomUUID()}/chat/${randomUUID()}/pin`, actor: 'student', status: 403 },
    { label: 'live chat unpin: anonymous', method: 'delete', path: () => `/api/admin/live/${randomUUID()}/chat/${randomUUID()}/pin`, actor: 'anonymous', status: 401 },
    { label: 'live chat unpin: student', method: 'delete', path: () => `/api/admin/live/${randomUUID()}/chat/${randomUUID()}/pin`, actor: 'student', status: 403 },
    { label: 'live chat mute: anonymous', method: 'post', path: () => `/api/admin/live/${randomUUID()}/chat/${randomUUID()}/mute`, actor: 'anonymous', status: 401 },
    { label: 'live chat mute: student', method: 'post', path: () => `/api/admin/live/${randomUUID()}/chat/${randomUUID()}/mute`, actor: 'student', status: 403 },
    { label: 'live chat unmute: anonymous', method: 'post', path: () => `/api/admin/live/${randomUUID()}/chat/unmute`, actor: 'anonymous', status: 401, body: () => ({ userId: 'x' }) },
    { label: 'live chat unmute: student', method: 'post', path: () => `/api/admin/live/${randomUUID()}/chat/unmute`, actor: 'student', status: 403, body: () => ({ userId: 'x' }) },
    { label: 'live chat unmute all: anonymous', method: 'post', path: () => `/api/admin/live/${randomUUID()}/chat/unmute-all`, actor: 'anonymous', status: 401 },
    { label: 'live chat unmute all: student', method: 'post', path: () => `/api/admin/live/${randomUUID()}/chat/unmute-all`, actor: 'student', status: 403 },
    { label: 'live chat unmute all: admin, unknown', method: 'post', path: () => `/api/admin/live/${randomUUID()}/chat/unmute-all`, actor: 'admin', status: 404 },
    { label: 'live chat remove: anonymous', method: 'delete', path: () => `/api/admin/live/${randomUUID()}/chat/${randomUUID()}`, actor: 'anonymous', status: 401 },
    { label: 'live chat remove: student', method: 'delete', path: () => `/api/admin/live/${randomUUID()}/chat/${randomUUID()}`, actor: 'student', status: 403 },
    { label: 'live admin chat: admin, unknown', method: 'get', path: () => `/api/admin/live/${randomUUID()}/chat`, actor: 'admin', status: 404 },
    { label: 'live chat: anonymous', method: 'get', path: () => `/api/live/${randomUUID()}/chat`, actor: 'anonymous', status: 401 },
    { label: 'live chat: student, unknown', method: 'get', path: () => `/api/live/${randomUUID()}/chat`, actor: 'student', status: 404 },
    { label: 'live chat stream: anonymous', method: 'get', path: () => `/api/live/${randomUUID()}/chat/stream`, actor: 'anonymous', status: 401 },
    { label: 'live chat stream: student, unknown', method: 'get', path: () => `/api/live/${randomUUID()}/chat/stream`, actor: 'student', status: 404 },
    { label: 'live chat post: anonymous', method: 'post', path: () => `/api/live/${randomUUID()}/chat`, actor: 'anonymous', status: 401, body: () => ({ body: 'x' }) },
    { label: 'live chat post: student, unknown', method: 'post', path: () => `/api/live/${randomUUID()}/chat`, actor: 'student', status: 404, body: () => ({ body: 'x' }) },
    { label: 'designs folder detail: admin, unknown', method: 'get', path: () => `/api/designs/folders/${randomUUID()}`, actor: 'admin', status: 404 },
    { label: 'designs folder detail: admin, not a uuid', method: 'get', path: () => '/api/designs/folders/not-a-uuid', actor: 'admin', status: 404 },
    { label: 'designs download: admin, unknown', method: 'get', path: () => `/api/designs/assets/${randomUUID()}/download`, actor: 'admin', status: 404 },
    // «المونتاج» — every route closed to a student; the editor's own reach is
    // pinned in `permissions.spec.ts`. An unknown or malformed id is a 404.
    { label: 'montage list: anonymous', method: 'get', path: () => '/api/montage', actor: 'anonymous', status: 401 },
    { label: 'montage list: student', method: 'get', path: () => '/api/montage', actor: 'student', status: 403 },
    { label: 'montage upload start: anonymous', method: 'post', path: () => '/api/montage/uploads', actor: 'anonymous', status: 401, body: () => ({ title: 'x', fileName: 'x.mp4', sizeBytes: 1, contentType: 'video/mp4' }) },
    { label: 'montage upload start: student', method: 'post', path: () => '/api/montage/uploads', actor: 'student', status: 403, body: () => ({ title: 'x', fileName: 'x.mp4', sizeBytes: 1, contentType: 'video/mp4' }) },
    { label: 'montage upload resume: anonymous', method: 'post', path: () => `/api/montage/${randomUUID()}/upload/resume`, actor: 'anonymous', status: 401, body: () => ({ sizeBytes: 1 }) },
    { label: 'montage upload resume: student', method: 'post', path: () => `/api/montage/${randomUUID()}/upload/resume`, actor: 'student', status: 403, body: () => ({ sizeBytes: 1 }) },
    { label: 'montage upload complete: anonymous', method: 'post', path: () => `/api/montage/${randomUUID()}/upload/complete`, actor: 'anonymous', status: 401, body: () => ({ uploadId: 'x', parts: [{ partNumber: 1, etag: 'x' }] }) },
    { label: 'montage upload complete: student', method: 'post', path: () => `/api/montage/${randomUUID()}/upload/complete`, actor: 'student', status: 403, body: () => ({ uploadId: 'x', parts: [{ partNumber: 1, etag: 'x' }] }) },
    { label: 'montage patch: anonymous', method: 'patch', path: () => `/api/montage/${randomUUID()}`, actor: 'anonymous', status: 401, body: () => ({ title: 'x' }) },
    { label: 'montage patch: student', method: 'patch', path: () => `/api/montage/${randomUUID()}`, actor: 'student', status: 403, body: () => ({ title: 'x' }) },
    { label: 'montage delete: anonymous', method: 'delete', path: () => `/api/montage/${randomUUID()}`, actor: 'anonymous', status: 401 },
    { label: 'montage delete: student', method: 'delete', path: () => `/api/montage/${randomUUID()}`, actor: 'student', status: 403 },
    { label: 'montage download: anonymous', method: 'get', path: () => `/api/montage/${randomUUID()}/download`, actor: 'anonymous', status: 401 },
    { label: 'montage download: student', method: 'get', path: () => `/api/montage/${randomUUID()}/download`, actor: 'student', status: 403 },
    { label: 'montage watch: anonymous', method: 'get', path: () => `/api/montage/${randomUUID()}/watch`, actor: 'anonymous', status: 401 },
    { label: 'montage watch: student', method: 'get', path: () => `/api/montage/${randomUUID()}/watch`, actor: 'student', status: 403 },
    { label: 'montage targets: anonymous', method: 'get', path: () => '/api/admin/montage/targets', actor: 'anonymous', status: 401 },
    { label: 'montage targets: student', method: 'get', path: () => '/api/admin/montage/targets', actor: 'student', status: 403 },
    { label: 'montage publish: anonymous', method: 'post', path: () => `/api/admin/montage/${randomUUID()}/publish`, actor: 'anonymous', status: 401, body: () => ({ lessonId: randomUUID() }) },
    { label: 'montage publish: student', method: 'post', path: () => `/api/admin/montage/${randomUUID()}/publish`, actor: 'student', status: 403, body: () => ({ lessonId: randomUUID() }) },
    { label: 'montage editors list: anonymous', method: 'get', path: () => '/api/admin/montage/editors', actor: 'anonymous', status: 401 },
    { label: 'montage editors list: student', method: 'get', path: () => '/api/admin/montage/editors', actor: 'student', status: 403 },
    { label: 'montage editor create: anonymous', method: 'post', path: () => '/api/admin/montage/editors', actor: 'anonymous', status: 401, body: () => ({ name: 'مونتير', phone: '01500000999', password: 'montage2026' }) },
    { label: 'montage editor create: student', method: 'post', path: () => '/api/admin/montage/editors', actor: 'student', status: 403, body: () => ({ name: 'مونتير', phone: '01500000999', password: 'montage2026' }) },
    { label: 'montage editor password: anonymous', method: 'post', path: () => '/api/admin/montage/editors/x/password', actor: 'anonymous', status: 401, body: () => ({ password: 'montage2026' }) },
    { label: 'montage editor password: student', method: 'post', path: () => '/api/admin/montage/editors/x/password', actor: 'student', status: 403, body: () => ({ password: 'montage2026' }) },
    { label: 'montage editor disable: anonymous', method: 'post', path: () => '/api/admin/montage/editors/x/disable', actor: 'anonymous', status: 401 },
    { label: 'montage editor disable: student', method: 'post', path: () => '/api/admin/montage/editors/x/disable', actor: 'student', status: 403 },
    { label: 'montage editor enable: anonymous', method: 'post', path: () => '/api/admin/montage/editors/x/enable', actor: 'anonymous', status: 401 },
    { label: 'montage editor enable: student', method: 'post', path: () => '/api/admin/montage/editors/x/enable', actor: 'student', status: 403 },
    // ── «حجز السناتر» ──────────────────────────────────────────────────────
    // The dashboard half is `center:read`/`center:write`; the centre owner's
    // panel is `center-portal:read`, which only `center_manager` (and the
    // wildcard admin) holds. The public half follows the guest book order:
    // `@Public()`, and every row below 404s/409s on the business rule — proof
    // the route has no session gate, not that the id belongs to anyone.
    { label: 'center reservations list: anonymous', method: 'get', path: () => '/api/admin/center-reservations', actor: 'anonymous', status: 401 },
    { label: 'center reservations list: student', method: 'get', path: () => '/api/admin/center-reservations', actor: 'student', status: 403 },
    { label: 'center reservations setup: anonymous', method: 'get', path: () => '/api/admin/center-reservations/setup', actor: 'anonymous', status: 401 },
    { label: 'center reservations setup: student', method: 'get', path: () => '/api/admin/center-reservations/setup', actor: 'student', status: 403 },
    { label: 'center reservations settings: anonymous', method: 'put', path: () => '/api/admin/center-reservations/settings', actor: 'anonymous', status: 401, body: () => ({ isOpen: false, headline: null, note: null, grades: ['bac1'], askTrack: true, askSystem: true, askGender: true, payPercent: 50 }) },
    { label: 'center reservations settings: student', method: 'put', path: () => '/api/admin/center-reservations/settings', actor: 'student', status: 403, body: () => ({ isOpen: false, headline: null, note: null, grades: ['bac1'], askTrack: true, askSystem: true, askGender: true, payPercent: 50 }) },
    { label: 'center reservations center patch: anonymous', method: 'patch', path: () => `/api/admin/center-reservations/centers/${randomUUID()}`, actor: 'anonymous', status: 401, body: () => ({ reservationsOpen: false }) },
    { label: 'center reservations center patch: student', method: 'patch', path: () => `/api/admin/center-reservations/centers/${randomUUID()}`, actor: 'student', status: 403, body: () => ({ reservationsOpen: false }) },
    { label: 'center manager create: anonymous', method: 'post', path: () => '/api/admin/center-reservations/managers', actor: 'anonymous', status: 401, body: () => ({ centerId: randomUUID(), name: 'صاحب سنتر', phone: '01500000998', password: 'center2026' }) },
    { label: 'center manager create: student', method: 'post', path: () => '/api/admin/center-reservations/managers', actor: 'student', status: 403, body: () => ({ centerId: randomUUID(), name: 'صاحب سنتر', phone: '01500000998', password: 'center2026' }) },
    { label: 'center manager password: anonymous', method: 'post', path: () => '/api/admin/center-reservations/managers/x/password', actor: 'anonymous', status: 401, body: () => ({ password: 'center2026' }) },
    { label: 'center manager password: student', method: 'post', path: () => '/api/admin/center-reservations/managers/x/password', actor: 'student', status: 403, body: () => ({ password: 'center2026' }) },
    { label: 'center manager disable: anonymous', method: 'post', path: () => '/api/admin/center-reservations/managers/x/disable', actor: 'anonymous', status: 401 },
    { label: 'center manager disable: student', method: 'post', path: () => '/api/admin/center-reservations/managers/x/disable', actor: 'student', status: 403 },
    { label: 'center manager enable: anonymous', method: 'post', path: () => '/api/admin/center-reservations/managers/x/enable', actor: 'anonymous', status: 401 },
    { label: 'center manager enable: student', method: 'post', path: () => '/api/admin/center-reservations/managers/x/enable', actor: 'student', status: 403 },
    { label: 'center reservation screenshot: anonymous', method: 'get', path: () => `/api/admin/center-reservations/${randomUUID()}/screenshot`, actor: 'anonymous', status: 401 },
    { label: 'center reservation screenshot: student', method: 'get', path: () => `/api/admin/center-reservations/${randomUUID()}/screenshot`, actor: 'student', status: 403 },
    { label: 'center reservation review: anonymous', method: 'post', path: () => `/api/admin/center-reservations/${randomUUID()}/review`, actor: 'anonymous', status: 401, body: () => ({ action: 'confirm' }) },
    { label: 'center reservation review: student', method: 'post', path: () => `/api/admin/center-reservations/${randomUUID()}/review`, actor: 'student', status: 403, body: () => ({ action: 'confirm' }) },
    { label: 'center reservation delete: anonymous', method: 'delete', path: () => `/api/admin/center-reservations/${randomUUID()}`, actor: 'anonymous', status: 401 },
    { label: 'center reservation delete: student', method: 'delete', path: () => `/api/admin/center-reservations/${randomUUID()}`, actor: 'student', status: 403 },
    { label: 'center portal: anonymous', method: 'get', path: () => '/api/center-portal', actor: 'anonymous', status: 401 },
    { label: 'center portal: student', method: 'get', path: () => '/api/center-portal', actor: 'student', status: 403 },
    { label: 'center portal screenshot: anonymous', method: 'get', path: () => `/api/center-portal/reservations/${randomUUID()}/screenshot`, actor: 'anonymous', status: 401 },
    { label: 'center portal screenshot: student', method: 'get', path: () => `/api/center-portal/reservations/${randomUUID()}/screenshot`, actor: 'student', status: 403 },
    { label: 'center reservations list: admin', method: 'get', path: () => '/api/admin/center-reservations', actor: 'admin', status: 200 },
    { label: 'center reservations setup: admin', method: 'get', path: () => '/api/admin/center-reservations/setup', actor: 'admin', status: 200 },
    { label: 'center manager password: admin, not a manager', method: 'post', path: () => '/api/admin/center-reservations/managers/no-such-user/password', actor: 'admin', status: 404, body: () => ({ password: 'center2026' }) },
    // The admin holds the permission by wildcard but has no `center_managers`
    // row — the panel resolves the centre from that row alone.
    { label: 'center portal: admin, no centre', method: 'get', path: () => '/api/center-portal', actor: 'admin', status: 404 },
    { label: 'center reservation config: anonymous', method: 'get', path: () => '/api/center-reservations/config', actor: 'anonymous', status: 200 },
    {
      label: 'center reservation create: anonymous, page closed',
      method: 'post',
      path: () => '/api/center-reservations',
      actor: 'anonymous',
      // The settings row defaults to closed, so a valid form reaches the
      // service and is refused there — no 401 on the way.
      body: () => ({ centerId: randomUUID(), slotId: randomUUID(), fullName: 'طالب تجربة الحجز', phone: '01012345678', gradeSlug: 'bac1', track: 'arabic', system: 'general', gender: 'female' }),
      status: 409,
    },
    {
      label: 'center reservation payment: anonymous, unknown reservation',
      method: 'post',
      path: () => `/api/center-reservations/${randomUUID()}/payment`,
      actor: 'anonymous',
      body: () => ({ method: 'instapay', senderPhone: '01012345678', screenshotKey: 'center-reservation-proof/00/00000000-0000-0000-0000-000000000000.webp' }),
      status: 404,
    },
    { label: 'center reservation confirm: anonymous, unknown reservation', method: 'post', path: () => `/api/center-reservations/${randomUUID()}/confirm`, actor: 'anonymous', status: 404 },
    { label: 'center reservation claim: anonymous', method: 'post', path: () => `/api/center-reservations/${randomUUID()}/claim`, actor: 'anonymous', status: 401 },
    // A student holds `profile:write`; an id that matches nothing is a 404.
    { label: 'center reservation claim: student, unknown reservation', method: 'post', path: () => `/api/center-reservations/${randomUUID()}/claim`, actor: 'student', status: 404 },
    { label: 'center reservation get: anonymous, unknown reservation', method: 'get', path: () => `/api/center-reservations/${randomUUID()}`, actor: 'anonymous', status: 404 },
    { label: 'montage editors list: admin', method: 'get', path: () => '/api/admin/montage/editors', actor: 'admin', status: 200 },
    // A student's id is not an editor's: the password route refuses it as unknown.
    { label: 'montage editor password: admin, not an editor', method: 'post', path: () => '/api/admin/montage/editors/no-such-user/password', actor: 'admin', status: 404, body: () => ({ password: 'montage2026' }) },
    { label: 'montage list: admin', method: 'get', path: () => '/api/montage', actor: 'admin', status: 200 },
    { label: 'montage targets: admin', method: 'get', path: () => '/api/admin/montage/targets', actor: 'admin', status: 200 },
    { label: 'montage download: admin, unknown', method: 'get', path: () => `/api/montage/${randomUUID()}/download`, actor: 'admin', status: 404 },
    { label: 'montage download: admin, not a uuid', method: 'get', path: () => '/api/montage/not-a-uuid/download', actor: 'admin', status: 404 },
    { label: 'montage watch: admin, unknown', method: 'get', path: () => `/api/montage/${randomUUID()}/watch`, actor: 'admin', status: 404 },
    // «اختبارات مجانية» — two public reads, and the admin side on the question
    // bank's own permissions (`question:read` / `question:write`).
    { label: 'practice public list: anonymous', method: 'get', path: () => '/api/practice/sets', actor: 'anonymous', status: 200 },
    // The set itself — questions AND key — is for signed-in visitors only
    // (2026-12-11): an anonymous read is a 401 whether the lesson exists or
    // not, and a student gets past the session gate to the service's own
    // «published only» filter.
    { label: 'practice set: anonymous', method: 'get', path: () => '/api/practice/sets/1/arabic/99-99', actor: 'anonymous', status: 401 },
    { label: 'practice set: anonymous, a DRAFT set', method: 'get', path: () => `/api/practice/sets/2/languages/${practiceLessonCode}`, actor: 'anonymous', status: 401 },
    { label: 'practice set: student, no such lesson', method: 'get', path: () => '/api/practice/sets/1/arabic/99-99', actor: 'student', status: 404 },
    { label: 'practice set: student, a DRAFT set', method: 'get', path: () => `/api/practice/sets/2/languages/${practiceLessonCode}`, actor: 'student', status: 404 },
    { label: 'practice admin list: anonymous', method: 'get', path: () => '/api/admin/practice/sets', actor: 'anonymous', status: 401 },
    { label: 'practice admin list: student', method: 'get', path: () => '/api/admin/practice/sets', actor: 'student', status: 403 },
    { label: 'practice admin list: admin', method: 'get', path: () => '/api/admin/practice/sets', actor: 'admin', status: 200 },
    { label: 'practice admin detail: student', method: 'get', path: () => `/api/admin/practice/sets/${practiceSetId}`, actor: 'student', status: 403 },
    { label: 'practice admin detail: admin', method: 'get', path: () => `/api/admin/practice/sets/${practiceSetId}`, actor: 'admin', status: 200 },
    { label: 'practice create: anonymous', method: 'post', path: () => '/api/admin/practice/sets', actor: 'anonymous', status: 401 },
    { label: 'practice create: student', method: 'post', path: () => '/api/admin/practice/sets', actor: 'student', status: 403 },
    { label: 'practice patch: anonymous', method: 'patch', path: () => `/api/admin/practice/sets/${practiceSetId}`, actor: 'anonymous', status: 401 },
    { label: 'practice patch: student', method: 'patch', path: () => `/api/admin/practice/sets/${practiceSetId}`, actor: 'student', status: 403 },
    { label: 'practice delete: anonymous', method: 'delete', path: () => `/api/admin/practice/sets/${practiceSetId}`, actor: 'anonymous', status: 401 },
    { label: 'practice delete: student', method: 'delete', path: () => `/api/admin/practice/sets/${practiceSetId}`, actor: 'student', status: 403 },
    { label: 'practice add questions: anonymous', method: 'post', path: () => `/api/admin/practice/sets/${practiceSetId}/questions`, actor: 'anonymous', status: 401 },
    { label: 'practice add questions: student', method: 'post', path: () => `/api/admin/practice/sets/${practiceSetId}/questions`, actor: 'student', status: 403 },
    { label: 'practice reorder: anonymous', method: 'put', path: () => `/api/admin/practice/sets/${practiceSetId}/order`, actor: 'anonymous', status: 401 },
    { label: 'practice reorder: student', method: 'put', path: () => `/api/admin/practice/sets/${practiceSetId}/order`, actor: 'student', status: 403 },
    { label: 'practice question patch: anonymous', method: 'patch', path: () => `/api/admin/practice/questions/${practiceQuestionId}`, actor: 'anonymous', status: 401 },
    { label: 'practice question patch: student', method: 'patch', path: () => `/api/admin/practice/questions/${practiceQuestionId}`, actor: 'student', status: 403 },
    { label: 'practice question delete: anonymous', method: 'delete', path: () => `/api/admin/practice/questions/${practiceQuestionId}`, actor: 'anonymous', status: 401 },
    { label: 'practice question delete: student', method: 'delete', path: () => `/api/admin/practice/questions/${practiceQuestionId}`, actor: 'student', status: 403 },

    // ── Role grants — admin only, in BOTH directions ──
    //
    // The route that hands out permissions is the one route where a 403 for
    // the wrong caller is the whole feature: an `owner` who could reach it
    // could grant themselves everything the baseline deliberately withholds.
    { label: 'role grants read: anonymous', method: 'get', path: () => '/api/admin/roles/owner/permissions', actor: 'anonymous', status: 401 },
    { label: 'role grants read: student', method: 'get', path: () => '/api/admin/roles/owner/permissions', actor: 'student', status: 403 },
    { label: 'role grants read: admin', method: 'get', path: () => '/api/admin/roles/owner/permissions', actor: 'admin', status: 200 },
    { label: 'role grants write: anonymous', method: 'put', path: () => '/api/admin/roles/owner/permissions', actor: 'anonymous', status: 401, body: () => ({ permissions: [] }) },
    { label: 'role grants write: student', method: 'put', path: () => '/api/admin/roles/owner/permissions', actor: 'student', status: 403, body: () => ({ permissions: [] }) },
    {
      label: 'role grants write: admin',
      method: 'put',
      path: () => '/api/admin/roles/owner/permissions',
      actor: 'admin',
      status: 200,
      /*
       * ⚠️ `news:publish` — the only kind of thing still openable.
       *
       * This row proves an admin may WRITE the grant table at all, so its body
       * has to name something the owner does not already hold; the route
       * rejects a permission the role has, and the row then answers 400 and
       * reads like a broken endpoint rather than a stale fixture. It was
       * `payment:read`, then `audit:read`; since the owner baseline became
       * «everything but articles», only `news:*` is left to grant.
       */
      body: () => ({ permissions: ['news:publish'] }),
    },
    // `admin` is not a grantable role — it already holds everything, so a row
    // for it would change nothing and reads like it might.
    { label: 'role grants write: admin role is not grantable', method: 'put', path: () => '/api/admin/roles/admin/permissions', actor: 'admin', status: 400, body: () => ({ permissions: [] }) },
    // And the loop the whole design exists to not close.
    { label: 'role grants write: cannot grant role:grant', method: 'put', path: () => '/api/admin/roles/owner/permissions', actor: 'admin', status: 400, body: () => ({ permissions: ['role:grant'] }) },

    // ── صلاحيات حساب بعينه — «المساعد ده يشوف إيه» ──
    //
    // `staff:manage`، نفس الصلاحية اللي بتضيف الفرد وبتشيله. ومقفولة على
    // `admin` زي أختها: حد يوصل للشاشة دي يقدر يفتح على نفسه كل حاجة.
    { label: 'staff permissions read: anonymous', method: 'get', path: () => `/api/admin/staff/${studentId}/permissions`, actor: 'anonymous', status: 401 },
    { label: 'staff permissions read: student', method: 'get', path: () => `/api/admin/staff/${studentId}/permissions`, actor: 'student', status: 403 },
    { label: 'staff permissions read: admin', method: 'get', path: () => `/api/admin/staff/${studentId}/permissions`, actor: 'admin', status: 200 },
    { label: 'staff permissions write: anonymous', method: 'put', path: () => `/api/admin/staff/${studentId}/permissions`, actor: 'anonymous', status: 401, body: () => ({ permissions: [] }) },
    { label: 'staff permissions write: student', method: 'put', path: () => `/api/admin/staff/${studentId}/permissions`, actor: 'student', status: 403, body: () => ({ permissions: [] }) },
    // ⚠️ ٤٠٠ مش ٢٠٠، والسبب إن الصف ده هو اللي كشف الحتة دي: أول ما كتب
    // `[]` على حساب طالب، اتكتبله «اقفل» لكل حاجة في أساسه، وإحدى عشر تست
    // بعده وقعوا بـ403. على البرودكشن ده كان طالب بيتقفل عليه حسابه من غير
    // أي شاشة تقول ليه. الراوت بقى بيرفض أي حساب مش من الفريق.
    { label: 'staff permissions write: refuses an account that is not staff', method: 'put', path: () => `/api/admin/staff/${studentId}/permissions`, actor: 'admin', status: 400, body: () => ({ permissions: [] }) },
    // حساب مش موجود = ٤٠٤، مش ٥٠٠ ولا صف يتكتب على معرّف مخترع.
    { label: 'staff permissions read: unknown account', method: 'get', path: () => '/api/admin/staff/nobody-at-all/permissions', actor: 'admin', status: 404 },
    // ⚠️ صلاحية مش في الكتالوج بترجع ٤٠٠ — صف زيها كان هيتكتب ويفضل مالوش
    // أثر للأبد، والشاشة تقول إن القرار اتاخد.
    { label: 'staff permissions write: rejects a permission that is not in the catalogue', method: 'put', path: () => `/api/admin/staff/${studentId}/permissions`, actor: 'admin', status: 400, body: () => ({ permissions: ['not:a-real-permission'] }) },
    // ⚠️ مفيش حد يدّي حاجة هو نفسه مش ماسكها. `admin` ماسك كل حاجة فالصف ده
    // مايقدرش يوريه — التست الحقيقي للتصعيد في `user-permissions.spec.ts`،
    // اللي بيشغّل الفحص بأكتر من ماسك. الصف هنا عشان الراوت مايفضلش من غير
    // تغطية للحالة.
    { label: 'staff permissions write: admin holds everything, so nothing is escalation', method: 'put', path: () => `/api/admin/staff/${studentId}/permissions`, actor: 'admin', status: 400, body: () => ({ permissions: ['role:grant'] }) },
    // ⚠️ ومفيش حد يعدّل صلاحيات نفسه. الشاشة بتخبّي الزرار، بس الشاشة مش
    // الحارس — وعلى ستاكات المدرّسين التانيين الحساب الوحيد هو المدرّس
    // نفسه برول `owner`، ومفيش `admin` يرجّعه لو قفل على نفسه.
    { label: 'staff permissions write: refuses to edit your own account', method: 'put', path: () => `/api/admin/staff/${adminId}/permissions`, actor: 'admin', status: 400, body: () => ({ permissions: [] }) },

    // ── Entitlements — one public read, and no write anywhere ──
    //
    // مافيش صف كتابة لأن مافيش راوت كتابة: القيم بتيجي من مستند موقّع في
    // البيئة، مش من جدول. ده مقصود — الجدول كان هيبقى في قاعدة المدرّس،
    // وهو ماسك `flags:write` عليها.
    { label: 'entitlements: anonymous', method: 'get', path: () => '/api/entitlements', actor: 'anonymous', status: 200 },
    { label: 'entitlements: student', method: 'get', path: () => '/api/entitlements', actor: 'student', status: 200 },

    // ── Flags — one public read, admin-only read/write ──
    { label: 'flags public: anonymous', method: 'get', path: () => '/api/flags', actor: 'anonymous', status: 200 },
    { label: 'flags admin read: anonymous', method: 'get', path: () => '/api/admin/flags', actor: 'anonymous', status: 401 },
    { label: 'flags admin read: student', method: 'get', path: () => '/api/admin/flags', actor: 'student', status: 403 },
    { label: 'flags admin read: admin', method: 'get', path: () => '/api/admin/flags', actor: 'admin', status: 200 },
    { label: 'flags write: anonymous', method: 'patch', path: () => `/api/admin/flags/${FLAG_KEY}`, actor: 'anonymous', status: 401 },
    { label: 'flags write: student', method: 'patch', path: () => `/api/admin/flags/${FLAG_KEY}`, actor: 'student', status: 403 },
    {
      label: 'flags write: admin',
      method: 'patch',
      path: () => `/api/admin/flags/${FLAG_KEY}`,
      actor: 'admin',
      status: 200,
      body: () => ({ enabled: true }),
    },

    // ── Audit — admin-only, read-only surface ──
    { label: 'audit verify: anonymous', method: 'get', path: () => '/api/admin/audit/verify', actor: 'anonymous', status: 401 },
    { label: 'audit verify: student', method: 'get', path: () => '/api/admin/audit/verify', actor: 'student', status: 403 },
    { label: 'audit verify: admin', method: 'get', path: () => '/api/admin/audit/verify', actor: 'admin', status: 200 },
    { label: 'audit list: anonymous', method: 'get', path: () => '/api/admin/audit', actor: 'anonymous', status: 401 },
    { label: 'audit list: student', method: 'get', path: () => '/api/admin/audit', actor: 'student', status: 403 },
    { label: 'audit list: admin', method: 'get', path: () => '/api/admin/audit', actor: 'admin', status: 200 },
    // ── التحليلات — cohort analytics. Read-only, `analytics:read`, admin-only.
    //
    // The `admin: 200` rows are doing double duty on purpose: this module is
    // almost entirely hand-written SQL (percentile_cont, width_bucket, lateral
    // joins), and a typo in any of it is a 500 that no unit test can see. A
    // matrix row that demands a 200 from a real Postgres is the cheapest
    // possible proof that every one of those statements parses and runs.
    { label: 'analytics overview: anonymous', method: 'get', path: () => '/api/admin/analytics/overview', actor: 'anonymous', status: 401 },
    { label: 'analytics overview: student', method: 'get', path: () => '/api/admin/analytics/overview', actor: 'student', status: 403 },
    { label: 'analytics overview: admin', method: 'get', path: () => '/api/admin/analytics/overview', actor: 'admin', status: 200 },
    { label: 'analytics courses: anonymous', method: 'get', path: () => '/api/admin/analytics/courses', actor: 'anonymous', status: 401 },
    { label: 'analytics courses: student', method: 'get', path: () => '/api/admin/analytics/courses', actor: 'student', status: 403 },
    { label: 'analytics courses: admin', method: 'get', path: () => '/api/admin/analytics/courses', actor: 'admin', status: 200 },
    { label: 'analytics lessons: anonymous', method: 'get', path: () => '/api/admin/analytics/lessons', actor: 'anonymous', status: 401 },
    { label: 'analytics lessons: student', method: 'get', path: () => '/api/admin/analytics/lessons', actor: 'student', status: 403 },
    { label: 'analytics lessons: admin', method: 'get', path: () => '/api/admin/analytics/lessons', actor: 'admin', status: 200 },
    { label: 'analytics lesson detail: student', method: 'get', path: () => `/api/admin/analytics/lessons/${lessonId}`, actor: 'student', status: 403 },
    { label: 'analytics lesson detail: admin', method: 'get', path: () => `/api/admin/analytics/lessons/${lessonId}`, actor: 'admin', status: 200 },
    { label: 'analytics students: anonymous', method: 'get', path: () => '/api/admin/analytics/students', actor: 'anonymous', status: 401 },
    { label: 'analytics students: student', method: 'get', path: () => '/api/admin/analytics/students', actor: 'student', status: 403 },
    { label: 'analytics students: admin', method: 'get', path: () => '/api/admin/analytics/students', actor: 'admin', status: 200 },
    { label: 'analytics student detail: student', method: 'get', path: () => `/api/admin/analytics/students/${studentId}`, actor: 'student', status: 403 },
    { label: 'analytics student detail: admin', method: 'get', path: () => `/api/admin/analytics/students/${studentId}`, actor: 'admin', status: 200 },
    { label: 'analytics export lessons: student', method: 'get', path: () => '/api/admin/analytics/export/lessons.csv', actor: 'student', status: 403 },
    { label: 'analytics export lessons: admin', method: 'get', path: () => '/api/admin/analytics/export/lessons.csv', actor: 'admin', status: 200 },
    { label: 'analytics export students: student', method: 'get', path: () => '/api/admin/analytics/export/students.csv', actor: 'student', status: 403 },
    { label: 'analytics export students: admin', method: 'get', path: () => '/api/admin/analytics/export/students.csv', actor: 'admin', status: 200 },
    { label: 'analytics export roster: student', method: 'get', path: () => `/api/admin/analytics/lessons/${lessonId}/roster.csv`, actor: 'student', status: 403 },
    { label: 'analytics export roster: admin', method: 'get', path: () => `/api/admin/analytics/lessons/${lessonId}/roster.csv`, actor: 'admin', status: 200 },
    // «إحصائيات الفيديو». Same permission, same double duty: the admin 200 on
    // the list runs the GROUPING/UNION SQL end to end. This fixture has no
    // video lesson, so the detail's admin row asks for a well-formed key that
    // names nothing — a 404, which is a mounted, authorized route answering
    // «مش موجود», never a 403.
    { label: 'analytics videos: anonymous', method: 'get', path: () => '/api/admin/analytics/videos?period=28d', actor: 'anonymous', status: 401 },
    { label: 'analytics videos: student', method: 'get', path: () => '/api/admin/analytics/videos?period=28d', actor: 'student', status: 403 },
    { label: 'analytics videos: admin', method: 'get', path: () => '/api/admin/analytics/videos?period=28d', actor: 'admin', status: 200 },
    { label: 'analytics video detail: anonymous', method: 'get', path: () => `/api/admin/analytics/videos/upload-${'a'.repeat(32)}`, actor: 'anonymous', status: 401 },
    { label: 'analytics video detail: student', method: 'get', path: () => `/api/admin/analytics/videos/upload-${'a'.repeat(32)}`, actor: 'student', status: 403 },
    { label: 'analytics video detail: admin, no such video', method: 'get', path: () => `/api/admin/analytics/videos/upload-${'a'.repeat(32)}?period=all`, actor: 'admin', status: 404 },
    { label: 'analytics export videos: anonymous', method: 'get', path: () => '/api/admin/analytics/export/videos.csv', actor: 'anonymous', status: 401 },
    { label: 'analytics export videos: student', method: 'get', path: () => '/api/admin/analytics/export/videos.csv', actor: 'student', status: 403 },
    { label: 'analytics export videos: admin', method: 'get', path: () => '/api/admin/analytics/export/videos.csv?period=all', actor: 'admin', status: 200 },
    { label: 'analytics xlsx lessons: anonymous', method: 'get', path: () => '/api/admin/analytics/export/lessons.xlsx', actor: 'anonymous', status: 401 },
    { label: 'analytics xlsx lessons: student', method: 'get', path: () => '/api/admin/analytics/export/lessons.xlsx', actor: 'student', status: 403 },
    { label: 'analytics xlsx lessons: admin', method: 'get', path: () => '/api/admin/analytics/export/lessons.xlsx', actor: 'admin', status: 200 },
    { label: 'analytics xlsx students: anonymous', method: 'get', path: () => '/api/admin/analytics/export/students.xlsx', actor: 'anonymous', status: 401 },
    { label: 'analytics xlsx students: student', method: 'get', path: () => '/api/admin/analytics/export/students.xlsx', actor: 'student', status: 403 },
    { label: 'analytics xlsx students: admin', method: 'get', path: () => '/api/admin/analytics/export/students.xlsx', actor: 'admin', status: 200 },
    { label: 'analytics xlsx videos: anonymous', method: 'get', path: () => '/api/admin/analytics/export/videos.xlsx?period=all', actor: 'anonymous', status: 401 },
    { label: 'analytics xlsx videos: student', method: 'get', path: () => '/api/admin/analytics/export/videos.xlsx?period=all', actor: 'student', status: 403 },
    { label: 'analytics xlsx videos: admin', method: 'get', path: () => '/api/admin/analytics/export/videos.xlsx?period=all', actor: 'admin', status: 200 },
    { label: 'analytics xlsx roster: anonymous', method: 'get', path: () => `/api/admin/analytics/lessons/${lessonId}/roster.xlsx`, actor: 'anonymous', status: 401 },
    { label: 'analytics xlsx roster: student', method: 'get', path: () => `/api/admin/analytics/lessons/${lessonId}/roster.xlsx`, actor: 'student', status: 403 },
    { label: 'analytics xlsx roster: admin', method: 'get', path: () => `/api/admin/analytics/lessons/${lessonId}/roster.xlsx`, actor: 'admin', status: 200 },

    // «الأوائل» — `analytics:read` زي اللي فوقه، بس الكونترولر جوّه
    // `ProgressModule` جنب `/api/me/rank` عشان يقرا نفس الكاش. صف الأدمن على
    // القايمة بيشغّل كويري الدفعة والتابات للآخر؛ وعلى الشريحة بطالب الفيكستشر.
    { label: 'leaderboard: anonymous', method: 'get', path: () => '/api/admin/leaderboard', actor: 'anonymous', status: 401 },
    { label: 'leaderboard: student', method: 'get', path: () => '/api/admin/leaderboard', actor: 'student', status: 403 },
    { label: 'leaderboard: admin', method: 'get', path: () => '/api/admin/leaderboard', actor: 'admin', status: 200 },
    { label: 'leaderboard: admin, bad page size', method: 'get', path: () => '/api/admin/leaderboard?perPage=25', actor: 'admin', status: 400 },
    { label: 'leaderboard student rank: anonymous', method: 'get', path: () => `/api/admin/leaderboard/students/${studentId}`, actor: 'anonymous', status: 401 },
    { label: 'leaderboard student rank: student', method: 'get', path: () => `/api/admin/leaderboard/students/${studentId}`, actor: 'student', status: 403 },
    { label: 'leaderboard student rank: admin', method: 'get', path: () => `/api/admin/leaderboard/students/${studentId}`, actor: 'admin', status: 200 },

    // ── Vodafone Cash course subscriptions ──────────────────────────────
    // `POST /api/payments/screenshot` is the multipart route and is a
    // documented gap below, same reasoning as `POST /api/media`. These are
    // the plain-JSON/plain-GET routes around it.
    { label: 'payment submit: anonymous', method: 'post', path: () => '/api/payments/submissions', actor: 'anonymous', status: 401 },
    {
      label: 'payment submit: student, unknown course',
      method: 'post',
      path: () => '/api/payments/submissions',
      actor: 'student',
      // Passes the `payment:submit` gate and reaches `PaymentsService.submit`,
      // which 404s a course id that does not exist — proof the permission
      // check runs, not a business-logic assertion.
      body: () => ({
        courseId: randomUUID(),
        plan: 'monthly',
        senderPhone: '+201012345678',
        screenshotKey: 'payment-proof/00/nonexistent.webp',
      }),
      status: 404,
    },
    // «ادفع من المحفظة» — the same `payment:submit` gate as the claim above.
    { label: 'wallet purchase: anonymous', method: 'post', path: () => '/api/payments/wallet-purchase', actor: 'anonymous', status: 401 },
    {
      label: 'wallet purchase: student, unknown course',
      method: 'post',
      path: () => '/api/payments/wallet-purchase',
      actor: 'student',
      // Through the gate, then 404 on a course that does not exist — before
      // any money is touched.
      body: () => ({ courseId: randomUUID(), plan: 'monthly', idempotencyKey: randomUUID() }),
      status: 404,
    },
    // «المحفظة» — the student's own wallet, `payment:submit`, id off the session.
    { label: 'wallet mine: anonymous', method: 'get', path: () => '/api/wallet', actor: 'anonymous', status: 401 },
    { label: 'wallet mine: student', method: 'get', path: () => '/api/wallet', actor: 'student', status: 200 },
    { label: 'wallet balance: anonymous', method: 'get', path: () => '/api/wallet/balance', actor: 'anonymous', status: 401 },
    { label: 'wallet balance: student', method: 'get', path: () => '/api/wallet/balance', actor: 'student', status: 200 },
    { label: 'wallet top-up: anonymous', method: 'post', path: () => '/api/wallet/topups', actor: 'anonymous', status: 401 },
    {
      label: 'wallet top-up: student, foreign screenshot key',
      method: 'post',
      path: () => '/api/wallet/topups',
      actor: 'student',
      // Through the gate and refused by the service's own key check — a
      // request whose picture did not come from the payment upload.
      body: () => ({ method: 'instapay', amountCents: 10000, sender: 'someone@instapay', screenshotKey: 'covers/x.webp' }),
      status: 400,
    },
    // «شحن المحفظة» — `payment:read` to look, `payment:review` to move money.
    { label: 'admin wallets search: anonymous', method: 'get', path: () => '/api/admin/wallets', actor: 'anonymous', status: 401 },
    { label: 'admin wallets search: student', method: 'get', path: () => '/api/admin/wallets', actor: 'student', status: 403 },
    { label: 'admin wallets search: admin', method: 'get', path: () => '/api/admin/wallets?q=zz', actor: 'admin', status: 200 },
    { label: 'admin wallet: anonymous', method: 'get', path: () => `/api/admin/wallets/${randomUUID()}`, actor: 'anonymous', status: 401 },
    { label: 'admin wallet: student', method: 'get', path: () => `/api/admin/wallets/${randomUUID()}`, actor: 'student', status: 403 },
    { label: 'admin wallet activity: anonymous', method: 'get', path: () => '/api/admin/wallets/activity', actor: 'anonymous', status: 401 },
    { label: 'admin wallet activity: student', method: 'get', path: () => '/api/admin/wallets/activity', actor: 'student', status: 403 },
    { label: 'admin wallet: admin, unknown student', method: 'get', path: () => `/api/admin/wallets/${randomUUID()}`, actor: 'admin', status: 404 },
    { label: 'admin wallet credit: anonymous', method: 'post', path: () => `/api/admin/wallets/${randomUUID()}/credit`, actor: 'anonymous', status: 401 },
    { label: 'admin wallet credit: student', method: 'post', path: () => `/api/admin/wallets/${randomUUID()}/credit`, actor: 'student', status: 403, body: () => ({ amountCents: 10000, paid: true, idempotencyKey: randomUUID() }) },
    { label: 'admin wallet credit: admin, unknown student', method: 'post', path: () => `/api/admin/wallets/${randomUUID()}/credit`, actor: 'admin', status: 404, body: () => ({ amountCents: 10000, paid: true, note: 'تجربة', idempotencyKey: randomUUID() }) },
    { label: 'admin wallet debit: anonymous', method: 'post', path: () => `/api/admin/wallets/${randomUUID()}/debit`, actor: 'anonymous', status: 401 },
    { label: 'admin wallet debit: student', method: 'post', path: () => `/api/admin/wallets/${randomUUID()}/debit`, actor: 'student', status: 403, body: () => ({ amountCents: 10000, reducesIncome: false, note: 'غلطة', idempotencyKey: randomUUID() }) },
    // «طلبات الشحن».
    { label: 'admin wallet top-ups: anonymous', method: 'get', path: () => '/api/admin/wallet-topups', actor: 'anonymous', status: 401 },
    { label: 'admin wallet top-ups: student', method: 'get', path: () => '/api/admin/wallet-topups', actor: 'student', status: 403 },
    { label: 'admin wallet top-ups: admin', method: 'get', path: () => '/api/admin/wallet-topups?status=pending&perPage=10', actor: 'admin', status: 200 },
    { label: 'admin wallet top-up screenshot: anonymous', method: 'get', path: () => `/api/admin/wallet-topups/${randomUUID()}/screenshot`, actor: 'anonymous', status: 401 },
    { label: 'admin wallet top-up screenshot: student', method: 'get', path: () => `/api/admin/wallet-topups/${randomUUID()}/screenshot`, actor: 'student', status: 403 },
    { label: 'admin wallet top-up screenshot: admin, unknown', method: 'get', path: () => `/api/admin/wallet-topups/${randomUUID()}/screenshot`, actor: 'admin', status: 404 },
    { label: 'admin wallet top-up approve: anonymous', method: 'post', path: () => `/api/admin/wallet-topups/${randomUUID()}/approve`, actor: 'anonymous', status: 401 },
    { label: 'admin wallet top-up approve: student', method: 'post', path: () => `/api/admin/wallet-topups/${randomUUID()}/approve`, actor: 'student', status: 403, body: () => ({}) },
    { label: 'admin wallet top-up approve: admin, unknown', method: 'post', path: () => `/api/admin/wallet-topups/${randomUUID()}/approve`, actor: 'admin', status: 404, body: () => ({}) },
    { label: 'admin wallet top-up reject: anonymous', method: 'post', path: () => `/api/admin/wallet-topups/${randomUUID()}/reject`, actor: 'anonymous', status: 401 },
    { label: 'admin wallet top-up reject: student', method: 'post', path: () => `/api/admin/wallet-topups/${randomUUID()}/reject`, actor: 'student', status: 403, body: () => ({ reason: 'مش واضح' }) },
    { label: 'payment mine: anonymous', method: 'get', path: () => '/api/payments/submissions/me', actor: 'anonymous', status: 401 },
    { label: 'payment mine: student', method: 'get', path: () => '/api/payments/submissions/me', actor: 'student', status: 200 },
    // «الشهور اللي معايا خلاص» — what the checkout disables in its picker. A
    // student's own grants, so `student` reads it and `anonymous` does not:
    // there is nothing here for a visitor with no subscription to see, and the
    // panel treats a failed read as "nothing owned" rather than breaking.
    { label: 'payment my months: anonymous', method: 'get', path: () => `/api/payments/courses/${scratchCourseId}/months/mine`, actor: 'anonymous', status: 401 },
    { label: 'payment my months: student', method: 'get', path: () => `/api/payments/courses/${scratchCourseId}/months/mine`, actor: 'student', status: 200 },
    { label: 'payment my months: admin', method: 'get', path: () => `/api/payments/courses/${scratchCourseId}/months/mine`, actor: 'admin', status: 200 },
    // «كود الخصم ← تطبيق» — `payment:submit` + feature `coupons` (open here:
    // no TENANT_KEY is the instructor's own stack). Through the gate, then 404
    // on a course that does not exist — before any coupon is even looked up.
    { label: 'coupon quote: anonymous', method: 'post', path: () => '/api/payments/coupon-quote', actor: 'anonymous', status: 401 },
    {
      label: 'coupon quote: student, unknown course',
      method: 'post',
      path: () => '/api/payments/coupon-quote',
      actor: 'student',
      body: () => ({ code: 'MATRIX10', courseId: randomUUID(), plan: 'monthly' }),
      status: 404,
    },
    // «كوبونات الخصم» — `payment:read` to look, `payment:review` to write.
    { label: 'admin coupons list: anonymous', method: 'get', path: () => '/api/admin/coupons', actor: 'anonymous', status: 401 },
    { label: 'admin coupons list: student', method: 'get', path: () => '/api/admin/coupons', actor: 'student', status: 403 },
    { label: 'admin coupons list: admin', method: 'get', path: () => '/api/admin/coupons?status=active&perPage=10', actor: 'admin', status: 200 },
    { label: 'admin coupon create: anonymous', method: 'post', path: () => '/api/admin/coupons', actor: 'anonymous', status: 401 },
    { label: 'admin coupon create: student', method: 'post', path: () => '/api/admin/coupons', actor: 'student', status: 403, body: () => ({ code: 'MATRIXSTUDENT', kind: 'percent', percentOff: 10 }) },
    { label: 'admin coupon redemptions: anonymous', method: 'get', path: () => `/api/admin/coupons/${randomUUID()}/redemptions`, actor: 'anonymous', status: 401 },
    { label: 'admin coupon redemptions: student', method: 'get', path: () => `/api/admin/coupons/${randomUUID()}/redemptions`, actor: 'student', status: 403 },
    { label: 'admin coupon redemptions: admin, unknown', method: 'get', path: () => `/api/admin/coupons/${randomUUID()}/redemptions`, actor: 'admin', status: 404 },
    { label: 'admin coupon update: anonymous', method: 'patch', path: () => `/api/admin/coupons/${randomUUID()}`, actor: 'anonymous', status: 401 },
    { label: 'admin coupon update: student', method: 'patch', path: () => `/api/admin/coupons/${randomUUID()}`, actor: 'student', status: 403, body: () => ({ isActive: false }) },
    { label: 'admin coupon update: admin, unknown', method: 'patch', path: () => `/api/admin/coupons/${randomUUID()}`, actor: 'admin', status: 404, body: () => ({ isActive: false }) },
    { label: 'admin coupon delete: anonymous', method: 'delete', path: () => `/api/admin/coupons/${randomUUID()}`, actor: 'anonymous', status: 401 },
    { label: 'admin coupon delete: student', method: 'delete', path: () => `/api/admin/coupons/${randomUUID()}`, actor: 'student', status: 403 },
    { label: 'admin coupon delete: admin, unknown', method: 'delete', path: () => `/api/admin/coupons/${randomUUID()}`, actor: 'admin', status: 404 },
    { label: 'admin transfers list: anonymous', method: 'get', path: () => '/api/admin/transfers', actor: 'anonymous', status: 401 },
    { label: 'admin transfers list: student', method: 'get', path: () => '/api/admin/transfers', actor: 'student', status: 403 },
    { label: 'admin transfers list: admin', method: 'get', path: () => '/api/admin/transfers', actor: 'admin', status: 200 },
    { label: 'admin transfers ingest: anonymous', method: 'post', path: () => '/api/admin/transfers/ingest', actor: 'anonymous', status: 401 },
    { label: 'admin transfers ingest: student', method: 'post', path: () => '/api/admin/transfers/ingest', actor: 'student', body: () => ({ text: 'x' }), status: 403 },
    {
      label: 'admin transfers ingest: admin',
      method: 'post',
      path: () => '/api/admin/transfers/ingest',
      actor: 'admin',
      // Text with no transfer in it: parses to nothing, writes nothing, and
      // still proves the permission gate let the admin through.
      body: () => ({ text: 'لا يوجد تحويل هنا' }),
      status: 201,
    },
    { label: 'admin transfer dismiss: anonymous', method: 'post', path: () => `/api/admin/transfers/${randomUUID()}/dismiss`, actor: 'anonymous', status: 401 },
    { label: 'admin transfer dismiss: student', method: 'post', path: () => `/api/admin/transfers/${randomUUID()}/dismiss`, actor: 'student', status: 403 },
    // A dismiss of a transfer that does not exist is a no-op, not a 404 —
    // `updateMany` matched nothing. The row is here for the gate, not the
    // business rule.
    { label: 'admin transfer dismiss: admin', method: 'post', path: () => `/api/admin/transfers/${randomUUID()}/dismiss`, actor: 'admin', status: 201 },
    { label: 'admin payments list: anonymous', method: 'get', path: () => '/api/admin/payments/submissions', actor: 'anonymous', status: 401 },
    { label: 'admin payments list: student', method: 'get', path: () => '/api/admin/payments/submissions', actor: 'student', status: 403 },
    { label: 'admin payments list: admin', method: 'get', path: () => '/api/admin/payments/submissions', actor: 'admin', status: 200 },
    { label: 'admin payment screenshot: anonymous', method: 'get', path: () => `/api/admin/payments/submissions/${randomUUID()}/screenshot`, actor: 'anonymous', status: 401 },
    { label: 'admin payment screenshot: student', method: 'get', path: () => `/api/admin/payments/submissions/${randomUUID()}/screenshot`, actor: 'student', status: 403 },
    { label: 'admin payment screenshot: admin, unknown submission', method: 'get', path: () => `/api/admin/payments/submissions/${randomUUID()}/screenshot`, actor: 'admin', status: 404 },
    { label: 'admin payment approve: anonymous', method: 'post', path: () => `/api/admin/payments/submissions/${randomUUID()}/approve`, actor: 'anonymous', status: 401 },
    { label: 'admin payment approve: student', method: 'post', path: () => `/api/admin/payments/submissions/${randomUUID()}/approve`, actor: 'student', status: 403 },
    { label: 'admin payment approve: admin, unknown submission', method: 'post', path: () => `/api/admin/payments/submissions/${randomUUID()}/approve`, actor: 'admin', status: 404 },
    { label: 'admin payment reject: anonymous', method: 'post', path: () => `/api/admin/payments/submissions/${randomUUID()}/reject`, actor: 'anonymous', status: 401 },
    { label: 'admin payment reject: student', method: 'post', path: () => `/api/admin/payments/submissions/${randomUUID()}/reject`, actor: 'student', status: 403 },
    {
      label: 'admin payment reject: admin, unknown submission',
      method: 'post',
      path: () => `/api/admin/payments/submissions/${randomUUID()}/reject`,
      actor: 'admin',
      body: () => ({ reason: 'الصورة مش واضحة' }),
      status: 404,
    },

    // ── الكتاب الورقي — book orders ──────────────────────────────────────
    // `create`/`payment`/`getOne` are `@Public()` — guest checkout, per
    // Ayman: ordering the physical book needs no account. `anonymous` now
    // reaches `BookOrdersService` exactly like `student` does, with
    // `userId: null` — see `book-orders.service.spec.ts` for the ownership
    // proofs (a guest and a signed-in caller can never touch each other's
    // orders even knowing the id). `POST /api/book-orders/screenshot` is the
    // multipart route and is a documented gap below, same reasoning as
    // `POST /api/payments/screenshot`.
    {
      label: 'book order create: anonymous, unknown course',
      method: 'post',
      path: () => '/api/book-orders',
      actor: 'anonymous',
      // No 401 any more — reaches `BookOrdersService.create` with
      // `userId: null`, which 404s a course id that does not exist. Proof
      // the route is genuinely public, not a business-logic assertion.
      body: () => ({
        courseId: randomUUID(),
        fullName: 'زائر',
        phone: '+201012345678',
        altPhone: '+201098765432',
        governorateCode: '01',
        city: 'القاهرة',
        addressStreet: 'شارع',
        addressBuilding: '1',
      }),
      status: 404,
    },
    {
      label: 'book order create: student, unknown course',
      method: 'post',
      path: () => '/api/book-orders',
      actor: 'student',
      // Reaches `BookOrdersService.create` with the student's own `userId`,
      // which 404s a course id that does not exist — proof a signed-in
      // caller still gets attributed, not just guests.
      body: () => ({
        courseId: randomUUID(),
        fullName: 'طالب',
        phone: '+201012345678',
        altPhone: '+201098765432',
        governorateCode: '01',
        city: 'القاهرة',
        addressStreet: 'شارع',
        addressBuilding: '1',
      }),
      status: 404,
    },
    // «استلمت الكتاب» — the student closing their own order, and the SECOND
    // authenticated route on this controller.
    //
    // ⚠️ Not `@Public()` like the rest of the checkout. Those routes work for a
    // guest because the order id is the bearer token for an unclaimed row — but
    // it is a token kept in `localStorage`, and letting it CLOSE an order would
    // let anybody holding a copied link mark a parcel delivered and take it off
    // the list the shipping desk chases.
    //
    // The admin's own «وصل» sits on `book-order:ship` a hundred lines below;
    // this one is `book-order:submit`, the permission every student carries.
    // 404 for the student because the order id is random — proof the permission
    // gate PASSED and ownership is what refused.
    {
      label: 'book order received: anonymous',
      method: 'post',
      path: () => `/api/book-orders/${randomUUID()}/received`,
      actor: 'anonymous',
      status: 401,
    },
    {
      label: 'book order received: student, unknown order',
      method: 'post',
      path: () => `/api/book-orders/${randomUUID()}/received`,
      actor: 'student',
      status: 404,
    },
    // `mine` stays authenticated — a guest has no session to list orders
    // from in the first place; this is the one route in the controller that
    // still requires `book-order:submit`.
    { label: 'book order mine: anonymous', method: 'get', path: () => '/api/book-orders/mine', actor: 'anonymous', status: 401 },
    { label: 'book order mine: student', method: 'get', path: () => '/api/book-orders/mine', actor: 'student', status: 200 },
    {
      label: 'book order get one: anonymous, unknown id',
      method: 'get',
      // No 401 — `@Public()`, resolves `userId: null`, and `getById` 404s an
      // id that matches no GUEST order (proof the route itself is public,
      // not that this id belongs to anyone).
      path: () => `/api/book-orders/${randomUUID()}`,
      actor: 'anonymous',
      status: 404,
    },
    {
      label: 'book order payment: anonymous, unknown order',
      method: 'post',
      path: () => `/api/book-orders/${randomUUID()}/payment`,
      actor: 'anonymous',
      // No 401 any more — reaches `BookOrdersService.submitPayment` with
      // `userId: null`, which 404s an order id that matches no GUEST order.
      body: () => ({ senderPhone: '+201012345678', screenshotKey: 'book-order-proof/00/nonexistent.webp' }),
      status: 404,
    },
    {
      label: 'book order payment: student, unknown order',
      method: 'post',
      path: () => `/api/book-orders/${randomUUID()}/payment`,
      actor: 'student',
      body: () => ({ senderPhone: '+201012345678', screenshotKey: 'book-order-proof/00/nonexistent.webp' }),
      status: 404,
    },
    { label: 'admin finance list: anonymous', method: 'get', path: () => '/api/admin/finance', actor: 'anonymous', status: 401 },
    { label: 'admin finance list: student', method: 'get', path: () => '/api/admin/finance', actor: 'student', status: 403 },
    { label: 'admin finance list: admin', method: 'get', path: () => '/api/admin/finance', actor: 'admin', status: 200 },
    // «الفلوس يوم بيوم». Money per day and per course — `payment:read`, same
    // as the list above, and the 403 is the row that matters.
    { label: 'admin finance daily: anonymous', method: 'get', path: () => '/api/admin/finance/daily', actor: 'anonymous', status: 401 },
    { label: 'admin finance daily: student', method: 'get', path: () => '/api/admin/finance/daily', actor: 'student', status: 403 },
    { label: 'admin finance daily: admin', method: 'get', path: () => '/api/admin/finance/daily?days=7', actor: 'admin', status: 200 },
    // A window off the closed list is a 400, not a scan of the whole table.
    { label: 'admin finance daily: admin, unknown window', method: 'get', path: () => '/api/admin/finance/daily?days=365', actor: 'admin', status: 400 },
    // One student's payments. A student reading their OWN id here would still
    // be reading the admin's view of their money; the 403 does not depend on
    // whose id it is.
    { label: 'admin finance student payments: anonymous', method: 'get', path: () => `/api/admin/finance/students/${studentId}`, actor: 'anonymous', status: 401 },
    { label: 'admin finance student payments: student', method: 'get', path: () => `/api/admin/finance/students/${studentId}`, actor: 'student', status: 403 },
    { label: 'admin finance student payments: admin', method: 'get', path: () => `/api/admin/finance/students/${studentId}`, actor: 'admin', status: 200 },
    /*
     * The EXACT request `apps/web/app/(admin)/admin/finance/page.tsx` sends
     * on every load — `perPage=200` is not one of `PAGE_SIZES`
     * (10/20/50/100), and `AdminFinanceQuerySchema` used to inherit that
     * closed set from `ListQuerySchema` unchanged. Every real page load
     * therefore 400'd, in production, on every single request — the crash
     * `/admin/finance` kept throwing (same digest, ~47 times in one day)
     * through two unrelated fixes and two full redeploys, because none of
     * them touched the one thing actually wrong: the query string this page
     * always sends. Nothing before this test ever sent an HTTP request to
     * this controller with real DTO validation — `finance.service.spec.ts`
     * calls `FinanceService.list()` directly, bypassing the pipe entirely.
     */
    {
      label: 'admin finance list: admin, perPage=200 (the exact request page.tsx sends)',
      method: 'get',
      path: () => '/api/admin/finance?perPage=200&sort=paid_desc',
      actor: 'admin',
      status: 200,
    },
    {
      label: 'admin finance edit amount: anonymous',
      method: 'patch',
      path: () => `/api/admin/finance/${randomUUID()}/amount`,
      actor: 'anonymous',
      body: () => ({ amountCents: 10000, isFree: false }),
      status: 401,
    },
    {
      label: 'admin finance edit amount: student',
      method: 'patch',
      path: () => `/api/admin/finance/${randomUUID()}/amount`,
      actor: 'student',
      body: () => ({ amountCents: 10000, isFree: false }),
      status: 403,
    },
    {
      label: 'admin finance edit amount: admin, unknown grant',
      method: 'patch',
      path: () => `/api/admin/finance/${randomUUID()}/amount`,
      actor: 'admin',
      body: () => ({ amountCents: 10000, isFree: false }),
      status: 404,
    },
    {
      label: 'admin finance edit dates: anonymous',
      method: 'patch',
      path: () => `/api/admin/finance/${randomUUID()}/dates`,
      actor: 'anonymous',
      body: () => ({ validFrom: new Date().toISOString(), validUntil: null }),
      status: 401,
    },
    {
      label: 'admin finance edit dates: student',
      method: 'patch',
      path: () => `/api/admin/finance/${randomUUID()}/dates`,
      actor: 'student',
      body: () => ({ validFrom: new Date().toISOString(), validUntil: null }),
      status: 403,
    },
    {
      label: 'admin finance edit dates: admin, unknown grant',
      method: 'patch',
      path: () => `/api/admin/finance/${randomUUID()}/dates`,
      actor: 'admin',
      body: () => ({ validFrom: new Date().toISOString(), validUntil: null }),
      status: 404,
    },
    {
      label: 'admin finance cancel: anonymous',
      method: 'post',
      path: () => `/api/admin/finance/${randomUUID()}/cancel`,
      actor: 'anonymous',
      body: () => ({ reason: 'سبب الاختبار' }),
      status: 401,
    },
    {
      label: 'admin finance cancel: student',
      method: 'post',
      path: () => `/api/admin/finance/${randomUUID()}/cancel`,
      actor: 'student',
      body: () => ({ reason: 'سبب الاختبار' }),
      status: 403,
    },
    {
      label: 'admin finance cancel: admin, unknown grant',
      method: 'post',
      path: () => `/api/admin/finance/${randomUUID()}/cancel`,
      actor: 'admin',
      body: () => ({ reason: 'سبب الاختبار' }),
      status: 404,
    },
    { label: 'admin book orders list: anonymous', method: 'get', path: () => '/api/admin/book-orders', actor: 'anonymous', status: 401 },
    { label: 'admin book orders list: student', method: 'get', path: () => '/api/admin/book-orders', actor: 'student', status: 403 },
    { label: 'admin book orders list: admin', method: 'get', path: () => '/api/admin/book-orders', actor: 'admin', status: 200 },
    { label: 'admin book orders summary: anonymous', method: 'get', path: () => '/api/admin/book-orders/summary', actor: 'anonymous', status: 401 },
    { label: 'admin book orders summary: student', method: 'get', path: () => '/api/admin/book-orders/summary', actor: 'student', status: 403 },
    { label: 'admin book orders summary: admin', method: 'get', path: () => '/api/admin/book-orders/summary', actor: 'admin', status: 200 },
    // الأرقام اللي فوق الشاشة — same `book-order:read` as the list it heads,
    // and the same query. It is a second READ of the same set, never a
    // privilege of its own.
    { label: 'admin book orders overview: anonymous', method: 'get', path: () => '/api/admin/book-orders/overview', actor: 'anonymous', status: 401 },
    { label: 'admin book orders overview: student', method: 'get', path: () => '/api/admin/book-orders/overview', actor: 'student', status: 403 },
    { label: 'admin book orders overview: admin', method: 'get', path: () => '/api/admin/book-orders/overview', actor: 'admin', status: 200 },
    {
      label: 'admin book order create: anonymous',
      method: 'post',
      path: () => '/api/admin/book-orders',
      actor: 'anonymous',
      body: () => ({
        courseId: randomUUID(),
        fullName: 'عميل',
        phone: '+201012345678',
        altPhone: '+201098765432',
        governorateCode: '01',
        city: 'القاهرة',
        addressStreet: 'شارع',
        paid: false,
      }),
      status: 401,
    },
    {
      label: 'admin book order create: student',
      method: 'post',
      path: () => '/api/admin/book-orders',
      actor: 'student',
      body: () => ({
        courseId: randomUUID(),
        fullName: 'عميل',
        phone: '+201012345678',
        altPhone: '+201098765432',
        governorateCode: '01',
        city: 'القاهرة',
        addressStreet: 'شارع',
        paid: false,
      }),
      status: 403,
    },
    {
      label: 'admin book order create: admin, unknown course',
      method: 'post',
      path: () => '/api/admin/book-orders',
      actor: 'admin',
      // Reaches `BookOrdersService.adminCreate`, which 404s a course id that
      // does not exist — proof the `book-order:create` gate runs and the
      // route reaches real business logic, not a real order (that is
      // `book-orders.service.spec.ts`'s job).
      body: () => ({
        courseId: randomUUID(),
        fullName: 'عميل',
        phone: '+201012345678',
        altPhone: '+201098765432',
        governorateCode: '01',
        city: 'القاهرة',
        addressStreet: 'شارع',
        paid: false,
      }),
      status: 404,
    },
    { label: 'admin book order screenshot: anonymous', method: 'get', path: () => `/api/admin/book-orders/${randomUUID()}/screenshot`, actor: 'anonymous', status: 401 },
    { label: 'admin book order screenshot: student', method: 'get', path: () => `/api/admin/book-orders/${randomUUID()}/screenshot`, actor: 'student', status: 403 },
    { label: 'admin book order screenshot: admin, unknown order', method: 'get', path: () => `/api/admin/book-orders/${randomUUID()}/screenshot`, actor: 'admin', status: 404 },
    { label: 'admin book orders export: anonymous', method: 'get', path: () => '/api/admin/book-orders/export', actor: 'anonymous', status: 401 },
    { label: 'admin book orders export: student', method: 'get', path: () => '/api/admin/book-orders/export', actor: 'student', status: 403 },
    {
      label: 'admin book orders export: admin, no status',
      method: 'get',
      // `status` is a REQUIRED query param with no default (see
      // `ExportBookOrdersQueryDto`'s own note on why) — passes the
      // `book-order:read` gate and reaches the validation pipe, which 400s
      // an omitted one. Proof the permission check runs, not a real export;
      // `book-orders.service.spec.ts` covers the real spreadsheet.
      path: () => '/api/admin/book-orders/export',
      actor: 'admin',
      status: 400,
    },
    // ── The same list as JSON, for the printable A4 page the browser turns
    // into a PDF. Same permission and same required `status` as the
    // spreadsheet, because it is the same list. ──
    { label: 'admin book orders packing list: anonymous', method: 'get', path: () => '/api/admin/book-orders/packing-list', actor: 'anonymous', status: 401 },
    { label: 'admin book orders packing list: student', method: 'get', path: () => '/api/admin/book-orders/packing-list', actor: 'student', status: 403 },
    { label: 'admin book orders packing list: admin, no status', method: 'get', path: () => '/api/admin/book-orders/packing-list', actor: 'admin', status: 400 },
    { label: 'admin book orders packing list: admin', method: 'get', path: () => '/api/admin/book-orders/packing-list?status=paid', actor: 'admin', status: 200 },
    /*
     * «راجعته وتمام» — lifting the review hold.
     *
     * `book-order:ship` and not `book-order:write`: the hold's ONLY effect is
     * that the parcel stays off the printing run and out of the bulk shipping
     * buttons, so clearing it is the shipping decision taken a moment early.
     * Nothing about the order's money or its contents moves.
     */
    {
      label: 'admin book order review-ok: anonymous',
      method: 'post',
      path: () => `/api/admin/book-orders/${randomUUID()}/review-ok`,
      actor: 'anonymous',
      status: 401,
    },
    {
      label: 'admin book order review-ok: student',
      method: 'post',
      path: () => `/api/admin/book-orders/${randomUUID()}/review-ok`,
      actor: 'student',
      status: 403,
    },
    {
      label: 'admin book order review-ok: admin, unknown order',
      method: 'post',
      path: () => `/api/admin/book-orders/${randomUUID()}/review-ok`,
      actor: 'admin',
      status: 404,
    },
    // ── الشحن بالجملة. Same `book-order:ship` authority as the per-row
    // routes above; a batch is not a different permission, it is the same
    // decision taken ten times. The admin case sends a syntactically valid
    // but unknown id, so a 200 here proves the route is REACHED — the body
    // reports that row as `skipped`, which is the documented outcome for an
    // order that is not there. ──
    { label: 'admin book orders ship many: anonymous', method: 'post', path: () => '/api/admin/book-orders/ship', actor: 'anonymous', status: 401 },
    { label: 'admin book orders ship many: student', method: 'post', path: () => '/api/admin/book-orders/ship', actor: 'student', status: 403 },
    // 201, not 200: Nest's default success code for `@Post` and this route
    // does not override it. The status is about the REQUEST being accepted —
    // the per-row outcome (here: `skipped`, the id belongs to no order) lives
    // in the body, which is the whole point of the batch shape.
    { label: 'admin book orders ship many: admin', method: 'post', path: () => '/api/admin/book-orders/ship', actor: 'admin', body: () => ({ ids: [randomUUID()] }), status: 201 },
    { label: 'admin book orders deliver many: anonymous', method: 'post', path: () => '/api/admin/book-orders/deliver', actor: 'anonymous', status: 401 },
    { label: 'admin book orders deliver many: student', method: 'post', path: () => '/api/admin/book-orders/deliver', actor: 'student', status: 403 },
    { label: 'admin book orders deliver many: admin', method: 'post', path: () => '/api/admin/book-orders/deliver', actor: 'admin', body: () => ({ ids: [randomUUID()] }), status: 201 },
    // «راح للمطبعة» in bulk — same `book-order:ship` authority as the two
    // above. It is the same desk moving the same parcel one step earlier, and
    // a clerk trusted to record that a box left is trusted to record that
    // paper went to the printer.
    { label: 'admin book orders print many: anonymous', method: 'post', path: () => '/api/admin/book-orders/printing', actor: 'anonymous', status: 401 },
    { label: 'admin book orders print many: student', method: 'post', path: () => '/api/admin/book-orders/printing', actor: 'student', status: 403 },
    { label: 'admin book orders print many: admin', method: 'post', path: () => '/api/admin/book-orders/printing', actor: 'admin', body: () => ({ ids: [randomUUID()] }), status: 201 },
    // «ابعت لشركة الشحن» — the same desk, on the same `book-order:ship`. No
    // admin 201 row: with no Torod account in CI it answers 400 «مش متظبط»,
    // which proves nothing about who may reach it.
    { label: 'admin book orders courier many: anonymous', method: 'post', path: () => '/api/admin/book-orders/courier', actor: 'anonymous', status: 401 },
    { label: 'admin book orders courier many: student', method: 'post', path: () => '/api/admin/book-orders/courier', actor: 'student', status: 403 },
    { label: 'admin book orders courier events: anonymous', method: 'get', path: () => `/api/admin/book-orders/${randomUUID()}/courier-events`, actor: 'anonymous', status: 401 },
    { label: 'admin book orders courier events: student', method: 'get', path: () => `/api/admin/book-orders/${randomUUID()}/courier-events`, actor: 'student', status: 403 },
    // رفع الحجز بالجملة — same `book-order:ship` authority as the per-row
    // `:id/review-ok` above. The admin case's id belongs to no order, so a 201
    // proves the route is REACHED; the body reports that row as `skipped`.
    { label: 'admin book orders review-ok many: anonymous', method: 'post', path: () => '/api/admin/book-orders/review-ok', actor: 'anonymous', status: 401 },
    { label: 'admin book orders review-ok many: student', method: 'post', path: () => '/api/admin/book-orders/review-ok', actor: 'student', status: 403 },
    { label: 'admin book orders review-ok many: admin', method: 'post', path: () => '/api/admin/book-orders/review-ok', actor: 'admin', body: () => ({ ids: [randomUUID()] }), status: 201 },

    { label: 'admin book order ship: anonymous', method: 'post', path: () => `/api/admin/book-orders/${randomUUID()}/ship`, actor: 'anonymous', status: 401 },
    { label: 'admin book order ship: student', method: 'post', path: () => `/api/admin/book-orders/${randomUUID()}/ship`, actor: 'student', status: 403 },
    { label: 'admin book order ship: admin, unknown order', method: 'post', path: () => `/api/admin/book-orders/${randomUUID()}/ship`, actor: 'admin', status: 404 },
    { label: 'admin book order printing: anonymous', method: 'post', path: () => `/api/admin/book-orders/${randomUUID()}/printing`, actor: 'anonymous', status: 401 },
    { label: 'admin book order printing: student', method: 'post', path: () => `/api/admin/book-orders/${randomUUID()}/printing`, actor: 'student', status: 403 },
    { label: 'admin book order printing: admin, unknown order', method: 'post', path: () => `/api/admin/book-orders/${randomUUID()}/printing`, actor: 'admin', status: 404 },
    // «وصل» carries the same authority as «اتشحن» (`book-order:ship`): both are
    // the shipping desk saying where a parcel got to. Reject, delete and
    // restore sit one permission over on `book-order:write`, because they
    // change what the order IS rather than where it is.
    { label: 'admin book order deliver: anonymous', method: 'post', path: () => `/api/admin/book-orders/${randomUUID()}/deliver`, actor: 'anonymous', status: 401 },
    { label: 'admin book order deliver: student', method: 'post', path: () => `/api/admin/book-orders/${randomUUID()}/deliver`, actor: 'student', status: 403 },
    { label: 'admin book order deliver: admin, unknown order', method: 'post', path: () => `/api/admin/book-orders/${randomUUID()}/deliver`, actor: 'admin', status: 404 },
    // «مرتجع» — the other way a shipment ends; same `book-order:ship`.
    { label: 'admin book order return: anonymous', method: 'post', path: () => `/api/admin/book-orders/${randomUUID()}/return`, actor: 'anonymous', status: 401 },
    { label: 'admin book order return: student', method: 'post', path: () => `/api/admin/book-orders/${randomUUID()}/return`, actor: 'student', status: 403 },
    { label: 'admin book order return: admin, unknown order', method: 'post', path: () => `/api/admin/book-orders/${randomUUID()}/return`, actor: 'admin', body: () => ({ reason: null }), status: 404 },
    { label: 'admin book order reject: anonymous', method: 'post', path: () => `/api/admin/book-orders/${randomUUID()}/reject`, actor: 'anonymous', body: () => ({ reason: 'التحويل ما وصلش' }), status: 401 },
    { label: 'admin book order reject: student', method: 'post', path: () => `/api/admin/book-orders/${randomUUID()}/reject`, actor: 'student', body: () => ({ reason: 'التحويل ما وصلش' }), status: 403 },
    { label: 'admin book order reject: admin, unknown order', method: 'post', path: () => `/api/admin/book-orders/${randomUUID()}/reject`, actor: 'admin', body: () => ({ reason: 'التحويل ما وصلش' }), status: 404 },
    { label: 'admin book order delete: anonymous', method: 'delete', path: () => `/api/admin/book-orders/${randomUUID()}`, actor: 'anonymous', body: () => ({ reason: 'طلب مكرر' }), status: 401 },
    { label: 'admin book order delete: student', method: 'delete', path: () => `/api/admin/book-orders/${randomUUID()}`, actor: 'student', body: () => ({ reason: 'طلب مكرر' }), status: 403 },
    { label: 'admin book order delete: admin, unknown order', method: 'delete', path: () => `/api/admin/book-orders/${randomUUID()}`, actor: 'admin', body: () => ({ reason: 'طلب مكرر' }), status: 404 },
    // «ده كان مجاني» — re-labels a zero-total order and refuses any that
    // collected money, so it sits with the other `book-order:write` actions
    // that change what the order IS.
    { label: 'admin book order mark free: anonymous', method: 'post', path: () => `/api/admin/book-orders/${randomUUID()}/free`, actor: 'anonymous', status: 401 },
    { label: 'admin book order mark free: student', method: 'post', path: () => `/api/admin/book-orders/${randomUUID()}/free`, actor: 'student', status: 403 },
    { label: 'admin book order mark free: admin, unknown order', method: 'post', path: () => `/api/admin/book-orders/${randomUUID()}/free`, actor: 'admin', status: 404 },
    // «الفلوس وصلت» — settling an unpaid order by hand. `book-order:write` and
    // not `book-order:ship`: the «مجاني» answer WAIVES a basket that was going
    // to collect, which is a money change and belongs with the edit dialog
    // rather than with the desk that records where a parcel got to.
    { label: 'admin book order mark paid: anonymous', method: 'post', path: () => `/api/admin/book-orders/${randomUUID()}/pay`, actor: 'anonymous', body: () => ({}), status: 401 },
    { label: 'admin book order mark paid: student', method: 'post', path: () => `/api/admin/book-orders/${randomUUID()}/pay`, actor: 'student', body: () => ({}), status: 403 },
    { label: 'admin book order mark paid: admin, unknown order', method: 'post', path: () => `/api/admin/book-orders/${randomUUID()}/pay`, actor: 'admin', body: () => ({}), status: 404 },
    { label: 'admin book order restore: anonymous', method: 'post', path: () => `/api/admin/book-orders/${randomUUID()}/restore`, actor: 'anonymous', status: 401 },
    { label: 'admin book order restore: student', method: 'post', path: () => `/api/admin/book-orders/${randomUUID()}/restore`, actor: 'student', status: 403 },
    { label: 'admin book order restore: admin, unknown order', method: 'post', path: () => `/api/admin/book-orders/${randomUUID()}/restore`, actor: 'admin', status: 404 },
    // «أعدل الطلب» — `book-order:write`, split from `book-order:create`.
    { label: 'admin book order patch: anonymous', method: 'patch', path: () => `/api/admin/book-orders/${randomUUID()}`, actor: 'anonymous', status: 401 },
    { label: 'admin book order patch: student', method: 'patch', path: () => `/api/admin/book-orders/${randomUUID()}`, actor: 'student', status: 403 },
    {
      label: 'admin book order patch: admin, unknown order',
      method: 'patch',
      path: () => `/api/admin/book-orders/${randomUUID()}`,
      actor: 'admin',
      // A well-formed body that names a real edit — so this passes the pipe and
      // the permission gate, and 404s on the order itself. Proof the gate runs;
      // `book-orders.service.spec.ts` covers what the edit actually does.
      body: () => ({ city: 'الجيزة' }),
      status: 404,
    },

    /*
     * ── الواجب, the review queue ──────────────────────────────────────────
     *
     * `homework:read` sees it; `homework:review` decides it. The split is real:
     * marking writes a grade, puts words on a student's screen under his name,
     * and irreversibly deletes their photographs.
     *
     * ⚠️ `images/:imageId` is declared BEFORE `:id` on the controller, and the
     * two rows below are what pins that ordering: with `:id` first, `images`
     * would be captured as a submission id and every page on the review screen
     * would 400 from `ParseUUIDPipe`.
     */
    /*
     * «السؤال المقالي اليومي» — `DailyEssayController` and
     * `AdminDailyEssayController`, behind the `dailyEssay` entitlement (open
     * here: no TENANT_KEY = Ayman's stack).
     *
     * The student's half is self-scoped on `homework:submit`: the page and the
     * summary answer for whoever is signed in, and a question id that is not
     * addressed to the caller (or does not exist) is a 404 from the audience
     * gate — which runs BEFORE the payload is looked at, so the upload row
     * with no file is a 404 and not a 400.
     */
    { label: 'essay page: anonymous', method: 'get', path: () => '/api/me/essay', actor: 'anonymous', status: 401 },
    { label: 'essay page: student', method: 'get', path: () => '/api/me/essay', actor: 'student', status: 200 },
    { label: 'essay summary: anonymous', method: 'get', path: () => '/api/me/essay/summary', actor: 'anonymous', status: 401 },
    { label: 'essay summary: student', method: 'get', path: () => '/api/me/essay/summary', actor: 'student', status: 200 },
    { label: 'essay image: anonymous', method: 'get', path: () => `/api/me/essay/images/${randomUUID()}`, actor: 'anonymous', status: 401 },
    // 404 and not 400: proof the static `images/` segment wins over `:essayId`.
    { label: 'essay image: student, unknown page', method: 'get', path: () => `/api/me/essay/images/${randomUUID()}`, actor: 'student', status: 404 },
    { label: 'essay image upload: anonymous', method: 'post', path: () => `/api/me/essay/${randomUUID()}/images`, actor: 'anonymous', status: 401 },
    { label: 'essay image upload: student, unknown question', method: 'post', path: () => `/api/me/essay/${randomUUID()}/images`, actor: 'student', status: 404 },
    {
      label: 'essay answer: anonymous',
      method: 'post',
      path: () => `/api/me/essay/${randomUUID()}/answer`,
      actor: 'anonymous',
      body: () => ({ text: 'إجابتي.' }),
      status: 401,
    },
    {
      label: 'essay answer: student, unknown question',
      method: 'post',
      path: () => `/api/me/essay/${randomUUID()}/answer`,
      actor: 'student',
      body: () => ({ text: 'إجابتي.' }),
      status: 404,
    },
    {
      // The contract's own refusal: photographs OR text, never neither.
      label: 'essay answer: student, empty answer is 400',
      method: 'post',
      path: () => `/api/me/essay/${randomUUID()}/answer`,
      actor: 'student',
      body: () => ({ images: [], text: null }),
      status: 400,
    },
    /*
     * The teacher's half. `homework:read` sees the schedule and the answers,
     * `homework:review` marks, `lesson:write` writes the questions — the
     * permissions the same three acts already carry on الواجب.
     */
    { label: 'admin essays schedule: anonymous', method: 'get', path: () => '/api/admin/daily-essays', actor: 'anonymous', status: 401 },
    { label: 'admin essays schedule: student', method: 'get', path: () => '/api/admin/daily-essays', actor: 'student', status: 403 },
    { label: 'admin essays schedule: admin', method: 'get', path: () => '/api/admin/daily-essays', actor: 'admin', status: 200 },
    { label: 'admin essays queue: anonymous', method: 'get', path: () => '/api/admin/daily-essays/submissions', actor: 'anonymous', status: 401 },
    { label: 'admin essays queue: student', method: 'get', path: () => '/api/admin/daily-essays/submissions', actor: 'student', status: 403 },
    { label: 'admin essays queue: admin', method: 'get', path: () => '/api/admin/daily-essays/submissions', actor: 'admin', status: 200 },
    { label: 'admin essays queue: admin, junk essayId is 400', method: 'get', path: () => '/api/admin/daily-essays/submissions?essayId=nope', actor: 'admin', status: 400 },
    { label: 'admin essays pending count: anonymous', method: 'get', path: () => '/api/admin/daily-essays/submissions/pending-count', actor: 'anonymous', status: 401 },
    { label: 'admin essays pending count: student', method: 'get', path: () => '/api/admin/daily-essays/submissions/pending-count', actor: 'student', status: 403 },
    // 200 and not 400: proof `pending-count` is matched before `submissions/:id`.
    { label: 'admin essays pending count: admin', method: 'get', path: () => '/api/admin/daily-essays/submissions/pending-count', actor: 'admin', status: 200 },
    { label: 'admin essay answer detail: anonymous', method: 'get', path: () => `/api/admin/daily-essays/submissions/${randomUUID()}`, actor: 'anonymous', status: 401 },
    { label: 'admin essay answer detail: student', method: 'get', path: () => `/api/admin/daily-essays/submissions/${randomUUID()}`, actor: 'student', status: 403 },
    { label: 'admin essay answer detail: admin, unknown answer', method: 'get', path: () => `/api/admin/daily-essays/submissions/${randomUUID()}`, actor: 'admin', status: 404 },
    { label: 'admin essay image: anonymous', method: 'get', path: () => `/api/admin/daily-essays/images/${randomUUID()}`, actor: 'anonymous', status: 401 },
    { label: 'admin essay image: student', method: 'get', path: () => `/api/admin/daily-essays/images/${randomUUID()}`, actor: 'student', status: 403 },
    { label: 'admin essay image: admin, unknown page', method: 'get', path: () => `/api/admin/daily-essays/images/${randomUUID()}`, actor: 'admin', status: 404 },
    {
      label: 'admin essay mark: anonymous',
      method: 'post',
      path: () => `/api/admin/daily-essays/submissions/${randomUUID()}/mark`,
      actor: 'anonymous',
      body: () => ({ mark: 8, note: null }),
      status: 401,
    },
    {
      label: 'admin essay mark: student',
      method: 'post',
      path: () => `/api/admin/daily-essays/submissions/${randomUUID()}/mark`,
      actor: 'student',
      body: () => ({ mark: 8, note: null }),
      status: 403,
    },
    {
      label: 'admin essay mark: admin, unknown answer',
      method: 'post',
      path: () => `/api/admin/daily-essays/submissions/${randomUUID()}/mark`,
      actor: 'admin',
      body: () => ({ mark: 8, note: null }),
      status: 404,
    },
    {
      label: 'admin essays create: anonymous',
      method: 'post',
      path: () => '/api/admin/daily-essays',
      actor: 'anonymous',
      body: () => ({ startDay: '2030-01-01', items: [{ body: 'سؤال للتجربة', modelAnswer: 'إجابة' }] }),
      status: 401,
    },
    {
      label: 'admin essays create: student',
      method: 'post',
      path: () => '/api/admin/daily-essays',
      actor: 'student',
      body: () => ({ startDay: '2030-01-01', items: [{ body: 'سؤال للتجربة', modelAnswer: 'إجابة' }] }),
      status: 403,
    },
    {
      // No items: refused by the pipe, so the row proves the gate is passed
      // without writing a question into the shared database.
      label: 'admin essays create: admin, empty batch is 400',
      method: 'post',
      path: () => '/api/admin/daily-essays',
      actor: 'admin',
      body: () => ({ startDay: '2030-01-01', items: [] }),
      status: 400,
    },
    { label: 'admin essay update: anonymous', method: 'patch', path: () => `/api/admin/daily-essays/${randomUUID()}`, actor: 'anonymous', body: () => ({ isPublished: false }), status: 401 },
    { label: 'admin essay update: student', method: 'patch', path: () => `/api/admin/daily-essays/${randomUUID()}`, actor: 'student', body: () => ({ isPublished: false }), status: 403 },
    { label: 'admin essay update: admin, unknown question', method: 'patch', path: () => `/api/admin/daily-essays/${randomUUID()}`, actor: 'admin', body: () => ({ isPublished: false }), status: 404 },
    { label: 'admin essay delete: anonymous', method: 'delete', path: () => `/api/admin/daily-essays/${randomUUID()}`, actor: 'anonymous', status: 401 },
    { label: 'admin essay delete: student', method: 'delete', path: () => `/api/admin/daily-essays/${randomUUID()}`, actor: 'student', status: 403 },
    { label: 'admin essay delete: admin, unknown question', method: 'delete', path: () => `/api/admin/daily-essays/${randomUUID()}`, actor: 'admin', status: 404 },
    { label: 'admin homework list: anonymous', method: 'get', path: () => '/api/admin/homework', actor: 'anonymous', status: 401 },
    { label: 'admin homework list: student', method: 'get', path: () => '/api/admin/homework', actor: 'student', status: 403 },
    { label: 'admin homework list: admin', method: 'get', path: () => '/api/admin/homework', actor: 'admin', status: 200 },
    { label: 'admin homework pending count: anonymous', method: 'get', path: () => '/api/admin/homework/pending-count', actor: 'anonymous', status: 401 },
    { label: 'admin homework pending count: student', method: 'get', path: () => '/api/admin/homework/pending-count', actor: 'student', status: 403 },
    { label: 'admin homework pending count: admin', method: 'get', path: () => '/api/admin/homework/pending-count', actor: 'admin', status: 200 },
    // «لوحة التحكم على الموبايل» — رقم الأيقونة. `admin:access` + فيتشر `adminMobile`.
    { label: 'admin mobile pending: anonymous', method: 'get', path: () => '/api/admin/mobile/pending', actor: 'anonymous', status: 401 },
    { label: 'admin mobile pending: student', method: 'get', path: () => '/api/admin/mobile/pending', actor: 'student', status: 403 },
    { label: 'admin mobile pending: admin', method: 'get', path: () => '/api/admin/mobile/pending', actor: 'admin', status: 200 },
    { label: 'admin mobile today: anonymous', method: 'get', path: () => '/api/admin/mobile/today', actor: 'anonymous', status: 401 },
    { label: 'admin mobile today: student', method: 'get', path: () => '/api/admin/mobile/today', actor: 'student', status: 403 },
    { label: 'admin mobile today: admin', method: 'get', path: () => '/api/admin/mobile/today', actor: 'admin', status: 200 },
    { label: 'admin homework lessons: anonymous', method: 'get', path: () => '/api/admin/homework/lessons', actor: 'anonymous', status: 401 },
    { label: 'admin homework lessons: student', method: 'get', path: () => '/api/admin/homework/lessons', actor: 'student', status: 403 },
    { label: 'admin homework lessons: admin', method: 'get', path: () => '/api/admin/homework/lessons', actor: 'admin', status: 200 },
    { label: 'admin homework list by lesson: admin, junk lessonId is 400', method: 'get', path: () => '/api/admin/homework?lessonId=nope', actor: 'admin', status: 400 },
    // «محاولات الطلاب» by course — `attempt:read`, the sittings list's own
    // permission. The 400 is the DTO doing its job: a junk id must never reach
    // the `::uuid` parameter it would 500 on.
    { label: 'admin attempts overview: anonymous', method: 'get', path: () => '/api/admin/attempts/overview', actor: 'anonymous', status: 401 },
    { label: 'admin attempts overview: student', method: 'get', path: () => '/api/admin/attempts/overview', actor: 'student', status: 403 },
    { label: 'admin attempts overview: admin', method: 'get', path: () => '/api/admin/attempts/overview', actor: 'admin', status: 200 },
    { label: 'admin attempts overview: admin, one course', method: 'get', path: () => `/api/admin/attempts/overview?courseId=${courseId}`, actor: 'admin', status: 200 },
    { label: 'admin attempts overview: admin, junk courseId is 400', method: 'get', path: () => '/api/admin/attempts/overview?courseId=nope', actor: 'admin', status: 400 },
    { label: 'admin homework detail: anonymous', method: 'get', path: () => `/api/admin/homework/${randomUUID()}`, actor: 'anonymous', status: 401 },
    { label: 'admin homework detail: student', method: 'get', path: () => `/api/admin/homework/${randomUUID()}`, actor: 'student', status: 403 },
    { label: 'admin homework detail: admin, unknown submission', method: 'get', path: () => `/api/admin/homework/${randomUUID()}`, actor: 'admin', status: 404 },
    { label: 'admin homework image: anonymous', method: 'get', path: () => `/api/admin/homework/images/${randomUUID()}`, actor: 'anonymous', status: 401 },
    { label: 'admin homework image: student', method: 'get', path: () => `/api/admin/homework/images/${randomUUID()}`, actor: 'student', status: 403 },
    // 404 and not 400: proof the static `images/` segment wins over `:id`.
    { label: 'admin homework image: admin, unknown page', method: 'get', path: () => `/api/admin/homework/images/${randomUUID()}`, actor: 'admin', status: 404 },
    {
      label: 'admin homework review: anonymous',
      method: 'post',
      path: () => `/api/admin/homework/${randomUUID()}/review`,
      actor: 'anonymous',
      body: () => ({ decision: 'accepted', grade: 90, message: 'تمام كده.' }),
      status: 401,
    },
    {
      label: 'admin homework review: student',
      method: 'post',
      path: () => `/api/admin/homework/${randomUUID()}/review`,
      actor: 'student',
      body: () => ({ decision: 'accepted', grade: 90, message: 'تمام كده.' }),
      status: 403,
    },
    {
      // A well-formed body, so this passes the pipe and the `homework:review`
      // gate and 404s on the submission itself — proof the gate runs and the
      // route reaches real business logic. What the review DOES is
      // `homework.service.spec.ts`'s job.
      label: 'admin homework review: admin, unknown submission',
      method: 'post',
      path: () => `/api/admin/homework/${randomUUID()}/review`,
      actor: 'admin',
      body: () => ({ decision: 'accepted', grade: 90, message: 'تمام كده.' }),
      status: 404,
    },
    {
      // The contract's own refusal, reached through the real pipe: a mark on
      // work that is coming back is a mark on something that does not exist
      // yet. 400 BEFORE the 404 above, because validation runs first.
      label: 'admin homework review: admin, grade on needs_work is 400',
      method: 'post',
      path: () => `/api/admin/homework/${randomUUID()}/review`,
      actor: 'admin',
      body: () => ({ decision: 'needs_work', grade: 60, message: 'مراجعة صغيرة.' }),
      status: 400,
    },

    // ── «قسم الكتب» — the catalogue ────────────────────────────────────────
    // `book:read`/`book:write`, never `book-order:*`: what is ON SALE and what
    // somebody has BOUGHT are different objects. `GET /api/books` is the public
    // shop and is deliberately open to anonymous — it is a shop window.
    { label: 'books catalog: anonymous', method: 'get', path: () => '/api/books', actor: 'anonymous', status: 200 },
    { label: 'admin books list: anonymous', method: 'get', path: () => '/api/admin/books', actor: 'anonymous', status: 401 },
    { label: 'admin books list: student', method: 'get', path: () => '/api/admin/books', actor: 'student', status: 403 },
    { label: 'admin books list: admin', method: 'get', path: () => '/api/admin/books', actor: 'admin', status: 200 },
    { label: 'admin books create: anonymous', method: 'post', path: () => '/api/admin/books', actor: 'anonymous', status: 401 },
    { label: 'admin books create: student', method: 'post', path: () => '/api/admin/books', actor: 'student', status: 403 },
    { label: 'admin books patch: anonymous', method: 'patch', path: () => `/api/admin/books/${randomUUID()}`, actor: 'anonymous', status: 401 },
    { label: 'admin books patch: student', method: 'patch', path: () => `/api/admin/books/${randomUUID()}`, actor: 'student', status: 403 },
    { label: 'admin books delete: anonymous', method: 'delete', path: () => `/api/admin/books/${randomUUID()}`, actor: 'anonymous', status: 401 },
    { label: 'admin books delete: student', method: 'delete', path: () => `/api/admin/books/${randomUUID()}`, actor: 'student', status: 403 },
    // المصروفات. `expense:read`/`expense:write` — the overview is on the READ
    // one even though it reports subscription revenue: see the controller's own
    // note on why that split is the useful one.
    { label: 'admin expenses list: anonymous', method: 'get', path: () => '/api/admin/expenses', actor: 'anonymous', status: 401 },
    { label: 'admin expenses list: student', method: 'get', path: () => '/api/admin/expenses', actor: 'student', status: 403 },
    { label: 'admin expenses list: admin', method: 'get', path: () => '/api/admin/expenses', actor: 'admin', status: 200 },
    { label: 'finance overview: anonymous', method: 'get', path: () => '/api/admin/expenses/overview', actor: 'anonymous', status: 401 },
    { label: 'finance overview: student', method: 'get', path: () => '/api/admin/expenses/overview', actor: 'student', status: 403 },
    { label: 'finance overview: admin', method: 'get', path: () => '/api/admin/expenses/overview', actor: 'admin', status: 200 },
    { label: 'finance report: anonymous', method: 'get', path: () => '/api/admin/expenses/report', actor: 'anonymous', status: 401 },
    { label: 'finance report: student', method: 'get', path: () => '/api/admin/expenses/report', actor: 'student', status: 403 },
    { label: 'finance report: admin', method: 'get', path: () => '/api/admin/expenses/report', actor: 'admin', status: 200 },
    { label: 'admin expenses create: anonymous', method: 'post', path: () => '/api/admin/expenses', actor: 'anonymous', status: 401 },
    { label: 'admin expenses create: student', method: 'post', path: () => '/api/admin/expenses', actor: 'student', status: 403 },
    { label: 'admin expenses patch: anonymous', method: 'patch', path: () => `/api/admin/expenses/${randomUUID()}`, actor: 'anonymous', status: 401 },
    { label: 'admin expenses patch: student', method: 'patch', path: () => `/api/admin/expenses/${randomUUID()}`, actor: 'student', status: 403 },
    { label: 'admin expenses delete: anonymous', method: 'delete', path: () => `/api/admin/expenses/${randomUUID()}`, actor: 'anonymous', status: 401 },
    { label: 'admin expenses delete: student', method: 'delete', path: () => `/api/admin/expenses/${randomUUID()}`, actor: 'student', status: 403 },
    // «أكواد الفتح» — the admin half is `payment:*`, the student half is the
    // student's own `enrollment:*`.
    { label: 'unlock codes list: anonymous', method: 'get', path: () => '/api/admin/unlock-codes', actor: 'anonymous', status: 401 },
    { label: 'unlock codes list: student', method: 'get', path: () => '/api/admin/unlock-codes', actor: 'student', status: 403 },
    { label: 'unlock codes list: admin', method: 'get', path: () => '/api/admin/unlock-codes', actor: 'admin', status: 200 },
    { label: 'unlock codes courses: anonymous', method: 'get', path: () => '/api/admin/unlock-codes/courses', actor: 'anonymous', status: 401 },
    { label: 'unlock codes courses: student', method: 'get', path: () => '/api/admin/unlock-codes/courses', actor: 'student', status: 403 },
    { label: 'unlock codes courses: admin', method: 'get', path: () => '/api/admin/unlock-codes/courses', actor: 'admin', status: 200 },
    { label: 'unlock codes tree: anonymous', method: 'get', path: () => `/api/admin/unlock-codes/courses/${randomUUID()}/tree`, actor: 'anonymous', status: 401 },
    { label: 'unlock codes tree: student', method: 'get', path: () => `/api/admin/unlock-codes/courses/${randomUUID()}/tree`, actor: 'student', status: 403 },
    { label: 'unlock codes tree: admin, unknown course', method: 'get', path: () => `/api/admin/unlock-codes/courses/${randomUUID()}/tree`, actor: 'admin', status: 404 },
    { label: 'unlock codes create: anonymous', method: 'post', path: () => '/api/admin/unlock-codes', actor: 'anonymous', status: 401 },
    { label: 'unlock codes create: student', method: 'post', path: () => '/api/admin/unlock-codes', actor: 'student', status: 403 },
    { label: 'unlock codes revoke: anonymous', method: 'post', path: () => `/api/admin/unlock-codes/${randomUUID()}/revoke`, actor: 'anonymous', status: 401 },
    { label: 'unlock codes revoke: student', method: 'post', path: () => `/api/admin/unlock-codes/${randomUUID()}/revoke`, actor: 'student', status: 403 },
    { label: 'unlock codes revoke: admin, unknown code', method: 'post', path: () => `/api/admin/unlock-codes/${randomUUID()}/revoke`, actor: 'admin', status: 404 },
    { label: 'unlock codes delete: anonymous', method: 'delete', path: () => `/api/admin/unlock-codes/${randomUUID()}`, actor: 'anonymous', status: 401 },
    { label: 'unlock codes delete: student', method: 'delete', path: () => `/api/admin/unlock-codes/${randomUUID()}`, actor: 'student', status: 403 },
    { label: 'my unlock codes: anonymous', method: 'get', path: () => '/api/me/unlock-codes', actor: 'anonymous', status: 401 },
    { label: 'my unlock codes: student', method: 'get', path: () => '/api/me/unlock-codes', actor: 'student', status: 200 },
    { label: 'redeem unlock code: anonymous', method: 'post', path: () => '/api/me/unlock-codes/redeem', actor: 'anonymous', status: 401, body: () => ({ code: 'ZZZZZZ' }) },
    // Passes the gate and reaches the service, which has no such code.
    { label: 'redeem unlock code: student, unknown code', method: 'post', path: () => '/api/me/unlock-codes/redeem', actor: 'student', status: 404, body: () => ({ code: 'ZZZZZZ' }) },
    { label: 'redeem unlock code: student, malformed code is refused on SHAPE (400)', method: 'post', path: () => '/api/me/unlock-codes/redeem', actor: 'student', status: 400, body: () => ({ code: 'O0I1' }) },
    // «السناتر» — admin routes are `center:*` (admin holds all); the student
    // pair is the student's own `profile:read`.
    { label: 'centers list: anonymous', method: 'get', path: () => '/api/admin/centers', actor: 'anonymous', status: 401 },
    { label: 'centers list: student', method: 'get', path: () => '/api/admin/centers', actor: 'student', status: 403 },
    { label: 'centers list: admin', method: 'get', path: () => '/api/admin/centers', actor: 'admin', status: 200 },
    { label: 'centers finance: anonymous', method: 'get', path: () => '/api/admin/centers/finance', actor: 'anonymous', status: 401 },
    { label: 'centers finance: student', method: 'get', path: () => '/api/admin/centers/finance', actor: 'student', status: 403 },
    { label: 'centers finance: admin', method: 'get', path: () => '/api/admin/centers/finance', actor: 'admin', status: 200 },
    { label: 'centers scan: anonymous', method: 'post', path: () => '/api/admin/centers/attendance/scan', actor: 'anonymous', status: 401 },
    { label: 'centers scan: student', method: 'post', path: () => '/api/admin/centers/attendance/scan', actor: 'student', status: 403 },
    { label: 'centers manual attendance: anonymous', method: 'post', path: () => '/api/admin/centers/attendance/manual', actor: 'anonymous', status: 401 },
    { label: 'centers manual attendance: student', method: 'post', path: () => '/api/admin/centers/attendance/manual', actor: 'student', status: 403 },
    { label: 'centers remove attendance: anonymous', method: 'delete', path: () => `/api/admin/centers/attendance/${randomUUID()}`, actor: 'anonymous', status: 401 },
    { label: 'centers remove attendance: student', method: 'delete', path: () => `/api/admin/centers/attendance/${randomUUID()}`, actor: 'student', status: 403 },
    { label: 'centers student attendance: anonymous', method: 'get', path: () => `/api/admin/centers/students/${randomUUID()}/attendance`, actor: 'anonymous', status: 401 },
    { label: 'centers student attendance: student', method: 'get', path: () => `/api/admin/centers/students/${randomUUID()}/attendance`, actor: 'student', status: 403 },
    { label: 'centers set booking: anonymous', method: 'put', path: () => `/api/admin/centers/students/${randomUUID()}/booking`, actor: 'anonymous', status: 401 },
    { label: 'centers set booking: student', method: 'put', path: () => `/api/admin/centers/students/${randomUUID()}/booking`, actor: 'student', status: 403 },
    { label: 'centers slot bookings: anonymous', method: 'get', path: () => `/api/admin/centers/slots/${randomUUID()}/bookings`, actor: 'anonymous', status: 401 },
    { label: 'centers slot bookings: student', method: 'get', path: () => `/api/admin/centers/slots/${randomUUID()}/bookings`, actor: 'student', status: 403 },
    { label: 'centers slot sheet: anonymous', method: 'get', path: () => `/api/admin/centers/slots/${randomUUID()}/attendance`, actor: 'anonymous', status: 401 },
    { label: 'centers slot sheet: student', method: 'get', path: () => `/api/admin/centers/slots/${randomUUID()}/attendance`, actor: 'student', status: 403 },
    { label: 'centers patch slot: anonymous', method: 'patch', path: () => `/api/admin/centers/slots/${randomUUID()}`, actor: 'anonymous', status: 401 },
    { label: 'centers patch slot: student', method: 'patch', path: () => `/api/admin/centers/slots/${randomUUID()}`, actor: 'student', status: 403 },
    { label: 'centers delete slot: anonymous', method: 'delete', path: () => `/api/admin/centers/slots/${randomUUID()}`, actor: 'anonymous', status: 401 },
    { label: 'centers delete slot: student', method: 'delete', path: () => `/api/admin/centers/slots/${randomUUID()}`, actor: 'student', status: 403 },
    { label: 'centers create: anonymous', method: 'post', path: () => '/api/admin/centers', actor: 'anonymous', status: 401 },
    { label: 'centers create: student', method: 'post', path: () => '/api/admin/centers', actor: 'student', status: 403 },
    { label: 'centers patch: anonymous', method: 'patch', path: () => `/api/admin/centers/${randomUUID()}`, actor: 'anonymous', status: 401 },
    { label: 'centers patch: student', method: 'patch', path: () => `/api/admin/centers/${randomUUID()}`, actor: 'student', status: 403 },
    { label: 'centers delete: anonymous', method: 'delete', path: () => `/api/admin/centers/${randomUUID()}`, actor: 'anonymous', status: 401 },
    { label: 'centers delete: student', method: 'delete', path: () => `/api/admin/centers/${randomUUID()}`, actor: 'student', status: 403 },
    { label: 'centers create slot: anonymous', method: 'post', path: () => `/api/admin/centers/${randomUUID()}/slots`, actor: 'anonymous', status: 401 },
    { label: 'centers create slot: student', method: 'post', path: () => `/api/admin/centers/${randomUUID()}/slots`, actor: 'student', status: 403 },
    { label: 'centers public list: anonymous', method: 'get', path: () => '/api/centers', actor: 'anonymous', status: 401 },
    { label: 'centers public list: student', method: 'get', path: () => '/api/centers', actor: 'student', status: 200 },
    { label: 'my center booking: anonymous', method: 'get', path: () => '/api/me/center-booking', actor: 'anonymous', status: 401 },
  ];

  it.each(MATRIX.map((row) => [row.label, row] as const))('%s', async (_label, row) => {
    const app = apps[row.actor]();
    let call = request(app.getHttpServer())[row.method](row.path());
    if (row.body) call = call.send(row.body() as object);
    await call.expect(row.status);
  });

  describe('coverage', () => {
    /**
     * Routes intentionally NOT covered by this file's own MATRIX, with the
     * reason greppable in one place. `quiz.authz.spec.ts` covers the first
     * group in full; the rest are documented, narrow gaps (see the Task
     * 9-15 report for the honest count).
     */
    const COVERED_BY_QUIZ_AUTHZ_SPEC = new Set<string>([
      'GET /api/quiz/lessons/:lessonId',
      'POST /api/quiz/quizzes/:quizId/attempts',
      'POST /api/quiz/attempts/:attemptId/resume',
      'PUT /api/quiz/attempts/:attemptId/answers',
      'POST /api/quiz/attempts/:attemptId/flag',
      'POST /api/quiz/attempts/:attemptId/signals',
      'POST /api/quiz/attempts/:attemptId/submit',
      'GET /api/quiz/attempts/:attemptId/preflight',
      'GET /api/quiz/attempts/:attemptId/review',
      'POST /api/quiz/attempts/:attemptId/questions/:slotPosition/check',
      'POST /api/quiz/attempt-questions/:id/appeals',
      'GET /api/quiz/attempts/:attemptId/appeals',
      'GET /api/admin/appeals',
      'PATCH /api/admin/appeals/:id',
      'GET /api/admin/questions/categories',
      'POST /api/admin/questions/categories',
      'GET /api/admin/questions',
      'POST /api/admin/questions',
      'GET /api/admin/questions/:bankEntryId',
      'PATCH /api/admin/questions/:bankEntryId',
      'POST /api/admin/questions/:versionId/publish',
      'POST /api/admin/questions/:bankEntryId/duplicate',
      'POST /api/admin/questions/bulk',
      'GET /api/admin/quizzes/lesson/:lessonId',
      'PUT /api/admin/quizzes/lesson/:lessonId',
      'GET /api/admin/quizzes/:quizId',
      'POST /api/admin/quizzes/:quizId/slots',
      'DELETE /api/admin/quizzes/:quizId/slots/:slotId',
      'PATCH /api/admin/quizzes/:quizId/slots/order',
      // The mark a question is worth in ONE exam. Declared below the `order`
      // route in the controller so it cannot swallow it — the matrix covers
      // both, which is what makes that ordering a tested property rather than
      // a comment.
      'PATCH /api/admin/quizzes/:quizId/slots/:slotId',
      'POST /api/admin/quizzes/:quizId/pools',
      'PATCH /api/admin/quizzes/:quizId/lesson',
      'POST /api/admin/quizzes/:quizId/publish',
      'GET /api/admin/attempts',
      'GET /api/admin/quizzes/:quizId/attempts',
      'GET /api/admin/attempts/:id/review',
      'POST /api/admin/attempts/:id/reopen',
      'POST /api/admin/attempts/:id/extra-time',
      'POST /api/admin/quizzes/:quizId/students/:userId/extra-attempt',
      'GET /api/admin/quizzes/:quizId/analytics',
      // امتحانات الشهر — the authoring surface. `quiz:write`, never
      // `quiz:read`: that one is in the STUDENT permission set, and gating an
      // admin surface on a student permission is the bug `nav-items.ts`
      // documents at length on its courses row.
      'GET /api/admin/exams',
      'GET /api/admin/exams/courses/:courseId/lessons',
      'POST /api/admin/exams',
      'PATCH /api/admin/exams/:lessonId',
      'PUT /api/admin/exams/:lessonId/published',
      'POST /api/admin/exams/:lessonId/duplicate',
      'DELETE /api/admin/exams/:lessonId',
      // التصحيح اليدوي, `attempt:grade`. Declared with the literal
      // `grading-queue` segment BEFORE `attempts/:attemptId/...` so it cannot
      // be swallowed as an attempt id — the matrix covers both, which is what
      // makes that ordering a tested property rather than a comment.
      'GET /api/admin/grading-queue',
      'GET /api/admin/grading-queue/count',
      'GET /api/admin/grading-results',
      'PATCH /api/admin/attempts/:attemptId/mark',
      'PATCH /api/admin/attempts/:attemptId/score',
      'GET /api/admin/attempts/:attemptId/grading',
      'PATCH /api/admin/attempts/:attemptId/questions/:attemptQuestionId/grade',
    ]);

    /**
     * Genuinely not covered by either file, with the reason -- honest gaps,
     * not silently dropped. `POST /api/security/csp-report` is covered by
     * `csp-report.controller.spec.ts` instead (it needs no permission
     * dimension at all: it is `@Public()` and unconditionally 204).
     */
    const KNOWN_GAPS = new Set<string>([
      // Multipart file upload; exercising a real 2xx here needs the same
      // magic-byte-valid PNG fixture `media.service.spec.ts` already uses,
      // which is a unit test, not this matrix's concern. The 401/403 denial
      // rows for `POST /api/media` above ARE covered.
      'POST /api/media',
      // Same multipart problem as `POST /api/media`, for the same reason: a
      // real 2xx needs a magic-byte-valid PNG fixture, and without one every
      // permitted actor hits the same 400 — a row that would say nothing about
      // WHO may call it. `media.service.spec.ts` covers `uploadAvatar`'s gates
      // on a real fixture; the 401 denial row above IS covered here.
      'POST /api/profile/avatar',
      // Same multipart problem as `POST /api/media` and `POST
      // /api/profile/avatar` — a real 2xx needs a magic-byte-valid image
      // fixture, and without one every permitted actor hits the same 400
      // regardless of role. The plain-JSON routes around it (`POST
      // /payments/submissions`, `GET /payments/submissions/me`, and the whole
      // admin review surface) ARE covered above.
      'POST /api/payments/screenshot',
      // «التحويلات الواردة» — InstaPay notifications forwarded by the Android
      // handset that receives them, holding `INSTAPAY_INGEST_TOKEN`. Not a
      // browser route: its actor is a device, so none of anonymous/student/
      // admin is the question, exactly as with the WhatsApp sidecar's relay
      // below. The token check is exercised directly in
      // `transfers-ingest.controller.spec.ts`; the admin-authenticated twin of
      // this ingest (`POST /api/admin/transfers/ingest`) IS covered above.
      'POST /api/ingest/transfers',
      // «شركة الشحن» — Torod's status webhook, holding `TOROD_WEBHOOK_TOKEN`
      // in its path. Same shape as the InstaPay ingest above: the actor is a
      // server, not a browser, so none of anonymous/student/admin is the
      // question. The webhook's effects are pinned in
      // `book-order-courier.service.spec.ts`.
      'POST /api/webhooks/torod/:token',
      // Same multipart problem, same reasoning — the book-order proof
      // upload. The plain-JSON routes around it (create, payment, mine, and
      // the whole admin surface) ARE covered above.
      'POST /api/book-orders/screenshot',
      // Same multipart problem — the centre reservation's transfer screenshot.
      'POST /api/center-reservations/screenshot',
      // 400s for anything but a video-kind lesson regardless of actor (a
      // business rule, not an authorization one) -- this fixture's lesson is
      // text-kind, so every actor would hit the same 400 here and the row
      // would test nothing about WHO may call it. `open`/`dwell`/`complete`
      // on the same lesson already cover the enrollment-ownership dimension.
      'POST /api/lessons/:lessonId/heartbeat',
      // The WhatsApp sidecar's relay, not a browser route at all — its actor
      // is a container on the compose network, not one of
      // anonymous/student/admin, so it does not fit this file's model. Its
      // own shared-secret check is exercised directly in
      // `whatsapp-inbound.controller.spec.ts`.
      'POST /api/marketing/wa/inbound',
      // The delivery-receipt relay, same actor and same shared secret — a
      // container on the compose network, so none of anonymous/student/admin
      // is the caller and there is no row in this file to write. Its token
      // check and every status branch are exercised directly in
      // `whatsapp-receipt.controller.spec.ts`.
      'POST /api/marketing/wa/receipt',
      // «مين كلّمني على واتساب» — the sidecar reporting the linked number's
      // old chats, same actor and same shared secret as the two relays above.
      // Its token check is exercised in `wa-history-ingest.controller.spec.ts`;
      // the admin read it feeds (`GET /api/admin/wa-history/summary`) IS
      // covered above.
      'POST /api/marketing/wa/history',
    ]);

    /**
     * Builds a matcher straight from the route's OWN declared shape (real
     * `:param` placeholders, from `enumerateRoutes()` — not a guess at what
     * an interpolated id "looks like"). A MATRIX row's `path()` return value
     * matches a registered route when every STATIC segment is identical and
     * every `:param` position in the registered route lines up with
     * something (anything) in the row's rendered path.
     */
    function matchesRoute(routePath: string, renderedPath: string): boolean {
      /*
       * ⚠️ THE QUERY STRING IS NOT PART OF THE PATH, and until a row carried one
       * nothing here had to say so.
       *
       * A row's `path()` renders what the request actually asks for, so a route
       * that needs a parameter to be meaningful renders it —
       * `/api/admin/broadcast/recipient-count?type=all`. `enumerateRoutes()`
       * reports the registered path, which has no query. Compared segment by
       * segment those differ in the last one, so the route matched no row and
       * was reported as having no authorization coverage at all — while the
       * three rows asserting its 401/403/200 sat in the matrix, passing.
       *
       * It failed only on the branch that added the first such row, and only in
       * the coverage meta-test, which is the most confusing shape this could
       * have taken: real coverage, green assertions, and a gate saying the route
       * is unguarded.
       */
      const pathOnly = (value: string) => value.replace(/\?.*$/, '');
      const routeSegments = pathOnly(routePath).split('/');
      const renderedSegments = pathOnly(renderedPath).split('/');
      if (routeSegments.length !== renderedSegments.length) return false;
      return routeSegments.every(
        (segment, index) => segment.startsWith(':') || segment === renderedSegments[index],
      );
    }

    it('accounts for every registered route across this file, quiz.authz.spec.ts, or a documented gap', () => {
      const explicitlyHandled = new Set([...COVERED_BY_QUIZ_AUTHZ_SPEC, ...KNOWN_GAPS]);

      const uncovered = routes
        .map((route) => ({ key: `${route.method} ${route.path}`, route }))
        .filter(({ key }) => !explicitlyHandled.has(key))
        .filter(
          ({ route }) =>
            !MATRIX.some(
              (row) =>
                row.method.toUpperCase() === route.method && matchesRoute(route.path, row.path()),
            ),
        )
        .map(({ key }) => key);

      expect(uncovered).toEqual([]);
    });

    it('marks nothing public by accident', () => {
      const publicRoutes = routes
        .filter((route) => route.isPublic)
        .map((route) => `${route.method} ${route.path}`)
        .sort();
      expect(publicRoutes).toEqual(
        [
          'GET /api/health',
          /*
           * بوابة ولي الأمر: التلاتة `@Public()` عن قصد، لأن اللي بيدخل
           * **مالوش حساب** — الحارس العادي بيدوّر على جلسة طالب ومالوش
           * معنى عليه. الكود هو اللي بيثبت إنه مصرّح له، وبيتفحص في الخدمة
           * مع الحد على المحاولات؛ و`/me` بيتحقق من التوقيع في كل طلب.
           *
           * والاتنين اللي بيكتبوا كوكي عليهم `@RequireCsrf()` كمان — نفس
           * اللي راوتس المساعد ماشية عليه.
           */
          'POST /api/guardian/sign-in',
          'POST /api/guardian/sign-out',
          'GET /api/guardian/me',
          /*
           * «نسيت كلمة السر». Public because the caller is, by definition,
           * somebody who cannot sign in. Both are `@RequireCsrf()` writes,
           * both 404 where `passwordReset` is off, and neither tells a caller
           * anything about an account: `request` answers alike for every
           * number and sends after the response; `confirm` has one refusal
           * for everything that is not a right, live code.
           */
          'POST /api/password-reset/request',
          'POST /api/password-reset/confirm',
          'GET /api/taxonomy',
          'GET /api/catalog/courses',
          'GET /api/catalog/courses/:slug',
          /*
           * لوحة الشرف. PUBLIC on purpose — it is drawn on the landing page,
           * before anyone signs in.
           *
           * ⚠️ It is also the ONLY public payload on this platform that
           * describes a named minor: a student's full name and their photo.
           * Two things keep that deliberate rather than accidental, and both
           * are worth re-reading before this line is ever widened:
           *
           *   · membership is `honor_board_at IS NOT NULL`, which only an
           *     instructor's own press sets. Nothing derives it from a score.
           *   · the projection carries NO ids — not the user's, not the
           *     attempt's — so the board cannot be used to enumerate students
           *     from an unauthenticated page.
           */
          'GET /api/catalog/honor-board',
          'GET /api/settings/branding',
          'GET /api/settings/public',
          // «عدد السوشيال ميديا»: numbers the admin chose to publish on the
          // landing page, and nothing else. 404 where the feature is off.
          'GET /api/settings/social-counts',
          'GET /api/flags',
          /*
           * صلاحيات الستاك. عام لنفس سبب `GET /api/flags` فوقه: اللي بيقراه
           * هو الرندر، والصفحة الرئيسية بتترسم لزائر مش مسجّل — فبلوك الكتب
           * لازم ما يترسمش أصلًا بدل ما يترسم ويختفي بعد تسجيل الدخول.
           *
           * والرد كله بوليانات عن الستاك نفسه: «بيعرض كتب ولا لأ»، وهي
           * معلومة أي زائر شايفها بعينه أول ما يفتح الصفحة.
           */
          'GET /api/entitlements',
          'GET /api/navigation',
          'GET /api/home-blocks',
          // «البانرات الترويجية». Read only, shared by every student so the web
          // can cache it once; inactive and ended rows are filtered in SQL.
          'GET /api/promo-banners',
          // «نيوز». Reads only, and the service filters `status: 'published'`
          // in SQL, so a draft is unreachable rather than merely unlinked.
          'GET /api/news',
          'GET /api/news/:slug',
          /* «ملفات PDF» — the list, a page, and the file. Published rows only
             (WHERE-clause filter, `PdfsService`); the download is the link
             that goes under a YouTube video, so it must need no account. */
          'GET /api/pdfs',
          'GET /api/pdfs/:slug',
          'GET /api/pdfs/:slug/download',
          // The same file `inline`, framed by the student shell's reader.
          'GET /api/pdfs/:slug/view',
          // «اختبارات مجانية» — the LIST only (titles and counts, for the SEO
          // pages). The service filters `published: true` in SQL. The set
          // with its questions and key needs a session since 2026-12-11.
          'GET /api/practice/sets',
          // «قسم الكتب». A shop window: the whole point of the page is that a
          // stranger who tapped a link in a bio can read it. Reads only, and
          // the service filters `isActive: true` in SQL, so a withdrawn title
          // is unreachable rather than merely unlinked — the same shape the
          // news reads above take, for the same reason.
          'GET /api/books',
          'GET /api/media/:prefix/:name',
          // المساعد. The only PUBLIC WRITES in the product — every other
          // entry on this list is a read. They are here deliberately, and
          // they are the reason `@RequireCsrf()` exists: `@Public()` had
          // always implied "no CSRF check either", which was safe only while
          // every public route was a GET.
          'GET /api/assistant/conversations/mine',
          'GET /api/assistant/conversations/mine/summary',
          /*
           * The attachment stream. Public for the same reason as the reads
           * above — a guest's only identity is the `__Host-assistant` cookie,
           * which the auth guard cannot see — and gated by exactly the same
           * `ownerWhere` filter applied inside the query.
           *
           * No `@RequireCsrf()`, unlike the writes below it: this is a GET
           * that changes nothing. What keeps the bytes off a shared machine
           * afterwards is `Cache-Control: private, no-store` on the response.
           */
          'GET /api/assistant/conversations/:id/messages/:messageId/attachment',
          'POST /api/assistant/conversations',
          'POST /api/assistant/conversations/:id/messages',
          'POST /api/assistant/conversations/:id/read',
          'POST /api/assistant/conversations/:id/typing',
          /*
           * The open chat. Public, `@RequireCsrf()`, and the only route on
           * this list that costs money per call — which is why its throttle is
           * the tightest of المساعد's three and why the limit is stated in
           * requests per HOUR as well as per burst. A forged cross-site POST
           * here would not leak anything; it would spend.
           */
          'POST /api/assistant/ask',
          /*
           * The error log's report route — the second public WRITE, and the
           * one that is deliberately NOT `@RequireCsrf()`.
           *
           * Public because the failures most worth knowing about include the
           * ones a signed-out visitor hits on a course page opened from a
           * WhatsApp link: gating it on a session would log only the failures
           * the instructor was already going to hear about.
           *
           * No CSRF guard because the risk المساعد's routes carry does not
           * exist here. There, a forged cross-site POST writes words into a
           * real student's conversation that the instructor then reads as
           * theirs — an impersonation. This appends to a log in which nobody
           * is impersonated, every field is bounded by the schema, and the
           * rows are grouped on a fingerprint rather than appended per call,
           * so the worst a flood achieves is one row with a large counter.
           * The throttle is what bounds the noise.
           */
          'POST /api/errors',
          // التسويق's inbound relay — see its `KNOWN_GAPS` note just above.
          // Public because its caller is the WhatsApp sidecar, which holds no
          // session; `x-wa-token` is the actual gate, checked inside the
          // handler rather than by a guard `enumerateRoutes()` can see.
          'POST /api/marketing/wa/inbound',
          // The receipt relay, and public for the identical reason — same
          // caller, same `x-wa-token`, same absence of a session. It carries
          // less authority than the inbound route, not more: the worst a
          // forged call achieves is stamping `deliveredAt` on a row whose
          // WhatsApp message id the caller already had to know.
          'POST /api/marketing/wa/receipt',
          // The history report, public for the identical reason — same caller,
          // same `x-wa-token`. A forged call can only mark a number «كلّمني»;
          // it writes no inbox row and sends nothing.
          'POST /api/marketing/wa/history',
          /*
           * «التحويلات الواردة» — the Android handset that received the money,
           * forwarding each InstaPay push as it appears. Public for exactly the
           * reason the WhatsApp relay above is: the caller holds no session, so
           * none of anonymous/student/admin is the actor and there is no row in
           * the matrix to write (hence its `KNOWN_GAPS` entry too).
           * `x-instapay-token` is the gate, checked inside the handler rather
           * than by a guard `enumerateRoutes()` can see.
           *
           * ⚠️ Unlike the WhatsApp sidecar's token, this endpoint is reachable
           * from the OPEN INTERNET — the handset is on wifi, not on the compose
           * network — and a request accepted here can open a paid course. So an
           * unset token disables the route outright instead of waving requests
           * through, which is also what makes the feature ship dormant.
           */
          'POST /api/ingest/transfers',
          /*
           * «شركة الشحن» — the courier's webhook. Public for the reason the
           * InstaPay ingest is: their server has no session. Its gate is the
           * token in the path, compared in full before the body is read, and
           * an unset `TOROD_WEBHOOK_TOKEN` refuses everything.
           */
          'POST /api/webhooks/torod/:token',
          /*
           * الكتاب الورقي — guest checkout. Per Ayman: ordering the physical
           * textbook is "a different service" from the platform's login-
           * gated course content, and the course page is already public, so
           * a complete stranger has to be able to fill the address form and
           * pay with zero account friction. `@RequireCsrf()` on the two
           * writes below, for the same reason المساعد's public writes carry
           * it — `@Public()` used to imply "no CSRF check either", safe only
           * while every public route was a GET. Ownership for a caller with
           * no session is the order's own id (a UUIDv7 handed back only to
           * whoever created it) plus `userId: null` in the WHERE clause —
           * see `BookOrdersService.submitPayment`/`getById`'s own notes.
           * `POST /api/book-orders/screenshot` is `@Public()` too — same
           * multipart-upload reasoning as `POST /api/payments/screenshot` —
           * and stays in `KNOWN_GAPS` above for a real 2xx row, but it still
           * belongs on THIS list since it genuinely has no session gate.
           */
          'POST /api/book-orders',
          'POST /api/book-orders/screenshot',
          'POST /api/book-orders/:id/payment',
          'GET /api/book-orders/:id',
          /*
           * «حجز السناتر» — the public reservation page, for the guest book
           * order's reason: the students it is for mostly have no account
           * yet. Ownership is the reservation's own id (UUIDv7, handed back
           * only to whoever made it); every write carries `@RequireCsrf()`.
           */
          'GET /api/center-reservations/config',
          'POST /api/center-reservations',
          'POST /api/center-reservations/screenshot',
          'POST /api/center-reservations/:id/payment',
          'POST /api/center-reservations/:id/confirm',
          'GET /api/center-reservations/:id',
        ].sort(),
      );
    });
  });
});

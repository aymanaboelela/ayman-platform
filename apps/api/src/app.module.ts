import { Module } from '@nestjs/common';
import { APP_FILTER, APP_GUARD, APP_INTERCEPTOR } from '@nestjs/core';
import { ScheduleModule } from '@nestjs/schedule';
import { ThrottlerGuard, ThrottlerModule, seconds } from '@nestjs/throttler';
import { ThrottlerStorageRedisService } from '@nest-lab/throttler-storage-redis';
import type Redis from 'ioredis';
import { LoggerModule } from 'nestjs-pino';
import { AuditModule } from './audit/audit.module';
import { AuthModule } from './auth/auth.module';
import { FeatureGuard } from './auth/guards/feature.guard';
import { PrivateCacheInterceptor } from './common/http/private-cache.interceptor';
import { AllExceptionsFilter } from './common/filters/all-exceptions.filter';
import { ipTrackerFromRequest, trackerFromRequest } from './common/throttle/request-identity';
import { HealthController } from './health/health.controller';
import { PrismaModule } from './prisma/prisma.module';
import { REDIS, RedisModule } from './redis/redis.module';
import { TaxonomyModule } from './modules/taxonomy/taxonomy.module';
import { ProfileModule } from './modules/profile/profile.module';
import { GuardianModule } from './modules/guardian/guardian.module';
import { SecurityModule } from './modules/security/security.module';
import { SessionsModule } from './modules/sessions/sessions.module';
import { EnrollmentModule } from './modules/enrollment/enrollment.module';
import { EntitlementModule } from './modules/entitlement/entitlement.module';
import { ProgressModule } from './modules/progress/progress.module';
import { ContentModule } from './modules/content/content.module';
import { CatalogModule } from './modules/catalog/catalog.module';
import { PlayerModule } from './modules/player/player.module';
import { DashboardModule } from './modules/dashboard/dashboard.module';
import { NotificationsModule } from './modules/notifications/notifications.module';
import { QuizModule } from './modules/quiz/quiz.module';
import { SettingsModule } from './modules/admin/settings/settings.module';
import { StudentsModule } from './modules/admin/students/students.module';
import { AdminTaxonomyModule } from './modules/admin/taxonomy/admin-taxonomy.module';
import { MediaModule } from './modules/media/media.module';
import { FlagsModule } from './modules/admin/flags/flags.module';
import { RolesModule } from './modules/admin/roles/roles.module';
import { NavigationModule } from './modules/admin/navigation/navigation.module';
import { HomeBlocksModule } from './modules/admin/home-blocks/home-blocks.module';
import { AdminHonorBoardModule } from './modules/admin/honor-board/honor-board.module';
import { MarketingModule } from './modules/marketing/marketing.module';
import { NewsModule } from './modules/news/news.module';
import { PdfsModule } from './modules/pdfs/pdfs.module';
import { DesignsModule } from './modules/designs/designs.module';
import { MontageModule } from './modules/montage/montage.module';
import { PracticeModule } from './modules/practice/practice.module';
import { AuditReadModule } from './modules/admin/audit/audit-read.module';
import { DiagnosticsModule } from './modules/diagnostics/diagnostics.module';
import { AssistantModule } from './modules/assistant/assistant.module';
import { FollowUpModule } from './modules/follow-up/follow-up.module';
import { OutreachModule } from './modules/outreach/outreach.module';
import { AutoOutreachModule } from './modules/auto-outreach/auto-outreach.module';
import { CohortAnalyticsModule } from './modules/analytics/analytics.module';
import { PaymentsModule } from './modules/payments/payments.module';
import { BookOrdersModule } from './modules/book-orders/book-orders.module';
import { BooksModule } from './modules/books/books.module';
import { ExpensesModule } from './modules/expenses/expenses.module';
import { UnlockCodesModule } from './modules/unlock-codes/unlock-codes.module';
import { WalletModule } from './modules/wallet/wallet.module';
import { CentersModule } from './modules/centers/centers.module';
import { CenterReservationsModule } from './modules/center-reservations/center-reservations.module';
import { HomeworkModule } from './modules/homework/homework.module';
import { DailyEssayModule } from './modules/daily-essay/daily-essay.module';
import { TenantEntitlementsModule } from './modules/tenant-entitlements/tenant-entitlements.module';
import { ArenaModule } from './modules/arena/arena.module';
import { MistakesModule } from './modules/mistakes/mistakes.module';
import { ShareCardsModule } from './modules/share-cards/share-cards.module';
import { ReferralsModule } from './modules/referrals/referrals.module';
import { PromoBannersModule } from './modules/promo-banners/promo-banners.module';
import { SubscribersModule } from './modules/subscribers/subscribers.module';
import { AcquisitionModule } from './modules/acquisition/acquisition.module';
import { AgentTokensModule } from './modules/agent-tokens/agent-tokens.module';
import { WaHistoryModule } from './modules/wa-history/wa-history.module';
import { CouponsModule } from './modules/coupons/coupons.module';
import { AdminMobileModule } from './modules/admin-mobile/admin-mobile.module';
import { SocialPostsModule } from './modules/social-posts/social-posts.module';
import { YoutubeStudioModule } from './modules/youtube-studio/youtube-studio.module';
import { LiveModule } from './modules/live/live.module';
import { EngagementModule } from './modules/engagement/engagement.module';
import { AdminProfileModule } from './modules/admin/profile/admin-profile.module';
import { PasswordResetModule } from './modules/password-reset/password-reset.module';
import { LoginLinkModule } from './modules/login-link/login-link.module';
import { redactUrlSecrets } from './common/logging/redact-url';

@Module({
  imports: [
    LoggerModule.forRoot({
      pinoHttp: {
        level: process.env.NODE_ENV === 'production' ? 'info' : 'debug',
        transport:
          process.env.NODE_ENV === 'production'
            ? undefined
            : { target: 'pino-pretty', options: { singleLine: true } },
        // Anything on this list never reaches a log line, in any environment.
        redact: {
          paths: [
            'req.headers.authorization',
            'req.headers.cookie',
            'res.headers["set-cookie"]',
            '*.password',
            '*.token',
            '*.refreshToken',
            '*.client_secret',
          ],
          remove: true,
        },
        // `redact` works on object paths, not inside a string, so the URL gets
        // its own pass: a one-time login link's `?token=` is a live credential
        // until it's opened (CLAUDE.md §1: logs are read by more than one person).
        serializers: {
          req: (req: { url?: string }) => {
            req.url = redactUrlSecrets(req.url);
            return req;
          },
        },
      },
    }),
    RedisModule,
    // Layered limits, now backed by Redis so the counters are shared across
    // every replica — the in-memory store was per-instance and silently
    // multiplied every limit by the replica count (see
    // src/test/throttler-storage.int-spec.ts for the proof).
    //
    // `getTracker` is session-keyed rather than IP-keyed — see
    // `./common/throttle/request-identity` for why an IP bucket is actively
    // wrong for a product whose users sit behind school NATs. `trust proxy` is
    // still a hop count (main.ts), never `true`, so the fallback IP cannot be
    // spoofed via X-Forwarded-For. Copied forward verbatim from the in-memory
    // config — only `storage` changed — so this swap cannot silently revert
    // the session-keying fix.
    ThrottlerModule.forRootAsync({
      imports: [RedisModule],
      inject: [REDIS],
      useFactory: (redis: Redis) => ({
        throttlers: [
          { name: 'short', ttl: seconds(1), limit: 10, getTracker: trackerFromRequest },
          { name: 'medium', ttl: seconds(60), limit: 60, getTracker: trackerFromRequest },
          { name: 'long', ttl: seconds(3600), limit: 1000, getTracker: trackerFromRequest },
          /*
           * The ceiling the three above cannot provide, because all three key
           * on a session cookie that is hashed WITHOUT EVER BEING VALIDATED.
           * `Cookie: session_token=<random>`, changed per request, mints a
           * fresh bucket every time — one header and the limiter is gone.
           * See `ipTrackerFromRequest` for why this cannot be fixed inside the
           * session key.
           *
           * Deliberately generous, and only on the minute window. This is an
           * ABUSE ceiling, not a fairness control — the three above already do
           * fairness, and a tight number here would punish exactly the case
           * they were written for: a school lab where forty students share one
           * NAT address. 1200/min is roughly twenty requests a second sustained
           * from a single address, which no classroom reaches and which still
           * caps a forged-cookie flood at ~1/100th of unlimited.
           *
           * A burst window is deliberately NOT added: every throttler costs a
           * Redis round trip per request, and the `short` limiter above already
           * catches fast bursts for anyone not forging a cookie.
           */
          { name: 'ip', ttl: seconds(60), limit: 1200, getTracker: ipTrackerFromRequest },
        ],
        storage: new ThrottlerStorageRedisService(redis),
      }),
    }),
    // Powers OverdueService's per-minute sweep (Plan 5 Task 12) — a student
    // who closes the laptop mid-attempt still gets graded (or abandoned)
    // instead of sitting `in_progress` forever.
    ScheduleModule.forRoot(),
    PrismaModule,
    // Global: every admin module writes to the hash-chained trail.
    AuditModule,
    TaxonomyModule,
    ProfileModule,
    GuardianModule,
    SessionsModule,
    SecurityModule,
    AuthModule,
    EnrollmentModule,
    EntitlementModule,
    ProgressModule,
    ContentModule,
    CatalogModule,
    PlayerModule,
    DashboardModule,
    QuizModule,
    NotificationsModule,
    SettingsModule,
    StudentsModule,
    AdminTaxonomyModule,
    MediaModule,
    FlagsModule,
    RolesModule,
    NavigationModule,
    HomeBlocksModule,
    AdminHonorBoardModule,
    MarketingModule,
    NewsModule,
    PdfsModule,
    DesignsModule,
    MontageModule,
    // «اختبارات مجانية» — public practice quizzes, gated on `practice.enabled`.
    PracticeModule,
    AuditReadModule,
    AssistantModule,
    OutreachModule,
    // «كمّل الدفع» + «الحساب جاهز» over WhatsApp — behind `outreach.whatsapp`.
    AutoOutreachModule,
    FollowUpModule,
    DiagnosticsModule,
    CohortAnalyticsModule,
    PaymentsModule,
    BooksModule,
    ExpensesModule,
    UnlockCodesModule,
    WalletModule,
    CentersModule,
    CenterReservationsModule,
    BookOrdersModule,
    // الواجب — the exercise on a lecture, and the photographs of the answer.
    HomeworkModule,
    DailyEssayModule,
    /*
     * إيه اللي الستاك ده مسموح له يشغّله — المستند الموقّع اللي صاحب
     * السوفتوير بيصدّره. ⚠️ مش `EntitlementModule` اللي فوق: ده عن وصول
     * الطالب لكورس، وده عن وصول المدرّس لفيتشر.
     */
    TenantEntitlementsModule,
    // «ساحة التحدي» — ماتش مباشر بين طالبين (فلاج `arena.enabled`).
    ArenaModule,
    // «دفتر غلطاتي» — كل سؤال غلط فيه الطالب (فلاج `mistakes.enabled`).
    MistakesModule,
    ShareCardsModule,
    // «دعوة الصحاب» — share links, and the wallet reward on a friend's first real payment.
    ReferralsModule,
    // «البانرات الترويجية» — pictures on top of the student dashboard.
    PromoBannersModule,
    // «المشتركين» — who holds a paid course or month, and who does not.
    SubscribersModule,
    // «مصادر التسجيل» — the ad link an account arrived through, and what each campaign brought.
    AcquisitionModule,
    // «ربط Claude» — scoped keys an AI assistant calls the admin API with.
    AgentTokensModule,
    // «مين كلّمني على واتساب» — the linked number's chats from before the link.
    WaHistoryModule,
    CouponsModule,
    AdminMobileModule,
    SocialPostsModule,
    YoutubeStudioModule,
    // «البث المباشر» — YouTube Live on the stack's own channel (entitlement `live`).
    LiveModule,
    EngagementModule,
    // الملف الشخصي وإدارة حساب الأدمن وتغيير كلمة المرور
    AdminProfileModule,
    // «نسيت كلمة السر» — a code on WhatsApp from the linked number (`passwordReset`).
    PasswordResetModule,
    // «رابط دخول» — recovery for students the pre-2026-12-04 cookie bug signed out.
    LoginLinkModule,
  ],
  controllers: [HealthController],
  providers: [
    { provide: APP_GUARD, useClass: ThrottlerGuard },
    /*
     * الفيتشرز المقفولة على الستاك ده — بترد ٤٠٤ قبل ما الكنترولر يشوف الطلب.
     *
     * هنا ومش في `AuthModule` عن قصد: الجارد ده لازم يشتغل على الراوتات
     * `@Public()` كمان (قسم الكتب ولوحة الشرف عامّين)، و`AuthGuard` بيخرج
     * بدري عليهم. وكمان `AuthModule` بيجرّ Better Auth الـESM اللي التستات
     * مابتقدرش تحمّله، والجارد ده مالوش أي تبعية غير `Reflector`.
     */
    { provide: APP_GUARD, useClass: FeatureGuard },
    // Every non-`@Public()` response gets `Cache-Control: private, no-store`.
    // The API sent no cache header at all, and the analytics CSV exports —
    // full names, governorates, scores — sit on `.csv` paths, an extension
    // Cloudflare caches by default. See the interceptor for the full note.
    { provide: APP_INTERCEPTOR, useClass: PrivateCacheInterceptor },
    { provide: APP_FILTER, useClass: AllExceptionsFilter },
  ],
})
export class AppModule {}

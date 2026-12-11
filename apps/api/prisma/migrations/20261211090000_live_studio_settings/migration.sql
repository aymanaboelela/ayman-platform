-- «البث المباشر» — the rest of the studio's settings, set from the platform
-- (2026-12-11). Additive only: every existing row keeps behaving exactly as
-- before (not for kids, Arabic, no playlist, a real broadcast, the built-in
-- chat cooldown, ads untouched).
ALTER TABLE "app"."live_sessions"
  ADD COLUMN "made_for_kids" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN "language" TEXT NOT NULL DEFAULT 'ar',
  ADD COLUMN "playlist_id" TEXT,
  ADD COLUMN "playlist_item_id" TEXT,
  ADD COLUMN "test" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN "chat_slow_seconds" INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN "chat_subscribers_only" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN "ads" TEXT,
  ADD COLUMN "lesson_id" UUID;

ALTER TABLE "app"."live_sessions"
  ADD CONSTRAINT "live_sessions_ads_check" CHECK ("ads" IS NULL OR "ads" IN ('off', 'on', 'auto')),
  ADD CONSTRAINT "live_sessions_chat_slow_seconds_check" CHECK ("chat_slow_seconds" BETWEEN 0 AND 600);

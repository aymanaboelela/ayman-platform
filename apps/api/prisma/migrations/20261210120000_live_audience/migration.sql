-- «مين يتفرّج» per broadcast (owner's decision 2026-12-10). Additive only:
-- every existing row reads as 'subscribers', which is the default the owner
-- chose for old and new broadcasts alike.
--   everyone    — any signed-in account
--   subscribers — a live full-course / term grant on one of course_ids
--   month       — a live grant on audience_month_id (or the whole of its course)
ALTER TABLE "app"."live_sessions"
  ADD COLUMN "audience" TEXT NOT NULL DEFAULT 'subscribers',
  ADD COLUMN "audience_month_id" UUID;

ALTER TABLE "app"."live_sessions"
  ADD CONSTRAINT "live_sessions_audience_check" CHECK ("audience" IN ('everyone', 'subscribers', 'month'));

-- SET NULL, never CASCADE: deleting a month must not delete a broadcast. A
-- 'month' broadcast left without its month admits nobody (fails closed).
ALTER TABLE "app"."live_sessions"
  ADD CONSTRAINT "live_sessions_audience_month_id_fkey" FOREIGN KEY ("audience_month_id")
  REFERENCES "app"."course_months"("id") ON DELETE SET NULL ON UPDATE CASCADE;

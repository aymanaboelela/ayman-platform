-- «صورة الشهر» — an optional picture on a curriculum month. A month that has
-- one is promoted on the course page as its own card with a direct subscribe
-- button («مراجعة الترم الأول»). Nullable and additive: every existing month
-- keeps drawing exactly as before.
ALTER TABLE "app"."course_months" ADD COLUMN "cover_key" TEXT;

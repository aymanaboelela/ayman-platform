-- «كارت الترم» — the subscribe page draws each term as a card: a picture on
-- top and one short line under its name («الوحدات ١ – ٤ + مراجعة الترم
-- الأول»). Both nullable and defaulting to NULL, so every existing term keeps
-- drawing exactly as it did until an admin fills them in. Metadata-only ADD
-- COLUMNs; no table rewrite, no lock worth the name on a handful of rows.
ALTER TABLE "app"."course_terms" ADD COLUMN "subtitle" TEXT;
ALTER TABLE "app"."course_terms" ADD COLUMN "cover_key" TEXT;

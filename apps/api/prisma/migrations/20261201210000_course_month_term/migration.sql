-- «الترم التاني ليه شهوره» — a month can belong to a term, so the checkout
-- asks for the term before listing its months. Nullable and defaulting to
-- NULL: every existing month stays ungrouped and every checkout unchanged
-- until an admin assigns one. A metadata-only ADD COLUMN; no rewrite.
ALTER TABLE "app"."course_months" ADD COLUMN "term_id" UUID;

ALTER TABLE "app"."course_months"
  ADD CONSTRAINT "course_months_term_id_fkey"
  FOREIGN KEY ("term_id") REFERENCES "app"."course_terms"("id")
  ON DELETE SET NULL ON UPDATE CASCADE;

CREATE INDEX "course_months_term_id_idx" ON "app"."course_months"("term_id");

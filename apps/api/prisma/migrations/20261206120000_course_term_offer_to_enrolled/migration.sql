-- «يظهر للمشتركين» — whether a term's open months are offered to a student who
-- already holds part of the course: the «شهور جديدة اتفتحت» band on the
-- dashboard and the month card inside the course. Off keeps the term on sale
-- on the public subscribe page while staying out of sight from inside, until
-- the teacher turns it on. Defaults to true, so every existing term behaves
-- exactly as before. A constant default makes this a metadata-only ADD COLUMN.
ALTER TABLE "app"."course_terms" ADD COLUMN "offer_to_enrolled" BOOLEAN NOT NULL DEFAULT true;

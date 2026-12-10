-- «رابط دخول» — the bulk send to students the pre-2026-12-04 cookie bug signed
-- out goes out as an ordinary paced campaign, so it gets the campaign runner's
-- pacing, opt-out, number ceiling and blind-send pause for free. This flag is
-- what tells the runner to mint each recipient's own one-time link at send
-- time instead of sending the same text to everyone.
--
-- One nullable-free column with a constant default: Postgres stores the
-- default in the catalogue, so no existing row is rewritten.
ALTER TABLE "app"."marketing_campaigns" ADD COLUMN "login_link" BOOLEAN NOT NULL DEFAULT false;

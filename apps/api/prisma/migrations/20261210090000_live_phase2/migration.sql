-- «البث المباشر» phase 2 — broadcast settings and the chat.
--
-- Only adds: new columns on `live_sessions` (every one with a default or
-- nullable, so the existing rows keep meaning exactly what they meant) and a
-- new `live_chat_messages` table. Runs on every stack at boot. No GRANT:
-- `ALTER DEFAULT PRIVILEGES` in the entrypoint covers new tables. Proved
-- against the dev schema inside a rolled-back transaction (2026-12-09).

-- AlterTable
ALTER TABLE "app"."live_sessions" ADD COLUMN     "auto_start" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "auto_stop" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "category_id" TEXT NOT NULL DEFAULT '27',
ADD COLUMN     "chat_enabled" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "chat_next_poll_at" TIMESTAMPTZ(3),
ADD COLUMN     "chat_page_token" TEXT,
ADD COLUMN     "description" TEXT NOT NULL DEFAULT '',
ADD COLUMN     "enable_dvr" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "latency" TEXT NOT NULL DEFAULT 'ultraLow',
ADD COLUMN     "live_chat_id" TEXT,
ADD COLUMN     "muted_user_ids" TEXT[] DEFAULT ARRAY[]::TEXT[],
ADD COLUMN     "youtube_banned_channels" TEXT[] DEFAULT ARRAY[]::TEXT[],
ADD COLUMN     "privacy" TEXT NOT NULL DEFAULT 'unlisted',
ADD COLUMN     "privacy_after_end" TEXT,
ADD COLUMN     "students_to_youtube" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "tags" TEXT[] DEFAULT ARRAY[]::TEXT[],
ADD COLUMN     "teacher_to_youtube" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "thumbnail_set_at" TIMESTAMPTZ(3),
ADD COLUMN     "youtube_chat_in" BOOLEAN NOT NULL DEFAULT false;

-- CreateTable
CREATE TABLE "app"."live_chat_messages" (
    "id" UUID NOT NULL,
    "live_id" UUID NOT NULL,
    "source" TEXT NOT NULL,
    "user_id" TEXT,
    "author_name" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "pinned" BOOLEAN NOT NULL DEFAULT false,
    "youtube_message_id" TEXT,
    "youtube_author_channel" TEXT,
    "deleted_at" TIMESTAMPTZ(3),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "live_chat_messages_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "live_chat_messages_youtube_message_id_key" ON "app"."live_chat_messages"("youtube_message_id");

-- CreateIndex
CREATE INDEX "live_chat_messages_live_id_created_at_idx" ON "app"."live_chat_messages"("live_id", "created_at");

-- AddForeignKey
ALTER TABLE "app"."live_chat_messages" ADD CONSTRAINT "live_chat_messages_live_id_fkey" FOREIGN KEY ("live_id") REFERENCES "app"."live_sessions"("id") ON DELETE CASCADE ON UPDATE CASCADE;


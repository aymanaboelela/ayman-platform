-- «البث المباشر» — YouTube Live broadcasts run from the admin.
--
-- A new table and two enum changes, nothing touches an existing row:
--   · `live_sessions` is new and starts empty;
--   · `live_status` is a new type;
--   · `notification_kind` gains one value (IF NOT EXISTS, like
--     20261030120000_youtube_connection). Adding an enum value inside the
--     migration's transaction is fine as long as nothing in the SAME
--     transaction uses it, and nothing here does.
--
-- Runs on every stack at boot. A stack with the `live` entitlement off simply
-- never writes a row.

-- CreateEnum
CREATE TYPE "app"."live_status" AS ENUM ('scheduled', 'waiting', 'live', 'ended', 'deleted');

-- AlterEnum
ALTER TYPE "app"."notification_kind" ADD VALUE IF NOT EXISTS 'live_started';

-- CreateTable
CREATE TABLE "app"."live_sessions" (
    "id" UUID NOT NULL,
    "title" TEXT NOT NULL,
    "course_ids" UUID[],
    "broadcast_id" TEXT NOT NULL,
    "stream_id" TEXT NOT NULL,
    "ingest_url" TEXT NOT NULL,
    "backup_ingest_url" TEXT,
    "stream_key_ciphertext" TEXT NOT NULL,
    "status" "app"."live_status" NOT NULL DEFAULT 'waiting',
    "youtube_lifecycle" TEXT,
    "signal" TEXT,
    "concurrent_viewers" INTEGER,
    "checked_at" TIMESTAMPTZ(3),
    "scheduled_start_at" TIMESTAMPTZ(3),
    "started_at" TIMESTAMPTZ(3),
    "ended_at" TIMESTAMPTZ(3),
    "delete_after_hours" INTEGER,
    "scheduled_delete_at" TIMESTAMPTZ(3),
    "deleted_at" TIMESTAMPTZ(3),
    "notified_at" TIMESTAMPTZ(3),
    "last_error" TEXT,
    "mirror_status" "app"."VideoMirrorStatus" NOT NULL DEFAULT 'disabled',
    "mirror_height" INTEGER,
    "mirror_bytes" BIGINT,
    "mirror_error" TEXT,
    "mirror_attempts" INTEGER NOT NULL DEFAULT 0,
    "mirror_at" TIMESTAMP(3),
    "mirror_progress" INTEGER,
    "created_by" TEXT,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "live_sessions_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "live_sessions_broadcast_id_key" ON "app"."live_sessions"("broadcast_id");

-- CreateIndex
CREATE INDEX "live_sessions_status_idx" ON "app"."live_sessions"("status");

-- CreateIndex
CREATE INDEX "live_sessions_scheduled_delete_at_idx" ON "app"."live_sessions"("scheduled_delete_at");

-- CreateIndex
CREATE INDEX "live_sessions_mirror_status_idx" ON "app"."live_sessions"("mirror_status");


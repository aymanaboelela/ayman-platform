-- The browser's own id (the `__Host-device` cookie) next to the device name, so
-- the device limit can tell two phones of the same kind apart. Nullable with no
-- default: a metadata-only ADD COLUMN, and every existing row keeps meaning
-- exactly what it meant (keyed by name) — see
-- `apps/api/src/modules/sessions/device-identity.ts`.
ALTER TABLE "app"."session_devices" ADD COLUMN "device_id" TEXT;

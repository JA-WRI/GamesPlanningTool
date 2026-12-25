-- 50% or more AI generated code
-- Retain the applied migration history. Planning timestamps stay in UTC.
ALTER TABLE "games" DROP COLUMN IF EXISTS "time_zone";

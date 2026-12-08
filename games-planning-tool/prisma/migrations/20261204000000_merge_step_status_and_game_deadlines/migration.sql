-- AI contribution: 50% or more AI-generated
BEGIN;

-- Freeze both inputs until the status and deadline backfills are complete.
LOCK TABLE "tasks", "progress_tracking" IN ACCESS EXCLUSIVE MODE;
ALTER TABLE "tasks" RENAME TO "legacy_tasks";
ALTER INDEX "tasks_pkey" RENAME TO "legacy_tasks_pkey";

CREATE TYPE "PlanningStepKey" AS ENUM (
    'contactInfo', 'teamSize', 'accreditation', 'estimatedCosts', 'reviewAndCompletion'
);

-- Older releases also stored free-form checklist tasks here. Keep their original
-- records outside the dashboard schema before either backfill casts step_key.
DO $$
DECLARE
    planning_keys text[] := enum_range(NULL::"PlanningStepKey")::text[];
BEGIN
    IF EXISTS (SELECT 1 FROM "legacy_tasks" WHERE "step_key" <> ALL (planning_keys)) THEN
        CREATE SCHEMA IF NOT EXISTS planning_archive;
        CREATE TABLE planning_archive.legacy_checklist_tasks AS
        WITH checklist_tasks AS (
            DELETE FROM "legacy_tasks" WHERE "step_key" <> ALL (planning_keys)
            RETURNING *
        )
        SELECT * FROM checklist_tasks;
    END IF;
END $$;

CREATE TABLE "game_step_deadlines" (
    "game_id" INTEGER NOT NULL REFERENCES "games"("id") ON DELETE CASCADE ON UPDATE CASCADE,
    "step_key" "PlanningStepKey" NOT NULL,
    "deadline" DATE NOT NULL,
    PRIMARY KEY ("game_id", "step_key")
);

-- If NSOs had different deadlines, keep the earliest promised date.
INSERT INTO "game_step_deadlines" ("game_id", "step_key", "deadline")
SELECT g."game_id", t."step_key"::"PlanningStepKey", MIN(t."deadline")
FROM "legacy_tasks" t
JOIN "game_nsos" g ON g."id" = t."game_nso_id"
WHERE t."deadline" IS NOT NULL
GROUP BY g."game_id", t."step_key";

CREATE TABLE "tasks" (
    "game_nso_id" UUID NOT NULL CONSTRAINT "tasks_game_nso_id_fkey"
        REFERENCES "game_nsos"("id") ON DELETE CASCADE ON UPDATE CASCADE,
    "step_key" "PlanningStepKey" NOT NULL,
    "status" "TaskStatus" NOT NULL DEFAULT 'NOT_STARTED',
    "note" TEXT,
    "updated_at" TIMESTAMP(3) NOT NULL,
    PRIMARY KEY ("game_nso_id", "step_key")
);

-- Old tasks had no timestamp. Prefer a started task, then the greatest id
-- (the old journey reader's tie-break). Retain distinct notes from duplicates.
INSERT INTO "tasks" ("game_nso_id", "step_key", "status", "note", "updated_at")
SELECT "game_nso_id", "step_key"::"PlanningStepKey",
       (ARRAY_AGG("status" ORDER BY ("status" <> 'NOT_STARTED') DESC, "id" DESC))[1],
       STRING_AGG(DISTINCT "description", E'\n' ORDER BY "description"),
       CURRENT_TIMESTAMP
FROM "legacy_tasks"
GROUP BY "game_nso_id", "step_key";

-- An explicit COC progress status takes precedence. A default in the wide
-- table carries no decision and leaves existing task progress intact.
INSERT INTO "tasks" ("game_nso_id", "step_key", "status", "updated_at")
SELECT p."game_nso_id", s.key::"PlanningStepKey", s.status, p."last_updated"
FROM "progress_tracking" p
CROSS JOIN LATERAL (VALUES
    ('contactInfo', p."contact_info"),
    ('teamSize', p."team_size"),
    ('accreditation', p."accreditation"),
    ('estimatedCosts', p."estimated_costs"),
    ('reviewAndCompletion', p."review_and_completion")
) AS s(key, status)
WHERE s.status <> 'NOT_STARTED'
ON CONFLICT ("game_nso_id", "step_key") DO UPDATE
SET "status" = EXCLUDED."status", "updated_at" = EXCLUDED."updated_at";

DELETE FROM "tasks" WHERE "status" = 'NOT_STARTED' AND "note" IS NULL;
DROP TABLE "progress_tracking", "legacy_tasks";

COMMIT;

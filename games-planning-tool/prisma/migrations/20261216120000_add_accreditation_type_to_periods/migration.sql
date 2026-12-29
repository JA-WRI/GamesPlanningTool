-- Each accreditation period has an accreditation type; keep existing rows valid.
ALTER TABLE "accreditation_periods" ADD COLUMN "accreditation_type_id" INTEGER;

-- There must be at least one type before backfilling legacy rows.
INSERT INTO "accreditation_types" ("name")
SELECT 'Default'
WHERE NOT EXISTS (SELECT 1 FROM "accreditation_types");

-- Legacy rows get the first type enabled for their Game, or the first type overall.
UPDATE "accreditation_periods" AS ap
SET "accreditation_type_id" = COALESCE(
  (
    SELECT gat."accreditation_type_id"
    FROM "game_members" gm
    JOIN "game_accreditation_types" gat ON gat."game_id" = gm."game_id"
    WHERE gm."id" = ap."game_member_id"
    ORDER BY gat."accreditation_type_id"
    LIMIT 1
  ),
  (SELECT at."id" FROM "accreditation_types" at ORDER BY at."id" LIMIT 1)
);

ALTER TABLE "accreditation_periods" ALTER COLUMN "accreditation_type_id" SET NOT NULL;

CREATE INDEX "accreditation_periods_accreditation_type_id_idx" ON "accreditation_periods"("accreditation_type_id");

ALTER TABLE "accreditation_periods" ADD CONSTRAINT "accreditation_periods_accreditation_type_id_fkey" FOREIGN KEY ("accreditation_type_id") REFERENCES "accreditation_types"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

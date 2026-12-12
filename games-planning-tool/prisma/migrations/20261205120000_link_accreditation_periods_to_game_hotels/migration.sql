-- A period now points to the hotel linked to its Game (game_properties),
-- so a hotel can't be removed from a Game while a period uses it.

-- AddColumn: empty for now, filled just below
ALTER TABLE "accreditation_periods" ADD COLUMN "game_property_id" UUID;

-- Fill it: the same hotel, linked to the person's Game
UPDATE "accreditation_periods" AS ap
SET "game_property_id" = gp."id"
FROM "game_members" AS gm, "game_properties" AS gp
WHERE gm."id" = ap."game_member_id"
  AND gp."game_id" = gm."game_id"
  AND gp."property_id" = ap."property_id";

-- Every period's hotel is linked to its Game (the save checks it), so none stay empty
ALTER TABLE "accreditation_periods" ALTER COLUMN "game_property_id" SET NOT NULL;

-- DropForeignKey
ALTER TABLE "accreditation_periods" DROP CONSTRAINT "accreditation_periods_property_id_fkey";

-- DropIndex
DROP INDEX "accreditation_periods_property_id_idx";

-- DropColumn
ALTER TABLE "accreditation_periods" DROP COLUMN "property_id";

-- CreateIndex
CREATE INDEX "accreditation_periods_game_property_id_idx" ON "accreditation_periods"("game_property_id");

-- AddForeignKey: RESTRICT blocks removing a hotel from a Game while it's in use
ALTER TABLE "accreditation_periods" ADD CONSTRAINT "accreditation_periods_game_property_id_fkey" FOREIGN KEY ("game_property_id") REFERENCES "game_properties"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

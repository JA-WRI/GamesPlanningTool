-- CreateTable
CREATE TABLE "accreditation_types" (
    "id" SERIAL NOT NULL,
    "name" TEXT NOT NULL,

    CONSTRAINT "accreditation_types_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "game_accreditation_types" (
    "game_id" INTEGER NOT NULL,
    "accreditation_type_id" INTEGER NOT NULL,

    CONSTRAINT "game_accreditation_types_pkey" PRIMARY KEY ("game_id","accreditation_type_id")
);

-- CreateIndex
CREATE UNIQUE INDEX "accreditation_types_name_key" ON "accreditation_types"("name");

-- CreateIndex
CREATE INDEX "game_accreditation_types_accreditation_type_id_idx" ON "game_accreditation_types"("accreditation_type_id");

-- AddForeignKey
ALTER TABLE "game_accreditation_types" ADD CONSTRAINT "game_accreditation_types_game_id_fkey" FOREIGN KEY ("game_id") REFERENCES "games"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "game_accreditation_types" ADD CONSTRAINT "game_accreditation_types_accreditation_type_id_fkey" FOREIGN KEY ("accreditation_type_id") REFERENCES "accreditation_types"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

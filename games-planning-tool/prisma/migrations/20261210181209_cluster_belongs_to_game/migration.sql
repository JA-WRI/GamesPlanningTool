/*
  Warnings:

  - A unique constraint covering the columns `[game_id,name]` on the table `property_clusters` will be added. If there are existing duplicate values, this will fail.
  - Added the required column `game_id` to the `property_clusters` table without a default value. This is not possible if the table is not empty.

*/
-- DropIndex
DROP INDEX "property_clusters_name_key";

-- AlterTable
ALTER TABLE "property_clusters" ADD COLUMN     "game_id" INTEGER NOT NULL;

-- CreateTable
CREATE TABLE "cluster_occupancy_types" (
    "cluster_id" UUID NOT NULL,
    "occupancy_type_id" UUID NOT NULL,

    CONSTRAINT "cluster_occupancy_types_pkey" PRIMARY KEY ("cluster_id","occupancy_type_id")
);

-- CreateIndex
CREATE INDEX "cluster_occupancy_types_occupancy_type_id_idx" ON "cluster_occupancy_types"("occupancy_type_id");

-- CreateIndex
CREATE UNIQUE INDEX "property_clusters_game_id_name_key" ON "property_clusters"("game_id", "name");

-- AddForeignKey
ALTER TABLE "property_clusters" ADD CONSTRAINT "property_clusters_game_id_fkey" FOREIGN KEY ("game_id") REFERENCES "games"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "cluster_occupancy_types" ADD CONSTRAINT "cluster_occupancy_types_cluster_id_fkey" FOREIGN KEY ("cluster_id") REFERENCES "property_clusters"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "cluster_occupancy_types" ADD CONSTRAINT "cluster_occupancy_types_occupancy_type_id_fkey" FOREIGN KEY ("occupancy_type_id") REFERENCES "occupancy_types"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

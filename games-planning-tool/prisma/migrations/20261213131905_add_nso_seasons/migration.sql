-- Add an empty classification to existing NSOs without inferring seasons.
ALTER TABLE "nsos"
ADD COLUMN "seasons" "Season"[] NOT NULL DEFAULT ARRAY[]::"Season"[];

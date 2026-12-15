UPDATE "nsos"
SET "seasons" = ARRAY['Summer'::"Season"]
WHERE ("name" = 'Athletics Canada' AND "sport" = 'Athletics')
   OR ("name" = 'Swimming Canada' AND "sport" = 'Swimming');

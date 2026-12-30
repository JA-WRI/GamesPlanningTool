BEGIN;

LOCK TABLE "games" IN SHARE MODE;
LOCK TABLE "estimated_cost_items" IN ACCESS EXCLUSIVE MODE;

CREATE TEMP TABLE default_costs ON COMMIT DROP AS
SELECT * FROM (VALUES
    (0, 'Travel Economy Fare', 240000, 'CAD', 'To be Confirmed'),
    (1, 'Athlete Insurance', 5000, 'CAD', NULL),
    (2, 'Support Staff Insurance', 2800, 'CAD', NULL),
    (3, 'Cellphone (local plan)', 10800, 'CAD/day', NULL),
    (4, 'Meals', 11800, 'CAD/meal', '(outside of Village, breakfast incl at most accommodation)'),
    (5, 'Village Meal Voucher', 5700, 'CAD', NULL),
    (6, 'Knife & Fork for Ap', 227900, 'CAD', NULL),
    (7, 'Clothing Package', 320000, 'CAD', NULL)
) AS c(sort_order, name, cost_in_cents, unit_of_measure, notes);

DO $$
DECLARE
  affected UUID;
BEGIN
  WITH ranked AS (
    SELECT i.*,
      row_number() OVER (PARTITION BY game_nso_id ORDER BY id) - 1 AS pos,
      count(*) OVER (PARTITION BY game_nso_id) AS item_count
    FROM "estimated_cost_items" i
  )
  SELECT r.game_nso_id INTO affected
  FROM ranked r
  LEFT JOIN default_costs d ON d.sort_order = r.pos
  WHERE r.item_count <> 8
     OR r.name IS DISTINCT FROM d.name
     OR r.cost_in_cents IS DISTINCT FROM d.cost_in_cents
     OR r.unit_of_measure IS DISTINCT FROM d.unit_of_measure
     OR coalesce(r.notes, '') <> coalesce(d.notes, '')
     OR r."is_covered_by_COC" IS DISTINCT FROM false
     OR r.traveler_category_id IS NOT NULL
  LIMIT 1;

  IF FOUND THEN
    RAISE EXCEPTION 'Review non-default costs for Game NSO % before migration', affected;
  END IF;
END $$;

DELETE FROM "estimated_cost_items";

ALTER TABLE "estimated_cost_items"
  DROP COLUMN "game_nso_id",
  ADD COLUMN "game_id" INTEGER NOT NULL,
  ADD COLUMN "sort_order" INTEGER NOT NULL,
  ADD CONSTRAINT "estimated_cost_items_game_id_fkey"
    FOREIGN KEY ("game_id") REFERENCES "games"("id")
    ON DELETE CASCADE ON UPDATE CASCADE;

CREATE INDEX "estimated_cost_items_game_id_sort_order_idx"
  ON "estimated_cost_items" ("game_id", "sort_order");

INSERT INTO "estimated_cost_items"
  ("game_id", "sort_order", "name", "cost_in_cents", "unit_of_measure", "notes")
SELECT g.id, c.*
FROM "games" g
CROSS JOIN default_costs c
ORDER BY g.id, c.sort_order;

COMMIT;

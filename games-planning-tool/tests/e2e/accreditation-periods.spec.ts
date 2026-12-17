// AI contribution: 50% or more AI-generated.
import crypto from 'crypto';
import { expect, test, type Page } from '@playwright/test';
import {
  createTestGameWithNso,
  deleteTestGameWithNso,
  withClient,
} from './helpers/test-data';

type Fixture = {
  gameId: string;
  nsoId: string;
  memberId: string;
  clusterId: string;
  propertyId: string;
  typeId: number;
  typeName: string;
};

async function addPeriod(
  page: Page,
  start: string,
  end: string,
  typeName: string,
) {
  await page.getByRole('button', { name: '+ Add Accreditation' }).click();
  const dialog = page.getByRole('dialog');
  await expect(dialog).toBeVisible();
  await dialog.getByLabel('Person').selectOption({ label: 'Dana Kowalski' });
  await dialog
    .getByLabel('Accreditation Type')
    .selectOption({ label: typeName });
  await dialog.getByLabel('Hotel').selectOption({ label: 'E2E Hotel' });
  await dialog.getByLabel('Start Date').fill(start);
  await dialog.getByLabel('End Date').fill(end);
  await dialog.getByRole('button', { name: 'Add', exact: true }).click();
  await expect(dialog).toBeHidden();
}

test.describe('Accreditation periods', () => {
  test.describe.configure({ mode: 'serial' });

  let fixture: Fixture;

  test.beforeAll(async () => {
    const game = await createTestGameWithNso();
    const suffix = crypto.randomUUID().slice(0, 8);
    fixture = {
      ...game,
      memberId: crypto.randomUUID(),
      clusterId: crypto.randomUUID(),
      propertyId: crypto.randomUUID(),
      typeId: 0,
      typeName: `E2E Type ${suffix}`,
    };

    await withClient(async (db) => {
      const { rows } = await db.query<{ id: number }>(
        `INSERT INTO accreditation_types (name) VALUES ($1) RETURNING id`,
        [fixture.typeName],
      );
      fixture.typeId = rows[0].id;
      await db.query(
        `INSERT INTO game_accreditation_types (game_id, accreditation_type_id)
         VALUES ($1, $2)`,
        [Number(fixture.gameId), fixture.typeId],
      );
      await db.query(
        `INSERT INTO members (id, first_name, last_name, gender, type, nso_id)
         VALUES ($1, 'Dana', 'Kowalski', 'F', 'Athlete', $2)`,
        [fixture.memberId, fixture.nsoId],
      );
      await db.query(
        `INSERT INTO game_members (id, game_id, member_id)
         VALUES (gen_random_uuid(), $1, $2)`,
        [Number(fixture.gameId), fixture.memberId],
      );
      await db.query(
        `INSERT INTO property_clusters (id, name) VALUES ($1, 'E2E Cluster')`,
        [fixture.clusterId],
      );
      await db.query(
        `INSERT INTO properties (id, cluster_id, name) VALUES ($1, $2, 'E2E Hotel')`,
        [fixture.propertyId, fixture.clusterId],
      );
      await db.query(
        `INSERT INTO game_properties (id, game_id, property_id)
         VALUES (gen_random_uuid(), $1, $2)`,
        [Number(fixture.gameId), fixture.propertyId],
      );
    });
  });

  test.beforeEach(async () => {
    await withClient((db) =>
      db.query(
        `DELETE FROM accreditation_periods WHERE game_member_id IN
           (SELECT id FROM game_members WHERE game_id = $1)`,
        [Number(fixture.gameId)],
      ),
    );
  });

  test.afterAll(async () => {
    if (!fixture) return;
    await withClient(async (db) => {
      await db.query(`DELETE FROM game_members WHERE game_id = $1`, [
        Number(fixture.gameId),
      ]);
      await db.query(`DELETE FROM game_properties WHERE game_id = $1`, [
        Number(fixture.gameId),
      ]);
      await db.query(`DELETE FROM members WHERE id = $1`, [fixture.memberId]);
      await db.query(`DELETE FROM properties WHERE id = $1`, [
        fixture.propertyId,
      ]);
      await db.query(`DELETE FROM property_clusters WHERE id = $1`, [
        fixture.clusterId,
      ]);
      await db.query(
        `DELETE FROM game_accreditation_types WHERE game_id = $1 AND accreditation_type_id = $2`,
        [Number(fixture.gameId), fixture.typeId],
      );
      await db.query(`DELETE FROM accreditation_types WHERE id = $1`, [
        fixture.typeId,
      ]);
    });
    await deleteTestGameWithNso(fixture);
  });

  test('adds a period, shows the bar and keeps it after a reload', async ({
    page,
  }) => {
    await page.goto(`/${fixture.gameId}/${fixture.nsoId}/team-journey?step=2`);

    await addPeriod(page, '2030-07-02', '2030-07-05', fixture.typeName);

    const bar = page.getByRole('button', {
      name: /E2E Hotel, 2030-07-02 to 2030-07-05/,
    });
    await expect(bar).toBeVisible();

    await page.reload();
    await expect(bar).toBeVisible();
  });

  test('shows a period that starts before the Games days', async ({ page }) => {
    await page.goto(`/${fixture.gameId}/${fixture.nsoId}/team-journey?step=2`);

    await addPeriod(page, '2030-06-30', '2030-07-01', fixture.typeName);

    await expect(page.getByText('30-Jun', { exact: true })).toBeVisible();
    await expect(
      page.getByRole('button', {
        name: /E2E Hotel, 2030-06-30 to 2030-07-01/,
      }),
    ).toBeVisible();
  });

  test('draws back-to-back periods of the same hotel as one bar', async ({
    page,
  }) => {
    await page.goto(`/${fixture.gameId}/${fixture.nsoId}/team-journey?step=2`);

    await addPeriod(page, '2030-07-06', '2030-07-07', fixture.typeName);
    await expect(
      page.getByRole('button', { name: /E2E Hotel, 2030-07-06 to 2030-07-07/ }),
    ).toBeVisible();
    await addPeriod(page, '2030-07-08', '2030-07-09', fixture.typeName);

    await expect(
      page.getByRole('button', {
        name: /E2E Hotel, 2030-07-06 to 2030-07-09/,
      }),
    ).toBeVisible();
    await expect(
      page.getByRole('button', {
        name: /E2E Hotel, 2030-07-06 to 2030-07-07/,
      }),
    ).toHaveCount(0);
  });
});

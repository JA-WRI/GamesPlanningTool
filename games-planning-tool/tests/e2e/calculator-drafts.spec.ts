// AI contribution: Above 50% AI-generated
import { expect, test } from '@playwright/test';
import { requireLocalDatabaseUrl } from './helpers/local-database';
import {
  createTestGameWithNso,
  deleteTestGameWithNso,
  withClient,
} from './helpers/test-data';

const category = 'Travel Economy Fare';

test('Game costs stay read-only across currency changes and reloads', async ({
  page,
}) => {
  test.setTimeout(60_000);

  const database = new URL(requireLocalDatabaseUrl()).pathname.slice(1);
  if (!database.endsWith('_test')) {
    throw new Error(
      'Calculator E2E tests require a dedicated *_test database.',
    );
  }
  const fixture = await createTestGameWithNso();
  try {
    await withClient(async (client) => {
      await client.query(
        `INSERT INTO estimated_cost_items (name, cost_in_cents, unit_of_measure, game_id, sort_order)
         VALUES ($1, 13800, 'CAD', $2, 0)`,
        [category, Number(fixture.gameId)],
      );
      await client.query(
        `INSERT INTO conversion_rates (from_currency, to_currency, rate)
         VALUES ('USD', 'CAD', 1.38), ('EUR', 'CAD', 1.48)
         ON CONFLICT (from_currency, to_currency) DO NOTHING`,
      );
    });
    await page.goto(`/${fixture.gameId}/${fixture.nsoId}/calculator`);

    const header = page
      .getByRole('heading', { name: 'ESTIMATED COSTS' })
      .locator('../..');
    const displayRow = () =>
      page.getByRole('row').filter({ hasText: category });
    const currency = page.getByRole('group', {
      name: 'Select calculator currency',
    });

    await expect(
      header.getByRole('button', { name: /edit|add|delete/i }),
    ).toHaveCount(0);
    const amount = displayRow().locator('td').nth(1);
    await expect(amount).toHaveText('138');
    await currency.getByRole('button', { name: 'USD' }).click();
    await expect(amount).toHaveText('100');
    await page.reload();
    await expect(amount).toHaveText('138');
  } finally {
    await deleteTestGameWithNso(fixture);
  }
});

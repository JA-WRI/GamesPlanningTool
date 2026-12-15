// AI contribution: 50% or more AI-generated
import { expect, test } from '@playwright/test';
import {
  createTestGameWithNso,
  deleteTestGameWithNso,
  withClient,
  type TestGameWithNso,
} from './helpers/test-data';

test.describe('Planning dashboards', () => {
  let first: TestGameWithNso;
  let second: TestGameWithNso;

  test.beforeAll(async () => {
    first = await createTestGameWithNso();
    second = await createTestGameWithNso();
    await withClient(async (db) => {
      await db.query(
        `INSERT INTO game_step_deadlines (game_id, step_key, deadline)
         VALUES ($1, 'teamSize', CURRENT_DATE), ($2, 'contactInfo', CURRENT_DATE)`,
        [first.gameId, second.gameId],
      );
      await db.query(
        `INSERT INTO tasks (game_nso_id, step_key, status, note, updated_at)
         SELECT id, 'teamSize', 'ACTION_REQUIRED', 'Confirm roster', now()
         FROM game_nsos WHERE game_id = $1 AND nso_id = $2`,
        [first.gameId, first.nsoId],
      );
      await db.query(
        'INSERT INTO game_nsos (id, game_id, nso_id) VALUES (gen_random_uuid(), $1, $2)',
        [first.gameId, second.nsoId],
      );
    });
  });

  test.afterAll(async () => {
    if (first && second) {
      await withClient((db) =>
        db.query('DELETE FROM game_nsos WHERE game_id = $1 AND nso_id = $2', [
          first.gameId,
          second.nsoId,
        ]),
      );
    }
    if (first) await deleteTestGameWithNso(first);
    if (second) await deleteTestGameWithNso(second);
  });

  test('shares deadlines with later NSOs and shows their progress on both dashboards', async ({
    page,
  }) => {
    await page.goto(`/${first.gameId}/dashboard`);
    await page
      .getByRole('button', { name: 'Team Size', exact: true })
      .getByText('Team Size', { exact: true })
      .click();
    for (const status of ['Action Required', 'Not Started']) {
      await page
        .getByRole('button', { name: status, exact: true })
        .and(page.locator('[aria-pressed]'))
        .click();
      await expect(
        page.getByLabel(`1 of 2 ${status.toLowerCase()}`),
      ).toBeVisible();
    }

    await page.goto(`/${first.gameId}/${first.nsoId}/dashboard`);
    const actions = page.locator('section', {
      has: page.getByRole('heading', { name: 'Actions Required' }),
    });
    await expect(
      actions.getByText('Confirm roster', { exact: true }),
    ).toBeVisible();
    const reminders = page.locator('section', {
      has: page.getByRole('heading', { name: 'Deadlines Ahead' }),
    });
    await expect(
      reminders.getByRole('heading', { name: 'Team Size' }),
    ).toBeVisible();

    await page.goto(`/${first.gameId}/${second.nsoId}/dashboard`);
    await expect(
      page.getByRole('img', { name: /Not Started: 5/ }),
    ).toBeVisible();
    await expect(
      reminders.getByRole('heading', { name: 'Team Size' }),
    ).toBeVisible();

    await page.goto(`/${second.gameId}/${second.nsoId}/dashboard`);
    await expect(reminders.getByRole('listitem')).toHaveCount(1);
    await expect(
      reminders.getByRole('heading', { name: 'Contact Info' }),
    ).toBeVisible();
  });
});

test('saving a Team Size estimate starts the step on both dashboards', async ({
  page,
}) => {
  const fixture = await createTestGameWithNso();
  const { gameId, nsoId } = fixture;
  const nsoPath = `/${gameId}/${nsoId}`;
  try {
    await page.goto(`${nsoPath}/dashboard`);
    const progress = page.getByRole('img', {
      name: /Planning status breakdown/,
    });
    await expect(progress).toHaveAccessibleName(
      /In Progress: 0, Not Started: 5/,
    );

    await page.goto(`${nsoPath}/team-journey`);
    const header = page
      .getByRole('heading', { name: 'Team size estimate' })
      .locator('../..');
    const estimate = page.getByRole('row').filter({
      has: page.getByRole('cell', { name: 'Best Guess', exact: true }),
    });
    await header.getByRole('button', { name: 'Edit', exact: true }).click();
    await estimate.getByPlaceholder('MALE', { exact: true }).fill('9');
    await estimate.getByPlaceholder('FEMALE', { exact: true }).fill('7');
    await header.getByRole('button', { name: 'Save changes' }).click();
    await expect(header.getByRole('status')).toHaveText('Saved');

    await page.reload();
    await expect(estimate.getByRole('cell')).toHaveText([
      'Best Guess',
      '9',
      '7',
      '16',
    ]);
    await page.goto(`${nsoPath}/dashboard`);
    await expect(progress).toHaveAccessibleName(
      /In Progress: 1, Not Started: 4/,
    );

    await page.goto(`/${gameId}/dashboard`);
    await page
      .getByRole('button', { name: 'Team Size', exact: true })
      .getByText('Team Size', { exact: true })
      .click();
    await page
      .getByRole('button', { name: 'In Progress', exact: true })
      .and(page.locator('[aria-pressed]'))
      .click();
    await expect(page.getByLabel('1 of 1 in progress')).toBeVisible();
  } finally {
    await withClient(async (db) => {
      await db.query('DELETE FROM drafts WHERE scope_key LIKE $1', [
        `%:team-journey:${gameId}:${nsoId}:estimate`,
      ]);
      await db.query(
        'DELETE FROM team_size_estimates WHERE game_id = $1 AND nso_id = $2',
        [gameId, nsoId],
      );
    });
    await deleteTestGameWithNso(fixture);
  }
});

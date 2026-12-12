// 50% or more AI generated code
import { expect, test } from '@playwright/test';
import {
  createTestGameWithNso,
  deleteTestGameWithNso,
} from './helpers/test-data';

test('an Admin can open Configurations from the navbar and reach Game Details', async ({
  page,
}) => {
  const game = await createTestGameWithNso();
  try {
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));

    await page.goto(`/${game.gameId}/dashboard`);
    const nav = page.getByRole('navigation', { name: 'Main' });
    await expect(nav.getByRole('link', { name: 'Dashboard' })).toBeVisible();
    const configurations = nav.getByRole('link', { name: 'Configurations' });
    if (!(await configurations.isVisible())) {
      await nav
        .getByRole('button', { name: 'More navigation options' })
        .click();
    }
    await configurations.click();

    await expect(page).toHaveURL(/\/admin\/system-settings$/);
    await expect(
      page.getByRole('heading', { name: 'System Configurations' }),
    ).toBeVisible();
    await expect(page.getByRole('tab', { name: /^Active/ })).toBeVisible();
    await expect(page.getByRole('tab', { name: /^Archived/ })).toBeVisible();

    const cardLink = page.locator(
      `a[href="/admin/system-settings/${game.gameId}"]`,
      {
        hasText: 'View Configurations',
      },
    );
    await cardLink.click();
    await expect(page).toHaveURL(
      `/admin/system-settings/${game.gameId}/game-details`,
    );
    await expect(
      page.getByRole('heading', { name: 'Game Details' }),
    ).toBeVisible();
    const steps = page.getByRole('navigation', { name: 'Game setup steps' });
    await expect(steps.getByRole('link', { name: /Details/ })).toHaveAttribute(
      'aria-current',
      'step',
    );
    expect(errors).toEqual([]);
  } finally {
    await deleteTestGameWithNso(game);
  }
});

// Above 50% AI generated
import { expect, it, vi } from 'vitest';
import * as actions from '@/features/nso-calculator/action';
import * as gridActions from '@/features/nso-calculator/components/calculator-actions';

vi.mock('@/server/queries/stepStatus', () => ({ savePlanningStep: vi.fn() }));

it('does not expose an NSO action for saving shared cost items', () => {
  expect(actions).not.toHaveProperty('saveEstimatedCosts');
  expect(gridActions).not.toHaveProperty('saveEstimatedCostItems');
});

// Above 50% AI generated
import { expect, it, vi } from 'vitest';
import { saveTravelers } from '@/features/nso-calculator/action';
import { saveTravelerItems } from '@/features/nso-calculator/components/calculator-actions';
vi.mock('@/features/nso-calculator/action', () => ({
  saveTravelers: vi.fn(),
}));

it('maps saved traveler IDs, days, cents and calculated totals back to the grid', async () => {
  vi.mocked(saveTravelers).mockResolvedValue([
    {
      id: 9,
      travelerCategory: { name: 'Staff' },
      numberOfTeamMembers: 2,
      days: 3,
      travelCostInCents: 10000,
      accommodationCostInCents: 5000,
      mealsCostInCents: 2000,
      insuranceCostInCents: 1000,
    },
  ] as Awaited<ReturnType<typeof saveTravelers>>);
  const saved = await saveTravelerItems('nso', '7', 1, []);
  expect(saveTravelers).toHaveBeenCalledWith(7, 'nso', []);
  expect(saved[0]).toMatchObject({
    id: '9',
    days: 3,
    travelBudget: 100,
    totalCostPerTeamMember: 280,
  });
});

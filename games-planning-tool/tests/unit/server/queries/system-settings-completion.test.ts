// @vitest-environment node
// 50% or more AI generated code
import { beforeEach, describe, expect, it, vi } from 'vitest';

// The real package throws outside Next's server environment.
vi.mock('server-only', () => ({}));

// No database connection in unit tests.
vi.mock('@/lib/prisma', () => ({
  prisma: {
    game: { findUnique: vi.fn() },
    estimatedCostItem: { findMany: vi.fn().mockResolvedValue([]) },
    gameNso: { count: vi.fn().mockResolvedValue(0) },
    gameAccreditationType: { count: vi.fn().mockResolvedValue(0) },
  },
}));

import { prisma } from '@/lib/prisma';
import { SETTINGS_SECTIONS } from '@/lib/system-settings-sections';
import { getSectionCompletion } from '@/server/queries/system-settings-completion';

const findUnique = vi.mocked(prisma.game.findUnique);
const count = vi.mocked(prisma.gameAccreditationType.count);
const nsoCount = vi.mocked(prisma.gameNso.count);

beforeEach(() => {
  nsoCount.mockReset();
  nsoCount.mockResolvedValue(0);
});

// A Game that passes the example check.
const validGame = {
  name: 'Paris 2024',
  city: 'Paris',
  country: 'France',
  startDate: new Date('2024-07-26'),
  endDate: new Date('2024-08-11'),
  planningPeriodStart: new Date('2023-01-01'),
  planningPeriodEnd: new Date('2024-06-30'),
};

type MockGame = {
  [K in keyof typeof validGame]: (typeof validGame)[K] | null;
};

function mockGame(game: (Partial<MockGame> & { isActive?: boolean }) | null) {
  findUnique.mockResolvedValue(
    (game === null ? null : { ...validGame, ...game }) as never,
  );
}

describe('getSectionCompletion', () => {
  beforeEach(() => {
    findUnique.mockReset();
    mockGame({});
  });

  it('returns true / false for every section in the list', async () => {
    const result = await getSectionCompletion(1);
    expect(Object.keys(result).sort()).toEqual(
      SETTINGS_SECTIONS.map((s) => s.key).sort(),
    );
    for (const value of Object.values(result)) {
      expect(typeof value).toBe('boolean');
    }
  });

  it('marks sections whose check is not filled in yet as not complete', async () => {
    const result = await getSectionCompletion(2);
    expect(result['participating-nsos']).toBe(false);
    expect(result.properties).toBe(false);
    expect(result['planning-deadlines']).toBe(false);
  });

  it('queries only the requested Game', async () => {
    await getSectionCompletion(3);
    expect(findUnique).toHaveBeenCalledWith(
      expect.objectContaining({ where: { id: 3 } }),
    );
  });
});

describe('participating NSOs completion check', () => {
  beforeEach(() => {
    mockGame({});
    nsoCount.mockReset();
  });

  it.each([
    [0, false],
    [1, true],
    [3, true],
  ])(
    'returns %s participants as %s for the requested Game',
    async (count, expected) => {
      nsoCount.mockResolvedValueOnce(count);
      const result = await getSectionCompletion(42);
      expect(result['participating-nsos']).toBe(expected);
      expect(nsoCount).toHaveBeenCalledWith({ where: { gameId: 42 } });
    },
  );
});

describe('example completion check', () => {
  beforeEach(() => {
    findUnique.mockReset();
  });

  it('is complete for a Game with all its details and valid dates', async () => {
    mockGame({});
    expect((await getSectionCompletion(10))['example-setup']).toBe(true);
  });

  it('is not complete when the Game does not exist', async () => {
    mockGame(null);
    expect((await getSectionCompletion(11))['example-setup']).toBe(false);
  });

  it.each([
    ['name', { name: '  ' }],
    ['city', { city: '' }],
    ['country', { country: '' }],
  ])('is not complete when the %s is blank', async (_field, change) => {
    mockGame(change);
    expect((await getSectionCompletion(12))['example-setup']).toBe(false);
  });

  it('is not complete when the Games end before they start', async () => {
    mockGame({ endDate: new Date('2024-07-01') });
    expect((await getSectionCompletion(13))['example-setup']).toBe(false);
  });

  it('is not complete when the planning period ends before it starts', async () => {
    mockGame({ planningPeriodEnd: new Date('2022-12-31') });
    expect((await getSectionCompletion(14))['example-setup']).toBe(false);
  });

  it.each([
    'startDate',
    'endDate',
    'planningPeriodStart',
    'planningPeriodEnd',
  ] as const)('is not complete when %s is not set', async (field) => {
    mockGame({ [field]: null });
    expect((await getSectionCompletion(15))['example-setup']).toBe(false);
  });

  it('is not complete for a newly created Game with no dates', async () => {
    mockGame({
      startDate: null,
      endDate: null,
      planningPeriodStart: null,
      planningPeriodEnd: null,
    });
    expect((await getSectionCompletion(16))['example-setup']).toBe(false);
  });
});

describe('accreditation types completion check', () => {
  beforeEach(() => {
    findUnique.mockReset();
    mockGame({});
    count.mockReset();
    count.mockResolvedValue(0);
  });

  it.each([1, 4, 6])(
    'is complete when %i accreditation types are enabled',
    async (enabledCount) => {
      count.mockResolvedValueOnce(enabledCount);

      const result = await getSectionCompletion(20);

      expect(result['accreditation-types']).toBe(true);
    },
  );

  it('is incomplete when no accreditation types are enabled', async () => {
    const result = await getSectionCompletion(21);

    expect(result['accreditation-types']).toBe(false);
  });

  it('only counts accreditation types for the requested Game', async () => {
    count.mockResolvedValueOnce(1);
    const result = await getSectionCompletion(22);
    expect(result['accreditation-types']).toBe(true);
    expect(count).toHaveBeenCalledWith({
      where: { gameId: 22 },
    });
  });
});

describe('Game Details completion check', () => {
  it.each([
    ['complete', {}, true],
    ['archived and complete', { isActive: false }, true],
    ['missing game', null, false],
    ['blank name', { name: '  ' }, false],
    ['blank country', { country: '' }, false],
    ['blank city', { city: '  ' }, false],
    ['missing Games start', { startDate: null }, false],
    ['missing Games end', { endDate: null }, false],
    ['missing planning start', { planningPeriodStart: null }, false],
    ['missing planning end', { planningPeriodEnd: null }, false],
    ['before supported years', { startDate: new Date('1999-12-31') }, false],
    [
      'after supported years',
      { planningPeriodEnd: new Date('2101-01-01') },
      false,
    ],
    [
      'supported boundary years',
      { startDate: new Date('2000-01-01'), endDate: new Date('2100-12-31') },
      true,
    ],
    ['reversed Games dates', { endDate: new Date('2024-07-01') }, false],
    [
      'reversed planning period',
      { planningPeriodEnd: new Date('2022-12-31') },
      false,
    ],
  ] as const)('handles %s', async (_label, game, expected) => {
    findUnique.mockReset();
    mockGame(game);
    expect((await getSectionCompletion(21))['game-details']).toBe(expected);
  });
});

describe('estimated costs completion', () => {
  const valid = { name: 'Meals', costInCents: 1, unitOfMeasure: 'meal' };
  const costs = vi.mocked(prisma.estimatedCostItem.findMany);

  it('requires at least one item', async () => {
    costs.mockResolvedValueOnce([]);
    expect((await getSectionCompletion(8))['estimated-costs']).toBe(false);
  });

  it.each([
    { name: '' },
    { name: '  ' },
    { costInCents: 0 },
    { costInCents: -1 },
    { unitOfMeasure: '' },
    { unitOfMeasure: '  ' },
  ])(
    'rejects a single incomplete item among valid rows %j',
    async (invalid) => {
      costs.mockResolvedValueOnce([valid, { ...valid, ...invalid }] as never);
      expect((await getSectionCompletion(8))['estimated-costs']).toBe(false);
    },
  );

  it('accepts complete costs for the requested Game', async () => {
    costs.mockResolvedValueOnce([valid] as never);
    expect((await getSectionCompletion(8))['estimated-costs']).toBe(true);
    expect(costs).toHaveBeenLastCalledWith(
      expect.objectContaining({ where: { gameId: 8 } }),
    );
  });
});

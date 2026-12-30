// @vitest-environment node
import { beforeEach, expect, it, vi } from 'vitest';
import { saveEstimatedCosts } from '@/features/system-settings/actions/saveEstimatedCosts';
import type { EstimatedCostInput } from '@/lib/types';

const mocks = vi.hoisted(() => ({
  session: vi.fn(),
  revalidate: vi.fn(),
  transaction: vi.fn(),
  game: { findUnique: vi.fn() },
  estimatedCostItem: {
    findMany: vi.fn(),
    update: vi.fn(),
    create: vi.fn(),
    deleteMany: vi.fn(),
  },
}));

vi.mock('server-only', () => ({}));
vi.mock('@/server/auth/session', () => ({ getSession: mocks.session }));
vi.mock('next/cache', () => ({ revalidatePath: mocks.revalidate }));
vi.mock('@/lib/prisma', () => ({
  prisma: { $transaction: mocks.transaction },
}));

const costs = mocks.estimatedCostItem;
const row = { name: ' Meals ', amountCad: 1.15, unitOfMeasure: ' meal ' };

beforeEach(() => {
  vi.resetAllMocks();
  mocks.session.mockResolvedValue({ user: { role: 'admin' } });
  mocks.transaction.mockImplementation((callback) => callback(mocks));
  mocks.game.findUnique.mockResolvedValue({
    estimatedCostItems: [{ id: 10 }, { id: 11 }],
  });
  costs.findMany.mockResolvedValue([]);
});

it.each(['nso', 'coc'])(
  'rejects %s before touching the database',
  async (role) => {
    mocks.session.mockResolvedValue({ user: { role } });
    await expect(saveEstimatedCosts(8, [])).rejects.toThrow('permission');
    expect(mocks.transaction).not.toHaveBeenCalled();
  },
);

it.each([0, -1, 1.1, 2147483648, NaN])(
  'rejects invalid Game ID %s',
  async (id) => {
    expect(await saveEstimatedCosts(id, [row])).toMatchObject({ ok: false });
    expect(mocks.transaction).not.toHaveBeenCalled();
  },
);

it.each([
  { name: undefined },
  { name: '  ' },
  { unitOfMeasure: undefined },
  { unitOfMeasure: ' ' },
  { amountCad: 0 },
  { amountCad: -1 },
  { amountCad: Infinity },
  { amountCad: NaN },
  { amountCad: undefined },
  { amountCad: '1' },
  { amountCad: 1.001 },
  { amountCad: 21474836.48 },
  { id: 0 },
  { id: 1.5 },
  { notes: 42 },
])('rejects malformed cost fields %j', async (invalid) => {
  const items = [row, { ...row, ...invalid }] as EstimatedCostInput[];
  expect(await saveEstimatedCosts(8, items)).toMatchObject({ ok: false });
  expect(mocks.transaction).not.toHaveBeenCalled();
});

it('rejects invalid collections, missing rows and repeated IDs', async () => {
  for (const rows of [
    null,
    [null],
    [
      { ...row, id: 10 },
      { ...row, id: 10 },
    ],
  ]) {
    expect(
      await saveEstimatedCosts(8, rows as EstimatedCostInput[]),
    ).toMatchObject({ ok: false });
  }
  expect(mocks.transaction).not.toHaveBeenCalled();
});

it('rejects a missing Game', async () => {
  mocks.game.findUnique.mockResolvedValueOnce(null);
  expect(await saveEstimatedCosts(8, [row])).toEqual({
    ok: false,
    error: 'Game not found.',
  });
  expect(costs.create).not.toHaveBeenCalled();
});

it('rejects another Game item ID before any writes', async () => {
  expect(await saveEstimatedCosts(8, [row, { ...row, id: 99 }])).toMatchObject({
    ok: false,
  });
  expect(mocks.game.findUnique).toHaveBeenCalledWith(
    expect.objectContaining({ where: { id: 8 } }),
  );
  expect(costs.update).not.toHaveBeenCalled();
  expect(costs.create).not.toHaveBeenCalled();
  expect(costs.deleteMany).not.toHaveBeenCalled();
  expect(mocks.revalidate).not.toHaveBeenCalled();
});

it('limits writes to one Game, preserves hidden fields and returns saved IDs in order', async () => {
  const extra = {
    ...row,
    gameId: 90,
    isCoveredByCOC: true,
    travelerCategoryId: 42,
    sortOrder: 7,
  };
  const data = {
    name: 'Meals',
    costInCents: 115,
    unitOfMeasure: 'meal',
    notes: null,
  };
  costs.findMany.mockResolvedValue([
    { ...data, id: 12 },
    { ...data, id: 10 },
  ]);
  const result = await saveEstimatedCosts(8, [extra, { ...extra, id: 10 }]);
  expect(mocks.transaction).toHaveBeenCalledWith(expect.any(Function), {
    isolationLevel: 'Serializable',
  });
  expect(costs.deleteMany).toHaveBeenCalledWith({
    where: { gameId: 8, id: { in: [11] } },
  });
  expect(costs.create).toHaveBeenCalledWith({
    data: { ...data, gameId: 8, sortOrder: 0 },
  });
  expect(costs.update).toHaveBeenCalledWith({
    where: { id: 10, gameId: 8 },
    data: { ...data, sortOrder: 1 },
  });
  expect(costs.findMany).toHaveBeenCalledWith(
    expect.objectContaining({
      where: { gameId: 8 },
      orderBy: [{ sortOrder: 'asc' }, { id: 'asc' }],
    }),
  );
  expect(result).toMatchObject({
    ok: true,
    rows: [{ id: 12, amountCad: 1.15 }, { id: 10 }],
  });
  expect(mocks.revalidate).toHaveBeenCalledWith(
    '/admin/system-settings',
    'layout',
  );
});

it('allows clearing all costs for just this Game', async () => {
  expect(await saveEstimatedCosts(8, [])).toEqual({ ok: true, rows: [] });
  expect(costs.deleteMany).toHaveBeenCalledWith({
    where: { gameId: 8, id: { in: [10, 11] } },
  });
  expect(mocks.revalidate).toHaveBeenCalledOnce();
});

it('propagates write failures to the transaction and returns a safe message', async () => {
  costs.create.mockRejectedValue(new Error('private database error'));
  expect(await saveEstimatedCosts(8, [row])).toEqual({
    ok: false,
    error: 'Could not save estimated costs. Please try again.',
  });
  await expect(mocks.transaction.mock.results[0].value).rejects.toThrow(
    'private database error',
  );
  expect(mocks.revalidate).not.toHaveBeenCalled();
});

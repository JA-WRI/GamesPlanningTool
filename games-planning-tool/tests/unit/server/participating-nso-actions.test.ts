// AI contribution: over 50% AI-generated
import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => {
  const tx = {
    game: { findUnique: vi.fn() },
    gameNso: {
      findMany: vi.fn(),
      findUnique: vi.fn(),
      deleteMany: vi.fn(),
      createMany: vi.fn(),
    },
    nso: {
      findMany: vi.fn(),
      findFirst: vi.fn(),
      findUnique: vi.fn(),
      create: vi.fn(),
      updateMany: vi.fn(),
    },
    traveler: { findFirst: vi.fn() },
    gameMember: { findFirst: vi.fn() },
    contact: { findFirst: vi.fn() },
    pgtcDiscipline: { findFirst: vi.fn() },
    draft: { findMany: vi.fn() },
  };
  return {
    tx,
    transaction: vi.fn(),
    assertAdmin: vi.fn(),
    revalidatePath: vi.fn(),
  };
});

vi.mock('server-only', () => ({}));
vi.mock('@/lib/prisma', () => ({
  prisma: { ...mocks.tx, $transaction: mocks.transaction },
}));
vi.mock('@/server/auth/permissions', () => ({
  assertAdmin: mocks.assertAdmin,
}));
vi.mock('next/cache', () => ({ revalidatePath: mocks.revalidatePath }));

import {
  checkNsoRemoval,
  reactivateNso,
  saveNsoSeasonTags,
  saveParticipatingNsos,
} from '@/features/system-settings/actions/participatingNsos';
import { Prisma } from '@/generated/prisma/client';
import { saveNsoMemberships } from '@/server/queries/participating-nsos';

const oldId = '11111111-1111-4111-8111-111111111111';
const newId = '22222222-2222-4222-8222-222222222222';
const createdId = '33333333-3333-4333-8333-333333333333';
const emptyMembership = {
  _count: { tasks: 0, announcements: 0, estimatedCostItems: 0 },
  teamSizeEstimate: null,
  progressTracking: null,
};

beforeEach(() => {
  vi.resetAllMocks();
  mocks.assertAdmin.mockResolvedValue(undefined);
  mocks.transaction.mockImplementation(async (callback) => callback(mocks.tx));
  mocks.tx.game.findUnique.mockResolvedValue({ id: 8 });
  mocks.tx.gameNso.findMany.mockResolvedValue([{ nsoId: oldId }]);
  mocks.tx.gameNso.findUnique.mockResolvedValue(emptyMembership);
  mocks.tx.nso.findMany.mockImplementation(async ({ select }) =>
    select.name && !select.id ? [] : [{ id: newId }],
  );
  mocks.tx.nso.create.mockResolvedValue({ id: createdId });
  mocks.tx.nso.updateMany.mockResolvedValue({ count: 1 });
  for (const model of [
    'traveler',
    'gameMember',
    'contact',
    'pgtcDiscipline',
  ] as const) {
    mocks.tx[model].findFirst.mockResolvedValue(null);
  }
  mocks.tx.draft.findMany.mockResolvedValue([]);
});

describe('participating NSO actions', () => {
  describe('authorization and request validation', () => {
    it('rejects malformed or oversized new NSO and status lists', async () => {
      const base = { originalIds: [oldId], existingIds: [oldId], newNsos: [] };
      for (const changes of [
        {
          ...base,
          newNsos: Array.from({ length: 1001 }, () => ({
            name: 'X',
            sport: 'Y',
          })),
        },
        { ...base, newNsos: [{ name: 'X', sport: 3 }] },
        {
          ...base,
          statusChanges: Array.from({ length: 1001 }, () => ({
            id: oldId,
            previousIsActive: true,
            isActive: false,
          })),
        },
      ]) {
        expect(await saveParticipatingNsos(8, changes as never)).toMatchObject({
          ok: false,
          code: 'invalid_input',
        });
      }
      expect(mocks.transaction).not.toHaveBeenCalled();
    });

    it('authorizes before validation and database access for every action', async () => {
      mocks.assertAdmin.mockRejectedValue(new Error('Unauthorized'));
      await expect(
        saveParticipatingNsos(-1, {
          originalIds: [],
          existingIds: [],
          newNsos: [],
        }),
      ).rejects.toThrow('Unauthorized');
      await expect(checkNsoRemoval(-1, 'invalid')).rejects.toThrow(
        'Unauthorized',
      );
      await expect(saveNsoSeasonTags('invalid', [], [])).rejects.toThrow(
        'Unauthorized',
      );
      await expect(reactivateNso(-1, 'invalid')).rejects.toThrow(
        'Unauthorized',
      );
      expect(mocks.transaction).not.toHaveBeenCalled();
      expect(mocks.tx.gameNso.findUnique).not.toHaveBeenCalled();
    });

    it('validates season values and permits an empty classification', async () => {
      expect(await saveNsoSeasonTags('invalid', [], [])).toMatchObject({
        ok: false,
        code: 'invalid_input',
      });
      expect(await saveNsoSeasonTags(oldId, [], ['Fall'])).toMatchObject({
        ok: false,
        code: 'invalid_input',
      });
      expect(
        await saveNsoSeasonTags(oldId, [], ['Summer', 'Summer']),
      ).toMatchObject({ ok: false, code: 'invalid_input' });

      mocks.tx.nso.findUnique.mockResolvedValueOnce({
        id: oldId,
        name: 'Ski Canada',
        sport: 'Skiing',
        isActive: true,
        seasons: [],
      });
      expect(await saveNsoSeasonTags(oldId, [], [])).toMatchObject({
        ok: true,
        nso: { seasons: [] },
      });
      expect(mocks.transaction).toHaveBeenCalledOnce();
    });

    it('rejects duplicate IDs and invalid new names without a transaction', async () => {
      expect(
        await saveParticipatingNsos(8, {
          originalIds: [oldId],
          existingIds: [newId, newId],
          newNsos: [],
        }),
      ).toMatchObject({ ok: false });
      expect(
        await saveParticipatingNsos(8, {
          originalIds: [oldId],
          existingIds: [],
          newNsos: [{ name: ' ', sport: 'Skiing', seasons: [] }],
        }),
      ).toMatchObject({ ok: false });
      expect(mocks.transaction).not.toHaveBeenCalled();
    });

    it('rejects duplicate new names with different sports, ignoring case and whitespace', async () => {
      const result = await saveParticipatingNsos(8, {
        originalIds: [oldId],
        existingIds: [oldId],
        newNsos: [
          { name: 'Ski Canada', sport: 'Skiing', seasons: [] },
          { name: ' ski canada ', sport: 'Snowboarding', seasons: [] },
        ],
      });
      expect(result).toMatchObject({
        ok: false,
        error: 'Duplicate new NSO name.',
      });
      expect(mocks.transaction).not.toHaveBeenCalled();
    });
    it('rejects malformed payloads and out-of-range Game IDs before opening a transaction', async () => {
      // @ts-expect-error The server must validate untyped requests.
      expect(await saveParticipatingNsos(8, null)).toMatchObject({
        ok: false,
        code: 'invalid_input',
      });
      expect(await checkNsoRemoval(2147483648, oldId)).toMatchObject({
        ok: false,
        code: 'invalid_input',
      });
      expect(mocks.transaction).not.toHaveBeenCalled();
    });
  });

  describe('reactivating catalog NSOs', () => {
    it('validates the Game and NSO IDs before database access', async () => {
      expect(await reactivateNso(8, 'invalid')).toMatchObject({
        ok: false,
        code: 'invalid_input',
      });
      expect(await reactivateNso(0, oldId)).toMatchObject({
        ok: false,
        code: 'invalid_input',
      });
      expect(mocks.transaction).not.toHaveBeenCalled();
    });

    it('reactivates an unlinked NSO without altering memberships or seasons', async () => {
      const nso = {
        id: oldId,
        name: 'Ski Canada',
        sport: 'Skiing',
        isActive: true,
        seasons: ['Winter'],
      };
      mocks.tx.nso.findUnique.mockResolvedValueOnce(nso);

      expect(await reactivateNso(8, oldId)).toEqual({ ok: true, nso });
      expect(mocks.tx.nso.updateMany).toHaveBeenCalledWith({
        where: {
          id: oldId,
          isActive: false,
          gameNsos: { none: { gameId: 8 } },
        },
        data: { isActive: true },
      });
      expect(mocks.transaction).toHaveBeenCalledWith(expect.any(Function), {
        isolationLevel: 'Serializable',
      });
      expect(mocks.tx.gameNso.createMany).not.toHaveBeenCalled();
      expect(mocks.tx.gameNso.deleteMany).not.toHaveBeenCalled();
      expect(mocks.revalidatePath).toHaveBeenCalledWith('/', 'layout');
    });

    it('reports missing, active or newly linked NSOs without revalidation', async () => {
      mocks.tx.nso.updateMany.mockResolvedValue({ count: 0 });
      mocks.tx.nso.findUnique
        .mockResolvedValueOnce(null)
        .mockResolvedValueOnce({ id: oldId });
      expect(await reactivateNso(8, oldId)).toMatchObject({
        ok: false,
        code: 'not_found',
      });
      expect(await reactivateNso(8, oldId)).toMatchObject({
        ok: false,
        code: 'conflict',
      });
      expect(mocks.revalidatePath).not.toHaveBeenCalled();
    });

    it('reports serialization conflicts and propagates other database failures', async () => {
      mocks.transaction.mockRejectedValueOnce(
        new Prisma.PrismaClientKnownRequestError('conflict', {
          code: 'P2034',
          clientVersion: 'test',
        }),
      );
      expect(await reactivateNso(8, oldId)).toMatchObject({
        ok: false,
        code: 'conflict',
      });
      mocks.transaction.mockRejectedValueOnce(
        new Error('database unavailable'),
      );
      await expect(reactivateNso(8, oldId)).rejects.toThrow(
        'database unavailable',
      );
      expect(mocks.revalidatePath).not.toHaveBeenCalled();
    });

    it('reports successful reactivation even if cache revalidation fails', async () => {
      vi.spyOn(console, 'error').mockImplementation(() => {});
      const nso = {
        id: oldId,
        name: 'Ski Canada',
        sport: 'Skiing',
        isActive: true,
        seasons: [],
      };
      mocks.tx.nso.findUnique.mockResolvedValueOnce(nso);
      mocks.revalidatePath.mockImplementationOnce(() => {
        throw new Error('cache unavailable');
      });
      expect(await reactivateNso(8, oldId)).toEqual({
        ok: true,
        nso,
        revalidationFailed: true,
      });
      expect(mocks.transaction).toHaveBeenCalledOnce();
    });
  });

  describe('membership and status changes', () => {
    it('accepts a legacy membership request with no status changes', async () => {
      mocks.tx.gameNso.findMany
        .mockResolvedValueOnce([{ nsoId: oldId }])
        .mockResolvedValueOnce([]);
      mocks.tx.nso.findMany.mockResolvedValue([]);
      await saveNsoMemberships(8, {
        originalIds: [oldId],
        existingIds: [oldId],
        newNsos: [],
      });
      expect(mocks.tx.nso.updateMany).not.toHaveBeenCalled();
      expect(mocks.transaction).toHaveBeenCalledOnce();
      expect(mocks.tx.nso.findMany).not.toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({ OR: expect.any(Array) }),
        }),
      );
    });

    it('adds an existing active NSO and creates a new NSO only during save', async () => {
      mocks.tx.gameNso.findMany
        .mockResolvedValueOnce([{ nsoId: oldId }])
        .mockResolvedValueOnce([
          {
            nso: {
              id: newId,
              name: 'Curling',
              sport: 'Curling',
              isActive: true,
              seasons: ['Winter'],
            },
          },
        ]);
      const result = await saveParticipatingNsos(8, {
        originalIds: [oldId],
        existingIds: [oldId, newId],
        newNsos: [
          { name: ' New Canada ', sport: ' Skiing ', seasons: ['Winter'] },
        ],
      });
      expect(result.ok).toBe(true);
      expect(mocks.tx.nso.create).toHaveBeenCalledWith({
        data: { name: 'New Canada', sport: 'Skiing', seasons: ['Winter'] },
        select: { id: true },
      });
      expect(mocks.tx.gameNso.createMany).toHaveBeenCalledWith({
        data: [
          { gameId: 8, nsoId: newId },
          { gameId: 8, nsoId: createdId },
        ],
      });
      expect(mocks.transaction).toHaveBeenCalledWith(expect.any(Function), {
        isolationLevel: 'Serializable',
      });
      expect(mocks.revalidatePath).toHaveBeenCalledOnce();
      expect(mocks.revalidatePath).toHaveBeenCalledWith('/', 'layout');
    });

    it('rejects inactive or missing additions', async () => {
      mocks.tx.nso.findMany.mockResolvedValueOnce([]);
      const result = await saveParticipatingNsos(8, {
        originalIds: [oldId],
        existingIds: [oldId, newId],
        newNsos: [],
      });
      expect(result).toMatchObject({
        ok: false,
        error: expect.stringMatching(/inactive/),
        conflict: 'status',
      });
      expect(mocks.tx.gameNso.createMany).not.toHaveBeenCalled();
    });

    it.each([
      [true, false],
      [false, true],
    ])(
      'saves a global status change from %s to %s',
      async (previousIsActive, isActive) => {
        mocks.tx.nso.findMany.mockResolvedValueOnce([]);
        const result = await saveParticipatingNsos(8, {
          originalIds: [oldId],
          existingIds: [oldId],
          newNsos: [],
          statusChanges: [{ id: oldId, previousIsActive, isActive }],
        });
        expect(result.ok).toBe(true);
        expect(mocks.tx.nso.updateMany).toHaveBeenCalledWith({
          where: { id: oldId, isActive: previousIsActive },
          data: { isActive },
        });
        expect(mocks.revalidatePath).toHaveBeenCalledWith('/', 'layout');
      },
    );

    it('rejects a stale global status without saving', async () => {
      mocks.tx.nso.findMany.mockResolvedValueOnce([]);
      mocks.tx.nso.updateMany.mockResolvedValueOnce({ count: 0 });
      const result = await saveParticipatingNsos(8, {
        originalIds: [oldId],
        existingIds: [oldId],
        newNsos: [],
        statusChanges: [{ id: oldId, previousIsActive: true, isActive: false }],
      });
      expect(result).toMatchObject({
        ok: false,
        error: expect.stringMatching(/status changed elsewhere/),
      });
      expect(mocks.revalidatePath).not.toHaveBeenCalled();
    });

    it('rejects status changes for removed, newly added, duplicate or unchanged NSOs', async () => {
      const change = { id: oldId, previousIsActive: true, isActive: false };
      for (const [existingIds, statusChanges] of [
        [[], [change]],
        [[oldId, newId], [{ ...change, id: newId }]],
        [[oldId], [change, change]],
        [[oldId], [{ ...change, isActive: true }]],
      ] as const) {
        const result = await saveParticipatingNsos(8, {
          originalIds: [oldId],
          existingIds: [...existingIds],
          newNsos: [],
          statusChanges: [...statusChanges],
        });
        expect(result.ok).toBe(false);
      }
      expect(mocks.transaction).not.toHaveBeenCalled();
    });

    it('rejects stale memberships instead of overwriting concurrent changes', async () => {
      const result = await saveParticipatingNsos(8, {
        originalIds: [],
        existingIds: [],
        newNsos: [],
      });
      expect(result).toMatchObject({
        ok: false,
        error: expect.stringMatching(/changed elsewhere/),
      });
      expect(mocks.tx.gameNso.deleteMany).not.toHaveBeenCalled();
    });

    it.each([true, false])(
      'rejects matching catalog names with active status %s',
      async (isActive) => {
        mocks.tx.nso.findMany.mockResolvedValueOnce([]);
        mocks.tx.nso.findMany.mockResolvedValueOnce([
          { name: ' Curling Canada ', isActive },
        ]);
        const result = await saveParticipatingNsos(8, {
          originalIds: [oldId],
          existingIds: [oldId],
          newNsos: [{ name: 'Curling Canada', sport: 'Swimming', seasons: [] }],
        });
        expect(result).toMatchObject({
          ok: false,
          code: 'duplicate_nso',
          error: expect.stringMatching(/already exists/),
        });
        if (!isActive) {
          expect(result).toMatchObject({
            error: expect.stringMatching(/reactivated/),
          });
        }
        expect(mocks.tx.nso.create).not.toHaveBeenCalled();
        expect(mocks.tx.nso.findMany).toHaveBeenCalledWith({
          where: {
            OR: [
              {
                name: { contains: 'Curling Canada', mode: 'insensitive' },
              },
            ],
          },
          select: { name: true, isActive: true },
        });
      },
    );

    it('allows a new name when a narrowed candidate is only a partial match', async () => {
      mocks.tx.nso.findMany.mockResolvedValueOnce([]);
      mocks.tx.nso.findMany.mockResolvedValueOnce([
        { name: 'Curling Canada Foundation', isActive: true },
      ]);
      const result = await saveParticipatingNsos(8, {
        originalIds: [oldId],
        existingIds: [oldId],
        newNsos: [{ name: 'Curling Canada', sport: 'Curling', seasons: [] }],
      });
      expect(result.ok).toBe(true);
      expect(mocks.tx.nso.create).toHaveBeenCalledOnce();
    });

    it('commits membership changes before refreshing the full catalog and never retries a refresh failure', async () => {
      vi.spyOn(console, 'error').mockImplementation(() => {});
      let transactionCommitted = false;
      mocks.transaction.mockImplementationOnce(async (callback) => {
        const result = await callback(mocks.tx);
        transactionCommitted = true;
        return result;
      });
      mocks.tx.gameNso.findMany
        .mockResolvedValueOnce([{ nsoId: oldId }])
        .mockResolvedValueOnce([
          {
            nso: {
              id: oldId,
              name: 'Ski Canada',
              sport: 'Skiing',
              isActive: true,
              seasons: [],
            },
          },
        ]);
      mocks.tx.nso.findMany.mockImplementation(async (query) => {
        if (query.where?.id) return [];
        if (query.where?.OR) return [];
        if (transactionCommitted) throw new Error('catalog unavailable');
        return [];
      });

      const result = await saveParticipatingNsos(8, {
        originalIds: [oldId],
        existingIds: [oldId],
        newNsos: [],
      });

      expect(result).toMatchObject({
        ok: true,
        catalogRefreshFailed: true,
      });
      expect(mocks.transaction).toHaveBeenCalledOnce();
      expect(mocks.revalidatePath).toHaveBeenCalledOnce();
      expect(mocks.tx.nso.findMany).toHaveBeenCalledTimes(2);
    });

    it('removes only the requested membership when no data exists', async () => {
      mocks.tx.nso.findMany.mockResolvedValueOnce([]);
      mocks.tx.gameNso.findMany
        .mockResolvedValueOnce([{ nsoId: oldId }])
        .mockResolvedValueOnce([]);
      const result = await saveParticipatingNsos(8, {
        originalIds: [oldId],
        existingIds: [],
        newNsos: [],
      });
      expect(result.ok).toBe(true);
      expect(mocks.tx.gameNso.deleteMany).toHaveBeenCalledWith({
        where: { gameId: 8, nsoId: { in: [oldId] } },
      });
      expect(mocks.tx.traveler.findFirst).toHaveBeenCalledWith({
        where: { gameId: 8, nsoId: oldId },
        select: { id: true },
      });
      expect(mocks.tx.gameMember.findFirst).toHaveBeenCalledWith({
        where: { gameId: 8, member: { nsoId: oldId } },
        select: { id: true },
      });
      expect(mocks.tx.contact.findFirst).toHaveBeenCalledWith({
        where: { gameId: 8, nsoId: oldId },
        select: { id: true },
      });
    });
  });

  describe('global NSO season tags', () => {
    it('updates classification only when the previous tags still match', async () => {
      const updatedNso = {
        id: oldId,
        name: 'Ski Canada',
        sport: 'Skiing',
        isActive: true,
        seasons: ['Summer', 'Winter'],
      };
      mocks.tx.nso.findUnique.mockResolvedValueOnce(updatedNso);

      const result = await saveNsoSeasonTags(oldId, [], ['Summer', 'Winter']);

      expect(result).toEqual({ ok: true, nso: updatedNso });
      expect(mocks.tx.nso.updateMany).toHaveBeenCalledWith({
        where: { id: oldId, seasons: { equals: [] } },
        data: { seasons: ['Summer', 'Winter'] },
      });
      expect(mocks.tx.gameNso.createMany).not.toHaveBeenCalled();
      expect(mocks.tx.gameNso.deleteMany).not.toHaveBeenCalled();
      expect(mocks.revalidatePath).toHaveBeenCalledWith('/', 'layout');
    });

    it('reports missing NSOs and conflicting classifications', async () => {
      mocks.tx.nso.updateMany.mockResolvedValueOnce({ count: 0 });
      mocks.tx.nso.findUnique.mockResolvedValueOnce({ id: oldId });
      expect(await saveNsoSeasonTags(oldId, [], ['Winter'])).toMatchObject({
        ok: false,
        code: 'conflict',
      });

      mocks.tx.nso.updateMany.mockResolvedValueOnce({ count: 0 });
      mocks.tx.nso.findUnique.mockResolvedValueOnce(null);
      expect(await saveNsoSeasonTags(oldId, [], ['Winter'])).toMatchObject({
        ok: false,
        code: 'not_found',
      });
      expect(mocks.revalidatePath).not.toHaveBeenCalled();
    });
  });

  describe('removal protection', () => {
    it('reports a vanished membership and propagates unexpected database errors', async () => {
      mocks.tx.gameNso.findUnique.mockResolvedValueOnce(null);
      expect(await checkNsoRemoval(8, oldId)).toMatchObject({
        ok: false,
        code: 'not_found',
      });
      mocks.tx.gameNso.findUnique.mockRejectedValueOnce(
        new Error('database unavailable'),
      );
      await expect(checkNsoRemoval(8, oldId)).rejects.toThrow(
        'database unavailable',
      );
    });

    it('rejects saving when the selected Game no longer exists', async () => {
      mocks.tx.game.findUnique.mockResolvedValueOnce(null);
      expect(
        await saveParticipatingNsos(8, {
          originalIds: [oldId],
          existingIds: [oldId],
          newNsos: [],
        }),
      ).toMatchObject({
        ok: false,
        code: 'not_found',
        error: 'Game not found.',
      });
      expect(mocks.tx.gameNso.deleteMany).not.toHaveBeenCalled();
    });

    it.each([
      [
        'traveler',
        () => mocks.tx.traveler.findFirst.mockResolvedValueOnce({ id: 1 }),
      ],
      [
        'member',
        () => mocks.tx.gameMember.findFirst.mockResolvedValueOnce({ id: 'm' }),
      ],
      [
        'contact',
        () => mocks.tx.contact.findFirst.mockResolvedValueOnce({ id: 'c' }),
      ],
      [
        'pgtc',
        () =>
          mocks.tx.pgtcDiscipline.findFirst.mockResolvedValueOnce({ id: 'p' }),
      ],
      [
        'draft',
        () =>
          mocks.tx.draft.findMany.mockResolvedValueOnce([
            { scopeKey: `admin:dev-admin:all:contacts:nso:8:${oldId}` },
          ]),
      ],
      [
        'task',
        () =>
          mocks.tx.gameNso.findUnique.mockResolvedValueOnce({
            ...emptyMembership,
            _count: { ...emptyMembership._count, tasks: 1 },
          }),
      ],
      [
        'announcement',
        () =>
          mocks.tx.gameNso.findUnique.mockResolvedValueOnce({
            ...emptyMembership,
            _count: { ...emptyMembership._count, announcements: 1 },
          }),
      ],
      [
        'estimated cost',
        () =>
          mocks.tx.gameNso.findUnique.mockResolvedValueOnce({
            ...emptyMembership,
            _count: { ...emptyMembership._count, estimatedCostItems: 1 },
          }),
      ],
      [
        'team size',
        () =>
          mocks.tx.gameNso.findUnique.mockResolvedValueOnce({
            ...emptyMembership,
            teamSizeEstimate: { nsoId: oldId },
          }),
      ],
      [
        'progress',
        () =>
          mocks.tx.gameNso.findUnique.mockResolvedValueOnce({
            ...emptyMembership,
            progressTracking: { id: 'p' },
          }),
      ],
    ])('blocks removal for existing %s data', async (_label, arrange) => {
      arrange();
      const result = await saveParticipatingNsos(8, {
        originalIds: [oldId],
        existingIds: [],
        newNsos: [],
      });
      expect(result).toMatchObject({ ok: false, blockedNsoId: oldId });
      expect(mocks.tx.gameNso.deleteMany).not.toHaveBeenCalled();
    });

    it('checks a removal and scopes all independent data to the selected Game', async () => {
      expect(await checkNsoRemoval(8, oldId)).toEqual({
        ok: true,
        blocked: false,
      });
      expect(mocks.tx.gameNso.findUnique).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { gameId_nsoId: { gameId: 8, nsoId: oldId } },
        }),
      );
      expect(mocks.tx.pgtcDiscipline.findFirst).toHaveBeenCalledWith({
        where: { gameId: 8, nsoId: oldId },
        select: { id: true },
      });
      expect(mocks.tx.draft.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { scopeKey: { contains: `:${oldId}`, mode: 'insensitive' } },
        }),
      );
    });

    it('only treats recognized, well-scoped Game-NSO draft keys as dependencies', async () => {
      const user = '44444444-4444-4444-8444-444444444444';
      const otherNso = '55555555-5555-4555-8555-555555555555';
      mocks.tx.draft.findMany.mockResolvedValueOnce([
        { scopeKey: `admin:dev-admin:all:unrelated:8:${oldId}` },
        { scopeKey: `nso:${user}:${otherNso}:contacts:nso:8:${oldId}` },
        { scopeKey: `admin:invalid:all:contacts:nso:8:${oldId}` },
        { scopeKey: `admin:${user}:all:team-journey:8:${oldId}:unexpected` },
        { scopeKey: `admin:${user}:all:calculator:abc:travelers:8:${oldId}` },
        { scopeKey: `admin:${user}:all:calculator:2:travelers:8:${oldId}` },
        { scopeKey: `admin:${user}:all:contacts:nso:9:${oldId}` },
      ]);
      expect(await checkNsoRemoval(8, oldId)).toEqual({
        ok: true,
        blocked: false,
      });
      mocks.tx.draft.findMany.mockResolvedValueOnce([
        {
          scopeKey: `nso:${user}:${oldId}:team-journey:8:${oldId}:estimate-notes`,
        },
      ]);
      expect(await checkNsoRemoval(8, oldId)).toEqual({
        ok: true,
        blocked: true,
      });
      mocks.tx.draft.findMany.mockResolvedValueOnce([
        {
          scopeKey: `admin:${user}:all:team-journey:008:${oldId.toUpperCase()}:estimate`,
        },
      ]);
      expect(await checkNsoRemoval(8, oldId)).toEqual({
        ok: true,
        blocked: true,
      });
      mocks.tx.draft.findMany.mockResolvedValueOnce([
        { scopeKey: `coc:${user}:all:calculator:1:estimated-costs:8:${oldId}` },
      ]);
      expect(await checkNsoRemoval(8, oldId)).toEqual({
        ok: true,
        blocked: true,
      });
    });
  });

  describe('concurrent saves and rollback', () => {
    it('retries one serialization conflict and rechecks the membership snapshot', async () => {
      mocks.transaction.mockRejectedValueOnce(
        new Prisma.PrismaClientKnownRequestError('conflict', {
          code: 'P2034',
          clientVersion: 'test',
        }),
      );
      const result = await saveParticipatingNsos(8, {
        originalIds: [],
        existingIds: [],
        newNsos: [],
      });
      expect(mocks.transaction).toHaveBeenCalledTimes(2);
      expect(result).toMatchObject({ ok: false, code: 'membership_conflict' });
      expect(mocks.tx.gameNso.deleteMany).not.toHaveBeenCalled();
      expect(mocks.revalidatePath).not.toHaveBeenCalled();
    });

    it('retries a transient serialization conflict successfully', async () => {
      mocks.transaction.mockRejectedValueOnce(
        new Prisma.PrismaClientKnownRequestError('conflict', {
          code: 'P2034',
          clientVersion: 'test',
        }),
      );
      mocks.tx.gameNso.findMany
        .mockResolvedValueOnce([{ nsoId: oldId }])
        .mockResolvedValueOnce([
          {
            nso: {
              id: oldId,
              name: 'Ski',
              sport: 'Ski',
              isActive: true,
              seasons: [],
            },
          },
        ]);
      mocks.tx.nso.findMany.mockResolvedValueOnce([]).mockResolvedValueOnce([]);
      const result = await saveParticipatingNsos(8, {
        originalIds: [oldId],
        existingIds: [oldId],
        newNsos: [],
      });
      expect(result.ok).toBe(true);
      expect(mocks.transaction).toHaveBeenCalledTimes(2);
      expect(mocks.revalidatePath).toHaveBeenCalledOnce();
    });

    it('reports serializable transaction conflicts without discarding changes', async () => {
      const conflict = () =>
        new Prisma.PrismaClientKnownRequestError('conflict', {
          code: 'P2034',
          clientVersion: 'test',
        });
      mocks.transaction
        .mockRejectedValueOnce(conflict())
        .mockRejectedValueOnce(conflict());
      const result = await saveParticipatingNsos(8, {
        originalIds: [oldId],
        existingIds: [oldId, newId],
        newNsos: [],
      });
      expect(result).toMatchObject({
        ok: false,
        code: 'transaction_conflict',
        error: expect.stringMatching(/draft was kept.*try saving again/i),
      });
      expect(mocks.transaction).toHaveBeenCalledTimes(2);
      expect(mocks.revalidatePath).not.toHaveBeenCalled();
    });

    it('reports membership uniqueness races, but propagates unrelated database errors', async () => {
      const makeError = (target: string[]) =>
        new Prisma.PrismaClientKnownRequestError('unique constraint', {
          code: 'P2002',
          clientVersion: 'test',
          meta: { target },
        });

      const changes = {
        originalIds: [oldId],
        existingIds: [oldId, newId],
        newNsos: [],
      };
      mocks.transaction.mockRejectedValueOnce(makeError(['game_id', 'nso_id']));
      expect(await saveParticipatingNsos(8, changes)).toMatchObject({
        ok: false,
        conflict: 'membership',
      });
      mocks.transaction.mockRejectedValueOnce(makeError(['id']));
      await expect(saveParticipatingNsos(8, changes)).rejects.toMatchObject({
        code: 'P2002',
      });
      expect(mocks.revalidatePath).not.toHaveBeenCalled();
    });

    it.each(['game_nsos_game_id_nso_id_key', ['gameId', 'nsoId']])(
      'recognizes membership uniqueness target %s',
      async (target) => {
        mocks.transaction.mockRejectedValueOnce(
          new Prisma.PrismaClientKnownRequestError('unique constraint', {
            code: 'P2002',
            clientVersion: 'test',
            meta: { target },
          }),
        );
        expect(
          await saveParticipatingNsos(8, {
            originalIds: [oldId],
            existingIds: [oldId, newId],
            newNsos: [],
          }),
        ).toMatchObject({ ok: false, conflict: 'membership' });
      },
    );

    it('propagates a failure after writes so the transaction rolls back without revalidation', async () => {
      mocks.tx.nso.findMany.mockResolvedValueOnce([]);
      mocks.tx.nso.create.mockRejectedValueOnce(
        new Error('database write failed'),
      );
      await expect(
        saveParticipatingNsos(8, {
          originalIds: [oldId],
          existingIds: [],
          newNsos: [{ name: 'New Canada', sport: 'Skiing', seasons: [] }],
        }),
      ).rejects.toThrow('database write failed');
      expect(mocks.tx.gameNso.deleteMany).toHaveBeenCalled();
      expect(mocks.revalidatePath).not.toHaveBeenCalled();
    });
  });
});

// @vitest-environment node
// AI usage -> 100%
import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  assertAdmin: vi.fn(),
  revalidatePath: vi.fn(),
  transaction: vi.fn(),
  game: {
    findUnique: vi.fn(),
  },
  accreditationType: {
    findFirst: vi.fn(),
    create: vi.fn(),
    count: vi.fn(),
  },
  gameAccreditationType: {
    create: vi.fn(),
    createMany: vi.fn(),
    deleteMany: vi.fn(),
  },
}));

vi.mock('server-only', () => ({}));

vi.mock('@/server/auth/permissions', () => ({
  assertAdmin: mocks.assertAdmin,
}));

vi.mock('next/cache', () => ({
  revalidatePath: mocks.revalidatePath,
}));

vi.mock('@/lib/prisma', () => ({
  prisma: {
    $transaction: mocks.transaction,
  },
}));

import { createAccreditationType } from '@/features/system-settings/actions/createAccreditationType';
import { saveAccreditationTypes } from '@/features/system-settings/actions/saveAccreditationTypes';
beforeEach(() => {
  vi.resetAllMocks();

  mocks.assertAdmin.mockResolvedValue(undefined);

  mocks.transaction.mockImplementation(async (callback) =>
    callback({
      game: mocks.game,
      accreditationType: mocks.accreditationType,
      gameAccreditationType: mocks.gameAccreditationType,
    }),
  );

  mocks.game.findUnique.mockResolvedValue({ id: 8 });
});

describe('createAccreditationType', () => {
  it('rejects non-Admin users', async () => {
    mocks.assertAdmin.mockRejectedValueOnce(
      new Error('You do not have permission to do this.'),
    );

    await expect(createAccreditationType(8, 'Coach')).rejects.toThrow(
      'You do not have permission',
    );

    expect(mocks.transaction).not.toHaveBeenCalled();
  });

  it('rejects an empty accreditation name', async () => {
    await expect(createAccreditationType(8, '   ')).resolves.toEqual({
      ok: false,
      error: 'Accreditation type name is required.',
    });
  });

  it('rejects duplicate accreditation types', async () => {
    mocks.accreditationType.findFirst.mockResolvedValueOnce({
      id: 1,
      name: 'Coach',
    });
    await expect(createAccreditationType(8, 'coach')).resolves.toEqual({
      ok: false,
      error: 'This accreditation type already exists.',
    });
  });

  it('rejects an add for a nonexistent Game before creating a type', async () => {
    mocks.game.findUnique.mockResolvedValueOnce(null);

    await expect(createAccreditationType(8, 'Coach')).resolves.toEqual({
      ok: false,
      error: 'Game not found.',
    });

    expect(mocks.accreditationType.create).not.toHaveBeenCalled();
    expect(mocks.gameAccreditationType.create).not.toHaveBeenCalled();
    expect(mocks.revalidatePath).not.toHaveBeenCalled();
  });

  it('creates a new type and enables it for the selected Game', async () => {
    mocks.accreditationType.findFirst.mockResolvedValueOnce(null);

    mocks.accreditationType.create.mockResolvedValueOnce({
      id: 7,
      name: 'Performance Analyst',
    });

    const result = await createAccreditationType(8, ' Performance Analyst ');

    expect(mocks.accreditationType.create).toHaveBeenCalledWith({
      data: { name: 'Performance Analyst' },
    });

    expect(mocks.gameAccreditationType.create).toHaveBeenCalledWith({
      data: {
        gameId: 8,
        accreditationTypeId: 7,
      },
    });

    expect(result).toEqual({
      ok: true,
      type: {
        id: 7,
        name: 'Performance Analyst',
        isEnabled: true,
      },
    });

    expect(mocks.revalidatePath).toHaveBeenCalled();
  });
});

describe('saveAccreditationTypes', () => {
  it('rejects non-Admin users', async () => {
    mocks.assertAdmin.mockRejectedValueOnce(
      new Error('You do not have permission to do this.'),
    );

    await expect(saveAccreditationTypes(8, [1, 2])).rejects.toThrow(
      'You do not have permission',
    );

    expect(mocks.transaction).not.toHaveBeenCalled();
  });

  it('rejects a nonexistent Game', async () => {
    mocks.game.findUnique.mockResolvedValueOnce(null);

    await expect(saveAccreditationTypes(8, [1])).resolves.toEqual({
      ok: false,
      error: 'Game not found.',
    });

    expect(mocks.gameAccreditationType.deleteMany).not.toHaveBeenCalled();
  });

  it('rejects invalid accreditation type IDs', async () => {
    mocks.accreditationType.count.mockResolvedValueOnce(0);

    await expect(saveAccreditationTypes(8, [999])).resolves.toEqual({
      ok: false,
      error: 'Invalid accreditation type.',
    });

    expect(mocks.gameAccreditationType.deleteMany).not.toHaveBeenCalled();
  });

  it('updates accreditation types only for the selected Game', async () => {
    mocks.accreditationType.count.mockResolvedValueOnce(2);

    await saveAccreditationTypes(8, [1, 2]);

    expect(mocks.gameAccreditationType.deleteMany).toHaveBeenCalledWith({
      where: {
        gameId: 8,
        accreditationTypeId: {
          notIn: [1, 2],
        },
      },
    });

    expect(mocks.gameAccreditationType.createMany).toHaveBeenCalledWith({
      data: [
        { gameId: 8, accreditationTypeId: 1 },
        { gameId: 8, accreditationTypeId: 2 },
      ],
      skipDuplicates: true,
    });

    expect(mocks.revalidatePath).toHaveBeenCalled();
  });
  it('rejects a selection containing both a valid and an invalid type ID', async () => {
    mocks.accreditationType.count.mockResolvedValueOnce(1);

    await expect(saveAccreditationTypes(8, [1, 999])).resolves.toEqual({
      ok: false,
      error: 'Invalid accreditation type.',
    });

    expect(mocks.gameAccreditationType.deleteMany).not.toHaveBeenCalled();
    expect(mocks.gameAccreditationType.createMany).not.toHaveBeenCalled();
    expect(mocks.revalidatePath).not.toHaveBeenCalled();
  });
  it('allows every accreditation type to be disabled', async () => {
    mocks.accreditationType.count.mockResolvedValueOnce(0);

    await saveAccreditationTypes(8, []);

    expect(mocks.gameAccreditationType.deleteMany).toHaveBeenCalledWith({
      where: {
        gameId: 8,
        accreditationTypeId: {
          notIn: [],
        },
      },
    });

    expect(mocks.gameAccreditationType.createMany).not.toHaveBeenCalled();
  });
});

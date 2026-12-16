//50% or more AI generated
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('server-only', () => ({}));

const db = vi.hoisted(() => {
  const tx = {
    property: { update: vi.fn(), create: vi.fn(), deleteMany: vi.fn() },
    propertyPrice: { deleteMany: vi.fn(), upsert: vi.fn() },
    gameProperty: { upsert: vi.fn(), deleteMany: vi.fn() },
  };
  const prisma = {
    propertyCluster: {
      create: vi.fn(),
      findMany: vi.fn(),
      findFirst: vi.fn(),
      delete: vi.fn(),
    },
    property: { findMany: vi.fn(), deleteMany: vi.fn() },
    propertyPrice: { deleteMany: vi.fn() },
    gameProperty: { deleteMany: vi.fn() },
    $transaction: vi.fn(),
  };
  return { tx, prisma };
});

vi.mock('@/lib/prisma', () => ({ prisma: db.prisma }));

import {
  deleteClusterById,
  findPropertiesWithAccreditations,
  getClusterForSave,
  getClusterPropertyIds,
  insertCluster,
  listClustersForGame,
  listPropertiesForCluster,
  saveClusterProperties,
} from '@/server/queries/clusters';

const { prisma, tx } = db;

beforeEach(() => {
  vi.clearAllMocks();
  prisma.$transaction.mockImplementation(async (arg: unknown) =>
    typeof arg === 'function' ? arg(tx) : arg,
  );
});

describe('insertCluster', () => {
  it('connects the game and links the selected occupancy types', async () => {
    prisma.propertyCluster.create.mockResolvedValue({ id: 'c1' });

    await insertCluster({
      gameId: 7,
      name: 'Milano',
      occupancyTypeIds: ['a', 'b'],
    });

    expect(prisma.propertyCluster.create).toHaveBeenCalledWith({
      data: {
        game: { connect: { id: 7 } },
        name: 'Milano',
        occupancyTypes: {
          create: [{ occupancyTypeId: 'a' }, { occupancyTypeId: 'b' }],
        },
      },
    });
  });
});

describe('listClustersForGame', () => {
  const dbCluster = {
    id: 'c1',
    name: 'Milano',
    occupancyTypes: [
      {
        occupancyType: {
          id: 't1',
          code: 'single',
          label: 'Single',
          capacity: 1,
          sortOrder: 1,
        },
      },
    ],
    properties: [
      {
        id: 'p2',
        name: 'Second',
        prices: [{ occupancyTypeId: 't1', price: '200.50' }],
        gameProperties: [{ displayOrder: 1 }],
      },
      {
        id: 'p1',
        name: 'First',
        prices: [{ occupancyTypeId: 't1', price: '375' }],
        gameProperties: [{ displayOrder: 0 }],
      },
    ],
  };

  it('queries the clusters of the game, ordered by name', async () => {
    prisma.propertyCluster.findMany.mockResolvedValue([]);
    await listClustersForGame(7);

    const args = prisma.propertyCluster.findMany.mock.calls[0][0];
    expect(args.where).toEqual({ gameId: 7 });
    expect(args.orderBy).toEqual({ name: 'asc' });
  });

  it('only loads game properties for this game', async () => {
    prisma.propertyCluster.findMany.mockResolvedValue([]);
    await listClustersForGame(7);

    const args = prisma.propertyCluster.findMany.mock.calls[0][0];
    expect(args.include.properties.include.gameProperties).toEqual({
      where: { gameId: 7 },
    });
  });

  it('returns plain objects with occupancy types flattened', async () => {
    prisma.propertyCluster.findMany.mockResolvedValue([dbCluster]);
    const [cluster] = await listClustersForGame(7);

    expect(cluster.id).toBe('c1');
    expect(cluster.name).toBe('Milano');
    expect(cluster.occupancyTypes).toEqual([
      { id: 't1', code: 'single', label: 'Single', capacity: 1 },
    ]);
  });

  it('sorts hotels by display order and converts prices to numbers', async () => {
    prisma.propertyCluster.findMany.mockResolvedValue([dbCluster]);
    const [cluster] = await listClustersForGame(7);

    expect(cluster.properties.map((p) => p.id)).toEqual(['p1', 'p2']);
    expect(cluster.properties[0].prices).toEqual({ t1: 375 });
    expect(cluster.properties[1].prices).toEqual({ t1: 200.5 });
    expect(typeof cluster.properties[1].prices.t1).toBe('number');
  });

  it('treats a hotel with no game property as display order 0', async () => {
    prisma.propertyCluster.findMany.mockResolvedValue([
      {
        ...dbCluster,
        properties: [
          {
            id: 'late',
            name: 'Late',
            prices: [],
            gameProperties: [{ displayOrder: 3 }],
          },
          { id: 'none', name: 'None', prices: [], gameProperties: [] },
        ],
      },
    ]);
    const [cluster] = await listClustersForGame(7);
    expect(cluster.properties.map((p) => p.id)).toEqual(['none', 'late']);
  });

  it('does not mutate the array returned by Prisma', async () => {
    const original = [...dbCluster.properties];
    prisma.propertyCluster.findMany.mockResolvedValue([dbCluster]);
    await listClustersForGame(7);
    expect(dbCluster.properties).toEqual(original);
  });

  it('returns an empty list when the game has no clusters', async () => {
    prisma.propertyCluster.findMany.mockResolvedValue([]);
    expect(await listClustersForGame(7)).toEqual([]);
  });
});

describe('getClusterForSave', () => {
  it('looks the cluster up by id and game, selecting types and hotel ids', async () => {
    prisma.propertyCluster.findFirst.mockResolvedValue(null);
    await getClusterForSave('c1', 7);

    expect(prisma.propertyCluster.findFirst).toHaveBeenCalledWith({
      where: { id: 'c1', gameId: 7 },
      select: {
        occupancyTypes: { select: { occupancyTypeId: true } },
        properties: { select: { id: true } },
      },
    });
  });
});

describe('findPropertiesWithAccreditations', () => {
  it('returns only the names of hotels that have accreditation periods', async () => {
    prisma.property.findMany.mockResolvedValue([
      { name: 'Hotel A' },
      { name: 'Hotel B' },
    ]);

    expect(await findPropertiesWithAccreditations(['p1', 'p2'])).toEqual([
      'Hotel A',
      'Hotel B',
    ]);
    expect(prisma.property.findMany).toHaveBeenCalledWith({
      where: {
        id: { in: ['p1', 'p2'] },
        gameProperties: { some: { accreditationPeriods: { some: {} } } },
      },
      select: { name: true },
    });
  });

  it('returns an empty list when none are blocked', async () => {
    prisma.property.findMany.mockResolvedValue([]);
    expect(await findPropertiesWithAccreditations(['p1'])).toEqual([]);
  });
});

describe('listPropertiesForCluster', () => {
  it('sorts by display order for this game and converts prices', async () => {
    prisma.property.findMany.mockResolvedValue([
      {
        id: 'b',
        name: 'B',
        prices: [{ occupancyTypeId: 't1', price: '90.25' }],
        gameProperties: [{ displayOrder: 2 }],
      },
      {
        id: 'a',
        name: 'A',
        prices: [],
        gameProperties: [{ displayOrder: 1 }],
      },
    ]);

    const result = await listPropertiesForCluster('c1', 7);

    expect(prisma.property.findMany).toHaveBeenCalledWith({
      where: { clusterId: 'c1' },
      include: { prices: true, gameProperties: { where: { gameId: 7 } } },
    });
    expect(result).toEqual([
      { id: 'a', name: 'A', prices: {} },
      { id: 'b', name: 'B', prices: { t1: 90.25 } },
    ]);
  });
});

describe('saveClusterProperties', () => {
  const base = {
    gameId: 7,
    clusterId: 'c1',
    rows: [] as {
      id: string;
      name: string;
      prices: Record<string, number | null>;
    }[],
    existingIds: new Set<string>(),
    removedIds: [] as string[],
    occupancyTypeIds: ['t1', 't2'],
  };

  beforeEach(() => {
    prisma.property.findMany.mockResolvedValue([]);
    tx.property.create.mockResolvedValue({ id: 'new-db-id' });
  });

  it('runs everything inside one transaction', async () => {
    await saveClusterProperties(base);
    expect(prisma.$transaction).toHaveBeenCalledTimes(1);
  });

  it('removes prices, game properties and hotels (in that order) for removed hotels', async () => {
    await saveClusterProperties({ ...base, removedIds: ['p9'] });

    expect(tx.propertyPrice.deleteMany).toHaveBeenCalledWith({
      where: { propertyId: { in: ['p9'] } },
    });
    expect(tx.gameProperty.deleteMany).toHaveBeenCalledWith({
      where: { propertyId: { in: ['p9'] } },
    });
    expect(tx.property.deleteMany).toHaveBeenCalledWith({
      where: { id: { in: ['p9'] } },
    });

    const order = [
      tx.propertyPrice.deleteMany.mock.invocationCallOrder[0],
      tx.gameProperty.deleteMany.mock.invocationCallOrder[0],
      tx.property.deleteMany.mock.invocationCallOrder[0],
    ];
    expect(order).toEqual([...order].sort((a, b) => a - b));
  });

  it('does not delete anything when no hotel was removed', async () => {
    await saveClusterProperties(base);
    expect(tx.property.deleteMany).not.toHaveBeenCalled();
    expect(tx.gameProperty.deleteMany).not.toHaveBeenCalled();
  });

  it('updates the name of an existing hotel and does not create it again', async () => {
    await saveClusterProperties({
      ...base,
      existingIds: new Set(['p1']),
      rows: [{ id: 'p1', name: 'Renamed', prices: { t1: 1, t2: 2 } }],
    });

    expect(tx.property.update).toHaveBeenCalledWith({
      where: { id: 'p1' },
      data: { name: 'Renamed' },
    });
    expect(tx.property.create).not.toHaveBeenCalled();
  });

  it('creates a new hotel in the cluster and uses its database id afterwards', async () => {
    await saveClusterProperties({
      ...base,
      rows: [{ id: 'client-uuid', name: 'New', prices: { t1: 100, t2: null } }],
    });

    expect(tx.property.create).toHaveBeenCalledWith({
      data: { clusterId: 'c1', name: 'New' },
      select: { id: true },
    });
    expect(tx.gameProperty.upsert).toHaveBeenCalledWith({
      where: { gameId_propertyId: { gameId: 7, propertyId: 'new-db-id' } },
      create: { gameId: 7, propertyId: 'new-db-id', displayOrder: 0 },
      update: { displayOrder: 0 },
    });
    expect(tx.propertyPrice.upsert).toHaveBeenCalledWith(
      expect.objectContaining({
        create: expect.objectContaining({ propertyId: 'new-db-id' }),
      }),
    );
  });

  it('stores the row position as the display order', async () => {
    await saveClusterProperties({
      ...base,
      existingIds: new Set(['a', 'b']),
      rows: [
        { id: 'b', name: 'B', prices: {} },
        { id: 'a', name: 'A', prices: {} },
      ],
    });

    const orders = tx.gameProperty.upsert.mock.calls.map(([arg]) => [
      arg.create.propertyId,
      arg.create.displayOrder,
    ]);
    expect(orders).toEqual([
      ['b', 0],
      ['a', 1],
    ]);
  });

  it('upserts typed prices, including 0', async () => {
    await saveClusterProperties({
      ...base,
      existingIds: new Set(['p1']),
      rows: [{ id: 'p1', name: 'A', prices: { t1: 0, t2: 120.5 } }],
    });

    expect(tx.propertyPrice.upsert).toHaveBeenCalledWith({
      where: {
        propertyId_occupancyTypeId: { propertyId: 'p1', occupancyTypeId: 't1' },
      },
      create: { propertyId: 'p1', occupancyTypeId: 't1', price: 0 },
      update: { price: 0 },
    });
    expect(tx.propertyPrice.upsert).toHaveBeenCalledWith({
      where: {
        propertyId_occupancyTypeId: { propertyId: 'p1', occupancyTypeId: 't2' },
      },
      create: { propertyId: 'p1', occupancyTypeId: 't2', price: 120.5 },
      update: { price: 120.5 },
    });
    expect(tx.propertyPrice.deleteMany).not.toHaveBeenCalled();
  });

  it('deletes the price row when a price is null or missing', async () => {
    await saveClusterProperties({
      ...base,
      existingIds: new Set(['p1']),
      rows: [{ id: 'p1', name: 'A', prices: { t1: null } }],
    });

    expect(tx.propertyPrice.deleteMany).toHaveBeenCalledWith({
      where: { propertyId: 'p1', occupancyTypeId: 't1' },
    });
    expect(tx.propertyPrice.deleteMany).toHaveBeenCalledWith({
      where: { propertyId: 'p1', occupancyTypeId: 't2' },
    });
    expect(tx.propertyPrice.upsert).not.toHaveBeenCalled();
  });

  it('only writes prices for the cluster occupancy types', async () => {
    await saveClusterProperties({
      ...base,
      existingIds: new Set(['p1']),
      rows: [{ id: 'p1', name: 'A', prices: { t1: 1, t2: 2, stray: 99 } }],
    });

    const written = tx.propertyPrice.upsert.mock.calls.map(
      ([arg]) => arg.create.occupancyTypeId,
    );
    expect(written).toEqual(['t1', 't2']);
  });

  it('returns the freshly loaded hotels of the cluster', async () => {
    prisma.property.findMany.mockResolvedValue([
      {
        id: 'p1',
        name: 'A',
        prices: [],
        gameProperties: [{ displayOrder: 0 }],
      },
    ]);

    const result = await saveClusterProperties(base);

    expect(result).toEqual([{ id: 'p1', name: 'A', prices: {} }]);
    expect(prisma.property.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: { clusterId: 'c1' } }),
    );
  });

  it('rejects and does not reload when the transaction fails', async () => {
    prisma.$transaction.mockRejectedValue(new Error('db down'));

    await expect(saveClusterProperties(base)).rejects.toThrow('db down');
    expect(prisma.property.findMany).not.toHaveBeenCalled();
  });
});

describe('getClusterPropertyIds', () => {
  it('returns the ids of the hotels in the cluster', async () => {
    prisma.propertyCluster.findFirst.mockResolvedValue({
      properties: [{ id: 'p1' }, { id: 'p2' }],
    });

    expect(await getClusterPropertyIds('c1', 7)).toEqual(['p1', 'p2']);
    expect(prisma.propertyCluster.findFirst).toHaveBeenCalledWith({
      where: { id: 'c1', gameId: 7 },
      select: { properties: { select: { id: true } } },
    });
  });

  it('returns an empty list for a cluster without hotels', async () => {
    prisma.propertyCluster.findFirst.mockResolvedValue({ properties: [] });
    expect(await getClusterPropertyIds('c1', 7)).toEqual([]);
  });

  it('returns null when the cluster does not exist for this game', async () => {
    prisma.propertyCluster.findFirst.mockResolvedValue(null);
    expect(await getClusterPropertyIds('c1', 7)).toBeNull();
  });
});

describe('deleteClusterById', () => {
  it('deletes prices, game properties, hotels and the cluster in one transaction, in order', async () => {
    prisma.propertyPrice.deleteMany.mockReturnValue('prices');
    prisma.gameProperty.deleteMany.mockReturnValue('gameProperties');
    prisma.property.deleteMany.mockReturnValue('properties');
    prisma.propertyCluster.delete.mockReturnValue('cluster');

    await deleteClusterById('c1', ['p1', 'p2']);

    expect(prisma.propertyPrice.deleteMany).toHaveBeenCalledWith({
      where: { propertyId: { in: ['p1', 'p2'] } },
    });
    expect(prisma.gameProperty.deleteMany).toHaveBeenCalledWith({
      where: { propertyId: { in: ['p1', 'p2'] } },
    });
    expect(prisma.property.deleteMany).toHaveBeenCalledWith({
      where: { clusterId: 'c1' },
    });
    expect(prisma.propertyCluster.delete).toHaveBeenCalledWith({
      where: { id: 'c1' },
    });

    expect(prisma.$transaction).toHaveBeenCalledTimes(1);
    expect(prisma.$transaction).toHaveBeenCalledWith([
      'prices',
      'gameProperties',
      'properties',
      'cluster',
    ]);
  });

  it('works for a cluster with no hotels', async () => {
    await expect(deleteClusterById('c1', [])).resolves.toBeUndefined();
    expect(prisma.propertyCluster.delete).toHaveBeenCalledWith({
      where: { id: 'c1' },
    });
  });

  it('rejects when the transaction fails', async () => {
    prisma.$transaction.mockRejectedValue({ code: 'P2003' });
    await expect(deleteClusterById('c1', ['p1'])).rejects.toEqual({
      code: 'P2003',
    });
  });
});

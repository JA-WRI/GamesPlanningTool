//50% or more AI generated
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('server-only', () => ({}));

const db = vi.hoisted(() => ({
  prisma: {
    occupancyType: {
      findMany: vi.fn(),
      findFirst: vi.fn(),
      aggregate: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
    },
  },
}));

vi.mock('@/lib/prisma', () => ({ prisma: db.prisma }));

import {
  insertOccupancyType,
  isLabelTaken,
  listOccupancyTypes,
  updateOccupancyTypeLabel,
} from '@/server/queries/occupancy-types';

const { prisma } = db;

const select = { id: true, code: true, label: true, capacity: true };

beforeEach(() => vi.clearAllMocks());

describe('listOccupancyTypes', () => {
  it('returns the catalog ordered by sort order, with only the public fields', async () => {
    const rows = [{ id: 't1', code: 'single', label: 'Single', capacity: 1 }];
    prisma.occupancyType.findMany.mockResolvedValue(rows);

    expect(await listOccupancyTypes()).toEqual(rows);
    expect(prisma.occupancyType.findMany).toHaveBeenCalledWith({
      orderBy: { sortOrder: 'asc' },
      select,
    });
  });
});

describe('insertOccupancyType', () => {
  const input = { code: 'quintuple', label: 'Quintuple', capacity: 5 };

  it('puts the new type after the current last one', async () => {
    prisma.occupancyType.aggregate.mockResolvedValue({
      _max: { sortOrder: 4 },
    });
    prisma.occupancyType.create.mockResolvedValue({ id: 't9', ...input });

    await insertOccupancyType(input);

    expect(prisma.occupancyType.aggregate).toHaveBeenCalledWith({
      _max: { sortOrder: true },
    });
    expect(prisma.occupancyType.create).toHaveBeenCalledWith({
      data: { ...input, sortOrder: 5 },
      select,
    });
  });

  it('starts at 1 when the catalog is empty', async () => {
    prisma.occupancyType.aggregate.mockResolvedValue({
      _max: { sortOrder: null },
    });
    prisma.occupancyType.create.mockResolvedValue({ id: 't1', ...input });

    await insertOccupancyType(input);

    expect(prisma.occupancyType.create).toHaveBeenCalledWith({
      data: { ...input, sortOrder: 1 },
      select,
    });
  });

  it('returns the created type', async () => {
    prisma.occupancyType.aggregate.mockResolvedValue({
      _max: { sortOrder: 0 },
    });
    prisma.occupancyType.create.mockResolvedValue({ id: 't9', ...input });

    expect(await insertOccupancyType(input)).toEqual({ id: 't9', ...input });
  });

  it('lets database errors (like a duplicate code) reach the caller', async () => {
    prisma.occupancyType.aggregate.mockResolvedValue({
      _max: { sortOrder: 1 },
    });
    prisma.occupancyType.create.mockRejectedValue({ code: 'P2002' });

    await expect(insertOccupancyType(input)).rejects.toEqual({ code: 'P2002' });
  });
});

describe('isLabelTaken', () => {
  it('compares labels case-insensitively', async () => {
    prisma.occupancyType.findFirst.mockResolvedValue(null);
    await isLabelTaken('Single');

    expect(prisma.occupancyType.findFirst).toHaveBeenCalledWith({
      where: { label: { equals: 'Single', mode: 'insensitive' } },
      select: { id: true },
    });
  });

  it('is true when a type with that label exists', async () => {
    prisma.occupancyType.findFirst.mockResolvedValue({ id: 't1' });
    expect(await isLabelTaken('Single')).toBe(true);
  });

  it('is false when no type has that label', async () => {
    prisma.occupancyType.findFirst.mockResolvedValue(null);
    expect(await isLabelTaken('Nothing')).toBe(false);
  });

  it('excludes the given id so a type can keep its own name', async () => {
    prisma.occupancyType.findFirst.mockResolvedValue(null);
    await isLabelTaken('Single', 't1');

    expect(prisma.occupancyType.findFirst).toHaveBeenCalledWith({
      where: {
        label: { equals: 'Single', mode: 'insensitive' },
        id: { not: 't1' },
      },
      select: { id: true },
    });
  });
});

describe('updateOccupancyTypeLabel', () => {
  it('changes only the label and returns the public fields', async () => {
    const updated = { id: 't1', code: 'single', label: 'Solo', capacity: 1 };
    prisma.occupancyType.update.mockResolvedValue(updated);

    expect(await updateOccupancyTypeLabel('t1', 'Solo')).toEqual(updated);
    expect(prisma.occupancyType.update).toHaveBeenCalledWith({
      where: { id: 't1' },
      data: { label: 'Solo' },
      select,
    });
  });

  it('lets database errors reach the caller', async () => {
    prisma.occupancyType.update.mockRejectedValue(new Error('not found'));
    await expect(updateOccupancyTypeLabel('x', 'Solo')).rejects.toThrow(
      'not found',
    );
  });
});

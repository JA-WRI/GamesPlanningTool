//50% or more AI generated
import 'server-only';
import { prisma } from '@/lib/prisma';

const occupancyTypeSelect = {
  id: true,
  code: true,
  label: true,
  capacity: true,
} as const;

export async function listOccupancyTypes() {
  return prisma.occupancyType.findMany({
    orderBy: { sortOrder: 'asc' },
    select: occupancyTypeSelect,
  });
}

export async function insertOccupancyType(input: {
  code: string;
  label: string;
  capacity: number;
}) {
  const last = await prisma.occupancyType.aggregate({
    _max: { sortOrder: true },
  });
  return prisma.occupancyType.create({
    data: { ...input, sortOrder: (last._max.sortOrder ?? 0) + 1 },
    select: occupancyTypeSelect,
  });
}

export async function isLabelTaken(label: string, excludeId?: string) {
  const found = await prisma.occupancyType.findFirst({
    where: {
      label: { equals: label, mode: 'insensitive' },
      ...(excludeId ? { id: { not: excludeId } } : {}),
    },
    select: { id: true },
  });
  return found !== null;
}

export async function updateOccupancyTypeLabel(id: string, label: string) {
  return prisma.occupancyType.update({
    where: { id },
    data: { label },
    select: occupancyTypeSelect,
  });
}

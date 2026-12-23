//50% or more AI generated
import 'server-only';
import { prisma } from '@/lib/prisma';

export async function insertCluster(input: {
  gameId: number;
  name: string;
  occupancyTypeIds: string[];
}) {
  return prisma.propertyCluster.create({
    data: {
      game: { connect: { id: input.gameId } },
      name: input.name,
      occupancyTypes: {
        create: input.occupancyTypeIds.map((occupancyTypeId) => ({
          occupancyTypeId,
        })),
      },
    },
  });
}

export async function listClustersForGame(gameId: number) {
  const clusters = await prisma.propertyCluster.findMany({
    where: { gameId },
    orderBy: { name: 'asc' },
    include: {
      occupancyTypes: {
        include: { occupancyType: true },
        orderBy: { occupancyType: { sortOrder: 'asc' } },
      },
      properties: {
        include: { prices: true, gameProperties: { where: { gameId } } },
      },
    },
  });

  return clusters.map((c) => ({
    id: c.id,
    name: c.name,
    occupancyTypes: c.occupancyTypes.map((o) => ({
      id: o.occupancyType.id,
      code: o.occupancyType.code,
      label: o.occupancyType.label,
      capacity: o.occupancyType.capacity,
    })),
    properties: [...c.properties]
      .sort(
        (a, b) =>
          (a.gameProperties[0]?.displayOrder ?? 0) -
          (b.gameProperties[0]?.displayOrder ?? 0),
      )
      .map((p) => ({
        id: p.id,
        name: p.name,
        prices: Object.fromEntries(
          p.prices.map((pr) => [pr.occupancyTypeId, Number(pr.price)]),
        ),
      })),
  }));
}

export type PropertySaveRow = {
  id: string;
  name: string;
  prices: Record<string, number | null>;
};

export async function getClusterForSave(clusterId: string, gameId: number) {
  return prisma.propertyCluster.findFirst({
    where: { id: clusterId, gameId },
    select: {
      occupancyTypes: { select: { occupancyTypeId: true } },
      properties: { select: { id: true } },
    },
  });
}

export async function findPropertiesWithAccreditations(propertyIds: string[]) {
  const found = await prisma.property.findMany({
    where: {
      id: { in: propertyIds },
      gameProperties: { some: { accreditationPeriods: { some: {} } } },
    },
    select: { name: true },
  });
  return found.map((p) => p.name);
}

export async function listPropertiesForCluster(
  clusterId: string,
  gameId: number,
) {
  const properties = await prisma.property.findMany({
    where: { clusterId },
    include: { prices: true, gameProperties: { where: { gameId } } },
  });
  return properties
    .sort(
      (a, b) =>
        (a.gameProperties[0]?.displayOrder ?? 0) -
        (b.gameProperties[0]?.displayOrder ?? 0),
    )
    .map((p) => ({
      id: p.id,
      name: p.name,
      prices: Object.fromEntries(
        p.prices.map((pr) => [pr.occupancyTypeId, Number(pr.price)]),
      ) as Record<string, number>,
    }));
}

export async function saveClusterProperties(input: {
  gameId: number;
  clusterId: string;
  rows: PropertySaveRow[];
  existingIds: Set<string>;
  removedIds: string[];
  occupancyTypeIds: string[];
}) {
  const { gameId, clusterId, rows, existingIds, removedIds, occupancyTypeIds } =
    input;

  await prisma.$transaction(async (tx) => {
    if (removedIds.length > 0) {
      await tx.propertyPrice.deleteMany({
        where: { propertyId: { in: removedIds } },
      });
      await tx.gameProperty.deleteMany({
        where: { propertyId: { in: removedIds } },
      });
      await tx.property.deleteMany({ where: { id: { in: removedIds } } });
    }

    // Free up all current names first, so hotels can take each other's names
    // without tripping @@unique([clusterId, name]) midway through the save.
    for (const row of rows) {
      if (existingIds.has(row.id)) {
        await tx.property.update({
          where: { id: row.id },
          data: { name: `__tmp__${row.id}` },
        });
      }
    }

    for (const [index, row] of rows.entries()) {
      let propertyId: string;
      if (existingIds.has(row.id)) {
        propertyId = row.id;
        await tx.property.update({
          where: { id: propertyId },
          data: { name: row.name },
        });
      } else {
        const created = await tx.property.create({
          data: { clusterId, name: row.name },
          select: { id: true },
        });
        propertyId = created.id;
      }

      await tx.gameProperty.upsert({
        where: { gameId_propertyId: { gameId, propertyId } },
        create: { gameId, propertyId, displayOrder: index },
        update: { displayOrder: index },
      });

      for (const occupancyTypeId of occupancyTypeIds) {
        const price = row.prices[occupancyTypeId] ?? null;
        if (price === null) {
          await tx.propertyPrice.deleteMany({
            where: { propertyId, occupancyTypeId },
          });
        } else {
          await tx.propertyPrice.upsert({
            where: {
              propertyId_occupancyTypeId: { propertyId, occupancyTypeId },
            },
            create: { propertyId, occupancyTypeId, price },
            update: { price },
          });
        }
      }
    }
  });

  return listPropertiesForCluster(clusterId, gameId);
}

export async function getClusterPropertyIds(clusterId: string, gameId: number) {
  const cluster = await prisma.propertyCluster.findFirst({
    where: { id: clusterId, gameId },
    select: { properties: { select: { id: true } } },
  });
  return cluster ? cluster.properties.map((p) => p.id) : null;
}

export async function deleteClusterById(
  clusterId: string,
  propertyIds: string[],
) {
  await prisma.$transaction([
    prisma.propertyPrice.deleteMany({
      where: { propertyId: { in: propertyIds } },
    }),
    prisma.gameProperty.deleteMany({
      where: { propertyId: { in: propertyIds } },
    }),
    prisma.property.deleteMany({ where: { clusterId } }),
    prisma.propertyCluster.delete({ where: { id: clusterId } }),
  ]);
}

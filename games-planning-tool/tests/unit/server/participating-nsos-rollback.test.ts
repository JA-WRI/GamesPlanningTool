// AI contribution: 100% AI-generated
import 'dotenv/config';
import { randomUUID } from 'node:crypto';
import { describe, expect, it, vi } from 'vitest';
import { requireLocalDatabaseUrl } from '../../e2e/helpers/local-database';

const flags = vi.hoisted(() => ({ failCreate: false }));
vi.mock('server-only', () => ({}));
vi.mock('@/lib/prisma', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/prisma')>();
  const prisma = new Proxy(actual.prisma, {
    get(target, property, receiver) {
      if (property === '$transaction') {
        return (callback: (tx: object) => Promise<unknown>, options: object) =>
          target.$transaction(async (tx) => {
            const failingTx = new Proxy(tx, {
              get(transaction, key, txReceiver) {
                if (key !== 'nso')
                  return Reflect.get(transaction, key, txReceiver);
                return new Proxy(transaction.nso, {
                  get(nso, operation, nsoReceiver) {
                    if (operation === 'create' && flags.failCreate) {
                      return async () => {
                        throw new Error('injected write failure');
                      };
                    }
                    return Reflect.get(nso, operation, nsoReceiver);
                  },
                });
              },
            });
            return callback(failingTx);
          }, options);
      }
      return Reflect.get(target, property, receiver);
    },
  });
  return { prisma };
});

describe.skipIf(process.env.RUN_NSO_DATABASE_TESTS !== '1')(
  'NSO membership transaction rollback',
  () => {
    it('protects default-status tasks and ignores unrelated draft keys', async () => {
      requireLocalDatabaseUrl();
      const { prisma } =
        await vi.importActual<typeof import('@/lib/prisma')>('@/lib/prisma');
      const { hasNsoPlanningData, saveNsoMemberships } =
        await import('@/server/queries/participating-nsos');
      const id = randomUUID();
      const userId = randomUUID();
      let gameId: number | undefined;
      const keys: string[] = [];
      try {
        const game = await prisma.game.create({
          data: { name: `NSO protection ${id}`, city: 'Test', country: 'Test' },
        });
        gameId = game.id;
        await prisma.nso.create({
          data: { id, name: `NSO protection ${id}`, sport: 'Test' },
        });
        const membership = await prisma.gameNso.create({
          data: { gameId, nsoId: id },
        });
        keys.push(`admin:${userId}:all:unrelated:${gameId}:${id}`);
        keys.push(`admin:${userId}:all:contacts:nso:${gameId}:${id}`);
        await prisma.draft.create({ data: { scopeKey: keys[0], payload: [] } });
        expect(await hasNsoPlanningData(prisma, gameId, id)).toBe(false);
        await prisma.draft.create({ data: { scopeKey: keys[1], payload: [] } });
        expect(await hasNsoPlanningData(prisma, gameId, id)).toBe(true);
        await prisma.draft.delete({ where: { scopeKey: keys[1] } });

        await prisma.task.create({
          data: { gameNsoId: membership.id, stepKey: 'contactInfo' },
        });
        await expect(
          saveNsoMemberships(gameId, {
            originalIds: [id],
            existingIds: [],
            newNsos: [],
          }),
        ).rejects.toMatchObject({ blockedNsoId: id });
        expect(
          await prisma.gameNso.findUnique({ where: { id: membership.id } }),
        ).not.toBeNull();
        expect(
          await prisma.task.findUnique({
            where: {
              gameNsoId_stepKey: {
                gameNsoId: membership.id,
                stepKey: 'contactInfo',
              },
            },
          }),
        ).not.toBeNull();
      } finally {
        await prisma.draft.deleteMany({ where: { scopeKey: { in: keys } } });
        if (gameId !== undefined) {
          await prisma.task.deleteMany({
            where: { gameNso: { gameId, nsoId: id } },
          });
          await prisma.gameNso.deleteMany({ where: { gameId, nsoId: id } });
          await prisma.nso.deleteMany({ where: { id } });
          await prisma.game.deleteMany({ where: { id: gameId } });
        }
        await prisma.$disconnect();
      }
    });

    it('restores a removed membership when a subsequent create fails', async () => {
      requireLocalDatabaseUrl();
      const { prisma } =
        await vi.importActual<typeof import('@/lib/prisma')>('@/lib/prisma');
      const { saveNsoMemberships } =
        await import('@/server/queries/participating-nsos');
      const id = randomUUID();
      const statusId = randomUUID();
      let gameId: number | undefined;
      try {
        flags.failCreate = true;
        const game = await prisma.game.create({
          data: {
            name: `NSO rollback test ${id}`,
            city: 'Test',
            country: 'Test',
          },
        });
        gameId = game.id;
        await prisma.nso.create({
          data: { id, name: `NSO rollback test ${id}`, sport: 'Test' },
        });
        await prisma.nso.create({
          data: {
            id: statusId,
            name: `Status rollback test ${id}`,
            sport: 'Test',
          },
        });
        await prisma.gameNso.create({ data: { gameId, nsoId: id } });
        await prisma.gameNso.create({ data: { gameId, nsoId: statusId } });

        await expect(
          saveNsoMemberships(gameId, {
            originalIds: [id, statusId],
            existingIds: [statusId],
            newNsos: [
              { name: `New rollback test ${id}`, sport: 'Test', seasons: [] },
            ],
            statusChanges: [
              { id: statusId, previousIsActive: true, isActive: false },
            ],
          }),
        ).rejects.toThrow('injected write failure');
        expect(
          await prisma.gameNso.findUnique({
            where: { gameId_nsoId: { gameId, nsoId: id } },
          }),
        ).not.toBeNull();
        expect(
          await prisma.nso.findFirst({
            where: { name: `New rollback test ${id}` },
          }),
        ).toBeNull();
        expect(
          (await prisma.nso.findUniqueOrThrow({ where: { id: statusId } }))
            .isActive,
        ).toBe(true);
      } finally {
        flags.failCreate = false;
        if (gameId !== undefined) {
          await prisma.gameNso.deleteMany({
            where: { gameId, nsoId: { in: [id, statusId] } },
          });
          await prisma.nso.deleteMany({
            where: { id: { in: [id, statusId] } },
          });
          await prisma.game.deleteMany({ where: { id: gameId } });
        }
        await prisma.$disconnect();
      }
    });

    it('does not duplicate a membership when two saves use the same baseline', async () => {
      requireLocalDatabaseUrl();
      const { prisma } =
        await vi.importActual<typeof import('@/lib/prisma')>('@/lib/prisma');
      const { saveNsoMemberships } =
        await import('@/server/queries/participating-nsos');
      const id = randomUUID();
      let gameId: number | undefined;
      try {
        const game = await prisma.game.create({
          data: { name: `Concurrent NSO ${id}`, city: 'Test', country: 'Test' },
        });
        gameId = game.id;
        await prisma.nso.create({
          data: { id, name: `Concurrent NSO ${id}`, sport: 'Test' },
        });
        const changes = {
          originalIds: [],
          existingIds: [id],
          newNsos: [],
        };
        const results = await Promise.allSettled([
          saveNsoMemberships(gameId, changes),
          saveNsoMemberships(gameId, changes),
        ]);
        expect(
          results.filter((result) => result.status === 'fulfilled'),
        ).toHaveLength(1);
        expect(
          results.filter((result) => result.status === 'rejected'),
        ).toHaveLength(1);
        expect(
          await prisma.gameNso.count({ where: { gameId, nsoId: id } }),
        ).toBe(1);
      } finally {
        if (gameId !== undefined) {
          await prisma.gameNso.deleteMany({ where: { gameId, nsoId: id } });
          await prisma.nso.deleteMany({ where: { id } });
          await prisma.game.deleteMany({ where: { id: gameId } });
        }
        await prisma.$disconnect();
      }
    });

    it('saves additions and removals without affecting another Game', async () => {
      requireLocalDatabaseUrl();
      const { prisma } =
        await vi.importActual<typeof import('@/lib/prisma')>('@/lib/prisma');
      const { saveNsoMemberships } =
        await import('@/server/queries/participating-nsos');
      const { transformDashboardData } = await import('@/lib/dashboard-data');
      const id = randomUUID();
      const oldId = randomUUID();
      const addedId = randomUUID();
      const contactId = randomUUID();
      const gameIds: number[] = [];
      let createdId: string | undefined;
      try {
        for (const suffix of ['one', 'two']) {
          const game = await prisma.game.create({
            data: {
              name: `NSO integration ${id} ${suffix}`,
              city: 'Test',
              country: 'Test',
            },
          });
          gameIds.push(game.id);
        }
        await prisma.nso.createMany({
          data: [
            { id: oldId, name: `Original ${id}`, sport: 'Test' },
            { id: addedId, name: `Existing ${id}`, sport: 'Test' },
          ],
        });
        await prisma.gameNso.createMany({
          data: [
            ...gameIds.map((gameId) => ({ gameId, nsoId: oldId })),
            { gameId: gameIds[1], nsoId: addedId },
          ],
        });
        await prisma.contact.create({
          data: {
            id: contactId,
            gameId: gameIds[1],
            nsoId: oldId,
            role: 'Test',
            type: 'NSO',
            firstName: 'Test',
            lastName: 'Test',
            email: 'test@example.invalid',
            countryCode: '1',
            phone: '123',
          },
        });

        const result = await saveNsoMemberships(gameIds[0], {
          originalIds: [oldId],
          existingIds: [addedId],
          newNsos: [
            { name: `Created ${id}`, sport: 'Test', seasons: ['Winter'] },
          ],
        });
        createdId = result.nsos.find((nso) => nso.name === `Created ${id}`)?.id;
        expect(createdId).toBeDefined();
        await expect(
          prisma.nso.findUniqueOrThrow({
            where: { id: createdId! },
            select: { seasons: true },
          }),
        ).resolves.toMatchObject({ seasons: ['Winter'] });
        expect(result.nsos.map((nso) => nso.id).sort()).toEqual(
          [addedId, createdId].sort(),
        );
        expect(
          await prisma.contact.findUnique({ where: { id: contactId } }),
        ).not.toBeNull();
        expect(
          await prisma.gameNso.findUnique({
            where: { gameId_nsoId: { gameId: gameIds[1], nsoId: oldId } },
          }),
        ).not.toBeNull();
        const newMembership = await prisma.gameNso.findUniqueOrThrow({
          where: { gameId_nsoId: { gameId: gameIds[0], nsoId: addedId } },
          include: { nso: true, tasks: true },
        });
        expect(
          transformDashboardData([newMembership]).teams[0].columns.every(
            (column) => column.status === 'Not Started',
          ),
        ).toBe(true);
        const deactivated = await saveNsoMemberships(gameIds[0], {
          originalIds: [addedId, createdId!],
          existingIds: [addedId, createdId!],
          newNsos: [],
          statusChanges: [
            { id: addedId, previousIsActive: true, isActive: false },
          ],
        });
        expect(
          deactivated.nsos.find((nso) => nso.id === addedId)?.isActive,
        ).toBe(false);
        const otherMembership = await prisma.gameNso.findUniqueOrThrow({
          where: { gameId_nsoId: { gameId: gameIds[1], nsoId: addedId } },
          include: { nso: true },
        });
        expect(otherMembership.nso.isActive).toBe(false);
        expect(
          await prisma.contact.findUnique({ where: { id: contactId } }),
        ).not.toBeNull();
        await saveNsoMemberships(gameIds[0], {
          originalIds: [addedId, createdId!],
          existingIds: [addedId, createdId!],
          newNsos: [],
          statusChanges: [
            { id: addedId, previousIsActive: false, isActive: true },
          ],
        });
        expect(
          (await prisma.nso.findUniqueOrThrow({ where: { id: addedId } }))
            .isActive,
        ).toBe(true);
      } finally {
        await prisma.contact.deleteMany({ where: { id: contactId } });
        await prisma.gameNso.deleteMany({
          where: {
            gameId: { in: gameIds },
            nsoId: { in: [oldId, addedId, ...(createdId ? [createdId] : [])] },
          },
        });
        await prisma.nso.deleteMany({
          where: {
            id: { in: [oldId, addedId, ...(createdId ? [createdId] : [])] },
          },
        });
        await prisma.game.deleteMany({ where: { id: { in: gameIds } } });
        await prisma.$disconnect();
      }
    });
  },
);

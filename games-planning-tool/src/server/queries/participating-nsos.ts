// AI contribution: over 50% AI-generated
import 'server-only';
import { Prisma } from '@/generated/prisma/client';
import { prisma } from '@/lib/prisma';
import { draftKeys } from '@/lib/draft-keys';
import type { NsoMembershipChanges } from '@/features/system-settings/participating-nsos-types';

type NsoDataClient = Pick<
  Prisma.TransactionClient,
  'gameNso' | 'traveler' | 'gameMember' | 'contact' | 'pgtcDiscipline' | 'draft'
>;

export class NsoMembershipError extends Error {
  constructor(
    message: string,
    public readonly blockedNsoId?: string,
    public readonly conflict?: 'membership' | 'status',
  ) {
    super(message);
  }
}

function relevantDraftKey(scopeKey: string, gameId: number, nsoId: string) {
  const [role, userId, scopeNsoId, ...parts] = scopeKey.split(':');
  const uuid =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  if (
    !['admin', 'coc', 'nso'].includes(role) ||
    !(uuid.test(userId) || (role === 'admin' && userId === 'dev-admin')) ||
    !(scopeNsoId === 'all' || uuid.test(scopeNsoId)) ||
    (role === 'nso' && scopeNsoId.toLowerCase() !== nsoId.toLowerCase())
  )
    return false;

  const game = String(gameId);
  const sameGame = (value: string | undefined) =>
    value !== undefined && /^\d+$/.test(value) && Number(value) === gameId;
  const sameNso = (value: string | undefined) =>
    value?.toLowerCase() === nsoId.toLowerCase();
  const normalized = [...parts];
  if (
    parts[0] === 'contacts' &&
    parts.length === 4 &&
    sameGame(parts[2]) &&
    sameNso(parts[3])
  ) {
    normalized[2] = game;
    normalized[3] = nsoId;
  } else if (
    parts[0] === 'team-journey' &&
    parts.length === 4 &&
    sameGame(parts[1]) &&
    sameNso(parts[2])
  ) {
    normalized[1] = game;
    normalized[2] = nsoId;
  }
  const key = normalized.join(':');
  const keys = [
    draftKeys.nsoContacts(game, nsoId),
    draftKeys.pgtcDisciplines(game, nsoId),
    draftKeys.teamJourneyEstimate(game, nsoId),
    draftKeys.teamJourneyDisciplines(game, nsoId),
    draftKeys.teamJourneyPerformance(game, nsoId),
    draftKeys.teamJourneyMedalPotential(game, nsoId),
    draftKeys.teamJourneyEstimateNotes(game, nsoId),
    draftKeys.teamJourneyDisciplineNotes(game, nsoId),
  ];
  if (keys.includes(key)) return true;
  const [prefix, calculatorId, kind, draftGame, draftNso, ...extra] = parts;
  return (
    prefix === 'calculator' &&
    calculatorId === '1' &&
    (kind === 'travelers' || kind === 'estimated-costs') &&
    sameGame(draftGame) &&
    sameNso(draftNso) &&
    extra.length === 0
  );
}

export async function hasNsoPlanningData(
  db: NsoDataClient,
  gameId: number,
  nsoId: string,
) {
  const pair = { gameId, nsoId };
  const membership = await db.gameNso.findUnique({
    where: { gameId_nsoId: pair },
    select: {
      _count: {
        select: {
          tasks: true,
          announcements: true,
          estimatedCostItems: true,
        },
      },
      teamSizeEstimate: { select: { nsoId: true } },
      progressTracking: { select: { id: true } },
    },
  });
  if (!membership)
    throw new NsoMembershipError('This NSO is no longer part of the Game.');
  // Default progress is protected too: its provenance is unknown and the
  // membership's cascade would otherwise delete it.
  if (
    membership._count.tasks ||
    membership._count.announcements ||
    membership._count.estimatedCostItems ||
    membership.teamSizeEstimate ||
    membership.progressTracking
  )
    return true;
  if (await db.traveler.findFirst({ where: pair, select: { id: true } }))
    return true;
  if (
    await db.gameMember.findFirst({
      where: { gameId, member: { nsoId } },
      select: { id: true },
    })
  )
    return true;
  if (await db.contact.findFirst({ where: pair, select: { id: true } }))
    return true;
  if (await db.pgtcDiscipline.findFirst({ where: pair, select: { id: true } }))
    return true;
  const drafts = await db.draft.findMany({
    where: { scopeKey: { contains: `:${nsoId}`, mode: 'insensitive' } },
    select: { scopeKey: true },
  });
  return drafts.some(({ scopeKey }) =>
    relevantDraftKey(scopeKey, gameId, nsoId),
  );
}

export async function saveNsoMemberships(
  gameId: number,
  changes: NsoMembershipChanges,
) {
  return prisma.$transaction(
    async (tx) => {
      const game = await tx.game.findUnique({
        where: { id: gameId },
        select: { id: true },
      });
      if (!game) throw new NsoMembershipError('Game not found.');

      const memberships = await tx.gameNso.findMany({
        where: { gameId },
        select: { nsoId: true },
      });
      const currentIds = new Set(memberships.map(({ nsoId }) => nsoId));
      if (
        currentIds.size !== changes.originalIds.length ||
        changes.originalIds.some((id) => !currentIds.has(id))
      ) {
        throw new NsoMembershipError(
          'Participating NSOs changed elsewhere. Reload the page before saving.',
          undefined,
          'membership',
        );
      }

      const desiredIds = new Set(changes.existingIds);
      const removed = [...currentIds].filter((id) => !desiredIds.has(id));
      const added = changes.existingIds.filter((id) => !currentIds.has(id));
      for (const id of removed) {
        if (await hasNsoPlanningData(tx, gameId, id)) {
          throw new NsoMembershipError(
            'This NSO has planning data for this Game and cannot be removed.',
            id,
          );
        }
      }

      const activeAdded = await tx.nso.findMany({
        where: { id: { in: added }, isActive: true },
        select: { id: true },
      });
      if (activeAdded.length !== added.length) {
        throw new NsoMembershipError(
          'An NSO is inactive or no longer exists. Reload the page and try again.',
          undefined,
          'status',
        );
      }

      if (changes.newNsos.length) {
        const existing = await tx.nso.findMany({
          select: { name: true, sport: true },
        });
        const existingKeys = new Set(
          existing.map((nso) =>
            JSON.stringify([
              nso.name.trim().toLowerCase(),
              nso.sport.trim().toLowerCase(),
            ]),
          ),
        );
        for (const nso of changes.newNsos) {
          const key = JSON.stringify([
            nso.name.toLowerCase(),
            nso.sport.toLowerCase(),
          ]);
          if (!existingKeys.has(key)) continue;
          throw new NsoMembershipError(
            `An NSO named "${nso.name}" with this sport already exists.`,
          );
        }
      }

      for (const change of changes.statusChanges ?? []) {
        const updated = await tx.nso.updateMany({
          where: { id: change.id, isActive: change.previousIsActive },
          data: { isActive: change.isActive },
        });
        if (updated.count !== 1) {
          throw new NsoMembershipError(
            'An NSO status changed elsewhere. Reload the page before saving.',
            undefined,
            'status',
          );
        }
      }

      if (removed.length) {
        await tx.gameNso.deleteMany({
          where: { gameId, nsoId: { in: removed } },
        });
      }
      for (const nso of changes.newNsos) {
        const created = await tx.nso.create({
          data: { name: nso.name, sport: nso.sport },
          select: { id: true },
        });
        added.push(created.id);
      }
      if (added.length) {
        await tx.gameNso.createMany({
          data: added.map((nsoId) => ({ gameId, nsoId })),
        });
      }
      const saved = await tx.gameNso.findMany({
        where: { gameId },
        select: {
          nso: {
            select: { id: true, name: true, sport: true, isActive: true },
          },
        },
        orderBy: { nso: { name: 'asc' } },
      });
      const available = await tx.nso.findMany({
        where: { isActive: true },
        select: { id: true, name: true, sport: true, isActive: true },
        orderBy: { name: 'asc' },
      });
      return { nsos: saved.map(({ nso }) => nso), available };
    },
    { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
  );
}

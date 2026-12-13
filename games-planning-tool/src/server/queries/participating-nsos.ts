// AI contribution: over 50% AI-generated
import 'server-only';
import { Prisma } from '@/generated/prisma/client';
import { prisma } from '@/lib/prisma';
import { draftKeys } from '@/lib/draft-keys';
import { normalizeNsoName } from '@/features/system-settings/participating-nsos-validation';
import type {
  NsoMembershipChanges,
  NsoStatusChange,
  NewNso,
} from '@/features/system-settings/participating-nsos-types';
import { NsoMembershipError } from '@/server/validation/nso-membership-validation';
import { getNsoCatalog, getParticipatingNsos } from './nsos';

type NsoDataClient = Pick<
  Prisma.TransactionClient,
  'gameNso' | 'traveler' | 'gameMember' | 'contact' | 'pgtcDiscipline' | 'draft'
>;

const SCOPE_UUID =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const VALID_SCOPE_ROLES = new Set(['admin', 'coc', 'nso']);

function isValidScopeUser(role: string, userId: string): boolean {
  return (
    SCOPE_UUID.test(userId) || (role === 'admin' && userId === 'dev-admin')
  );
}

function isValidScopeNso(role: string, nsoScope: string, nsoId: string) {
  return (
    (nsoScope === 'all' || SCOPE_UUID.test(nsoScope)) &&
    (role !== 'nso' || nsoScope.toLowerCase() === nsoId.toLowerCase())
  );
}

function getDraftKeyFromValidScope(
  scopeKey: string,
  nsoId: string,
): string | null {
  const [role, userId, nsoScope, ...draftParts] = scopeKey.split(':');
  if (
    !VALID_SCOPE_ROLES.has(role) ||
    !isValidScopeUser(role, userId) ||
    !isValidScopeNso(role, nsoScope, nsoId) ||
    draftParts.length === 0
  ) {
    return null;
  }
  return draftParts.join(':');
}

function sameGameId(value: string | undefined, gameId: number): boolean {
  return value !== undefined && /^\d+$/.test(value) && Number(value) === gameId;
}

function sameNsoId(value: string | undefined, nsoId: string): boolean {
  return value?.toLowerCase() === nsoId.toLowerCase();
}

function normalizeContactOrTeamJourneyKey(
  parts: string[],
  gameId: number,
  nsoId: string,
): string | null {
  const normalized = [...parts];
  if (
    parts[0] === 'contacts' &&
    parts.length === 4 &&
    sameGameId(parts[2], gameId) &&
    sameNsoId(parts[3], nsoId)
  ) {
    normalized[2] = String(gameId);
    normalized[3] = nsoId;
  } else if (
    parts[0] === 'team-journey' &&
    parts.length === 4 &&
    sameGameId(parts[1], gameId) &&
    sameNsoId(parts[2], nsoId)
  ) {
    normalized[1] = String(gameId);
    normalized[2] = nsoId;
  } else {
    return null;
  }
  return normalized.join(':');
}

function hasRegisteredContactOrJourneyDraft(
  parts: string[],
  gameId: number,
  nsoId: string,
): boolean {
  const normalizedKey = normalizeContactOrTeamJourneyKey(parts, gameId, nsoId);
  if (normalizedKey === null) return false;

  const game = String(gameId);
  const supportedKeys = [
    draftKeys.nsoContacts(game, nsoId),
    draftKeys.pgtcDisciplines(game, nsoId),
    draftKeys.teamJourneyEstimate(game, nsoId),
    draftKeys.teamJourneyDisciplines(game, nsoId),
    draftKeys.teamJourneyPerformance(game, nsoId),
    draftKeys.teamJourneyMedalPotential(game, nsoId),
    draftKeys.teamJourneyEstimateNotes(game, nsoId),
    draftKeys.teamJourneyDisciplineNotes(game, nsoId),
  ];
  return supportedKeys.includes(normalizedKey);
}

function isSupportedCalculatorDraft(
  parts: string[],
  gameId: number,
  nsoId: string,
): boolean {
  const [prefix, calculatorId, kind, draftGame, draftNso, ...extra] = parts;
  return (
    prefix === 'calculator' &&
    calculatorId === '1' &&
    (kind === 'travelers' || kind === 'estimated-costs') &&
    sameGameId(draftGame, gameId) &&
    sameNsoId(draftNso, nsoId) &&
    extra.length === 0
  );
}

export function isRelevantDraftKey(
  scopeKey: string,
  gameId: number,
  nsoId: string,
): boolean {
  const draftKey = getDraftKeyFromValidScope(scopeKey, nsoId);
  if (draftKey === null) return false;
  const parts = draftKey.split(':');
  return (
    hasRegisteredContactOrJourneyDraft(parts, gameId, nsoId) ||
    isSupportedCalculatorDraft(parts, gameId, nsoId)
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
    throw new NsoMembershipError(
      'not_found',
      'This NSO is no longer part of the Game.',
    );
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
    isRelevantDraftKey(scopeKey, gameId, nsoId),
  );
}

async function getMembershipDelta(
  tx: Prisma.TransactionClient,
  gameId: number,
  changes: NsoMembershipChanges,
) {
  const game = await tx.game.findUnique({
    where: { id: gameId },
    select: { id: true },
  });
  if (!game) throw new NsoMembershipError('not_found', 'Game not found.');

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
      'membership_conflict',
      'Participating NSOs changed elsewhere. Reload the page before saving.',
    );
  }
  const desiredIds = new Set(changes.existingIds);
  return {
    removed: [...currentIds].filter((id) => !desiredIds.has(id)),
    added: changes.existingIds.filter((id) => !currentIds.has(id)),
  };
}

async function validateMembershipOperations(
  tx: Prisma.TransactionClient,
  gameId: number,
  removed: string[],
  added: string[],
  newNsos: NewNso[],
) {
  for (const id of removed) {
    if (await hasNsoPlanningData(tx, gameId, id)) {
      throw new NsoMembershipError(
        'removal_blocked',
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
      'status_conflict',
      'An NSO is inactive or no longer exists. Reload the page and try again.',
    );
  }
  await validateNewNsoDuplicates(tx, newNsos);
}

async function validateNewNsoDuplicates(
  tx: Prisma.TransactionClient,
  newNsos: NewNso[],
) {
  if (newNsos.length === 0) return;
  const candidates = await tx.nso.findMany({
    where: {
      OR: newNsos.map(({ name }) => ({
        name: { contains: name, mode: 'insensitive' },
      })),
    },
    select: { name: true, isActive: true },
  });
  const activeByName = new Map<string, boolean>();
  for (const candidate of candidates) {
    const name = normalizeNsoName(candidate.name);
    activeByName.set(
      name,
      (activeByName.get(name) ?? false) || candidate.isActive,
    );
  }
  for (const nso of newNsos) {
    const active = activeByName.get(normalizeNsoName(nso.name));
    if (active !== undefined) {
      throw new NsoMembershipError(
        'duplicate_nso',
        active
          ? `An NSO named "${nso.name}" already exists.`
          : 'This NSO already exists but is inactive. It must be reactivated before it can be added.',
      );
    }
  }
}

async function saveStatusChanges(
  tx: Prisma.TransactionClient,
  changes: NsoStatusChange[],
) {
  for (const change of changes) {
    const updated = await tx.nso.updateMany({
      where: { id: change.id, isActive: change.previousIsActive },
      data: { isActive: change.isActive },
    });
    if (updated.count !== 1) {
      throw new NsoMembershipError(
        'status_conflict',
        'An NSO status changed elsewhere. Reload the page before saving.',
      );
    }
  }
}

async function saveMembershipChanges(
  tx: Prisma.TransactionClient,
  gameId: number,
  removed: string[],
  added: string[],
  newNsos: NewNso[],
) {
  if (removed.length) {
    await tx.gameNso.deleteMany({
      where: { gameId, nsoId: { in: removed } },
    });
  }
  const addedIds = [...added];
  for (const nso of newNsos) {
    const created = await tx.nso.create({
      data: { name: nso.name, sport: nso.sport, seasons: nso.seasons },
      select: { id: true },
    });
    addedIds.push(created.id);
  }
  if (addedIds.length) {
    await tx.gameNso.createMany({
      data: addedIds.map((nsoId) => ({ gameId, nsoId })),
    });
  }
}

export async function saveNsoMemberships(
  gameId: number,
  changes: NsoMembershipChanges,
) {
  const saved = await prisma.$transaction(
    async (tx) => {
      const { added, removed } = await getMembershipDelta(tx, gameId, changes);
      await validateMembershipOperations(
        tx,
        gameId,
        removed,
        added,
        changes.newNsos,
      );
      await saveStatusChanges(tx, changes.statusChanges ?? []);
      await saveMembershipChanges(tx, gameId, removed, added, changes.newNsos);
      return {
        nsos: await getParticipatingNsos(gameId, tx),
      };
    },
    { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
  );
  try {
    return { ...saved, catalog: await getNsoCatalog() };
  } catch (error) {
    console.error(
      'Membership changes were saved, but the NSO catalog refresh failed:',
      error,
    );
    return { ...saved, catalogRefreshFailed: true as const };
  }
}

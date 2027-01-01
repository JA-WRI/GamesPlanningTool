//50% or more AI generated
// Next can render a page without re-running its layout, so every page that
// loads protected data has to check access itself.
import { beforeEach, describe, expect, it, vi } from 'vitest';

const { getSession, other } = vi.hoisted(() => ({
  getSession: vi.fn(),
  other: '22222222-2222-4222-8222-222222222222',
}));
vi.mock('server-only', () => ({}));
vi.mock('next/navigation', async (original) => ({
  ...(await original<typeof import('next/navigation')>()),
  redirect: (path: string) => {
    throw new Error(`redirect ${path}`);
  },
}));
vi.mock('@/server/auth/session', () => ({ getSession }));
vi.mock('@/server/queries/games', () => ({
  getGamesWithNsos: async () => [
    { id: 1, name: 'Games', nsos: [{ id: other }] },
  ],
}));
// A query made before the access check fails the test with a different error.
vi.mock('@/lib/prisma', () => ({ prisma: {} }));

import AccreditationTypes from '@/app/(application)/admin/system-settings/[gameId]/accreditation-types/page';
import GameDetails from '@/app/(application)/admin/system-settings/[gameId]/game-details/page';
import ParticipatingNsos from '@/app/(application)/admin/system-settings/[gameId]/participating-nsos/page';
import ResourceManagement from '@/app/(application)/admin/resource-management/page';
import SystemSettings from '@/app/(application)/admin/system-settings/page';
import CocContacts from '@/app/(application)/[gameId]/[nsoId]/contact-information/coc-contacts/page';
import ContactInformation from '@/app/(application)/[gameId]/[nsoId]/contact-information/page';
import NsoContacts from '@/app/(application)/[gameId]/[nsoId]/contact-information/nso-contacts/page';
import NsoDashboard from '@/app/(application)/[gameId]/[nsoId]/dashboard/page';
import PgtcInfo from '@/app/(application)/[gameId]/[nsoId]/contact-information/pgtc-info/page';
import Resources from '@/app/(application)/[gameId]/[nsoId]/resources/page';
import TeamJourney from '@/app/(application)/[gameId]/[nsoId]/team-journey/page';

const own = '11111111-1111-4111-8111-111111111111';
const props = { params: Promise.resolve({ gameId: '1', nsoId: other }) };

beforeEach(() => {
  getSession.mockResolvedValue({ user: { role: 'nso', nsoId: own } });
});

describe('pages block an NSO user without relying on their layout', () => {
  it.each([
    ['another NSO: coc-contacts', () => CocContacts(props)],
    ['another NSO: contact-information', () => ContactInformation(props)],
    ['another NSO: dashboard', () => NsoDashboard(props)],
    ['another NSO: nso-contacts', () => NsoContacts(props)],
    ['another NSO: pgtc-info', () => PgtcInfo(props)],
    ['another NSO: resources', () => Resources(props)],
    ['another NSO: team-journey', () => TeamJourney(props)],
    ['admin: accreditation-types', () => AccreditationTypes(props)],
    ['admin: game-details', () => GameDetails(props)],
    ['admin: participating-nsos', () => ParticipatingNsos(props)],
    ['admin: resource-management', () => ResourceManagement()],
    ['admin: system-settings', () => SystemSettings()],
  ])('%s', async (_name, open) => {
    await expect(open()).rejects.toThrow('redirect /forbidden');
  });
});

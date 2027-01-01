// AI contribution: 100% AI-generated
import { beforeEach, describe, expect, it, vi } from 'vitest';

const { getParticipatingNsos, getNsoCatalog, getGameById } = vi.hoisted(() => ({
  getParticipatingNsos: vi.fn(),
  getNsoCatalog: vi.fn(),
  getGameById: vi.fn(),
}));
vi.mock('@/server/auth/session', () => ({
  getSession: async () => ({ user: { role: 'admin' } }),
}));
vi.mock('@/lib/draft-actions', () => ({
  getDraftDocumentState: vi.fn(),
}));
vi.mock('@/server/queries/nsos', () => ({
  getParticipatingNsos,
  getNsoCatalog,
}));
vi.mock('@/server/queries/games', () => ({ getGameById }));
vi.mock('@/features/system-settings/actions/participatingNsos', () => ({
  checkNsoRemoval: vi.fn(),
  reactivateNso: vi.fn(),
  saveNsoSeasonTags: vi.fn(),
  saveParticipatingNsos: vi.fn(),
}));
vi.mock('next/navigation', () => ({
  notFound: () => {
    throw new Error('NEXT_NOT_FOUND');
  },
}));

import ParticipatingNsosPage from '@/app/(application)/admin/system-settings/[gameId]/participating-nsos/page';
import { getDraftDocumentState } from '@/lib/draft-actions';
import type { ParticipatingNso } from '@/features/system-settings/participating-nsos-types';

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(getDraftDocumentState).mockResolvedValue({ status: 'missing' });
});

describe('Participating NSOs page', () => {
  it('returns not found when the requested Game is missing', async () => {
    getGameById.mockResolvedValueOnce(null);
    getParticipatingNsos.mockResolvedValueOnce([]);
    getNsoCatalog.mockResolvedValueOnce([]);
    await expect(
      ParticipatingNsosPage({ params: Promise.resolve({ gameId: '8' }) }),
    ).rejects.toThrow('NEXT_NOT_FOUND');
  });

  it('loads the NSOs for the Game in the route', async () => {
    const nsos: ParticipatingNso[] = [
      {
        id: '1',
        name: 'Ski Canada',
        sport: 'Skiing',
        isActive: true,
        seasons: ['Summer'],
      },
    ];
    const catalog: ParticipatingNso[] = [
      ...nsos,
      {
        id: '2',
        name: 'Inactive Outside Game',
        sport: 'Rowing',
        isActive: false,
        seasons: [],
      },
    ];
    getParticipatingNsos.mockResolvedValueOnce(nsos);
    getNsoCatalog.mockResolvedValueOnce(catalog);
    getGameById.mockResolvedValueOnce({ id: 8, name: 'Test Games' });

    const page = await ParticipatingNsosPage({
      params: Promise.resolve({ gameId: '8' }),
    });

    expect(getParticipatingNsos).toHaveBeenCalledWith(8);
    expect(getNsoCatalog).toHaveBeenCalledOnce();
    expect(page.props.initialNsos).toEqual(nsos);
    expect(page.props.initialNsoCatalog).toEqual(catalog);
    expect(page.props.gameName).toBe('Test Games');
    expect(getDraftDocumentState).toHaveBeenCalledWith(
      'admin:participating-nsos:8',
      1,
    );
    expect(page.props.initialDraft).toBeNull();
  });

  it('passes the user-scoped Game draft to the component', async () => {
    const row: ParticipatingNso = {
      id: '11111111-1111-4111-8111-111111111111',
      name: 'Ski Canada',
      sport: 'Skiing',
      isActive: true,
      seasons: ['Summer'],
    };
    const legacyRow = {
      id: row.id,
      name: row.name,
      sport: row.sport,
      isActive: true,
    };
    const draft = {
      savedNsos: [legacyRow],
      draftNsos: [{ ...legacyRow, isActive: false }],
    };
    getParticipatingNsos.mockResolvedValueOnce([row]);
    getNsoCatalog.mockResolvedValueOnce([row]);
    getGameById.mockResolvedValueOnce({ id: 8, name: 'Test Games' });
    vi.mocked(getDraftDocumentState).mockResolvedValueOnce({
      status: 'found',
      payload: draft,
    });
    const page = await ParticipatingNsosPage({
      params: Promise.resolve({ gameId: '8' }),
    });
    expect(page.props.initialDraft).toEqual(draft);
  });

  it.each([
    [{ status: 'unsupported' } as const, 'unsupported'],
    [
      { status: 'found', payload: { draftNsos: 'invalid' } } as const,
      'malformed',
    ],
    [
      {
        status: 'found',
        payload: {
          savedNsos: [],
          draftNsos: [
            { id: 'invalid', name: 'Ski', sport: 'Ski', isActive: true },
          ],
        },
      } as const,
      'malformed',
    ],
    [{ status: 'found', payload: null } as const, 'malformed'],
  ])('passes an unusable draft to explicit recovery', async (draft, issue) => {
    getParticipatingNsos.mockResolvedValueOnce([]);
    getNsoCatalog.mockResolvedValueOnce([]);
    getGameById.mockResolvedValueOnce({ id: 8, name: 'Test Games' });
    vi.mocked(getDraftDocumentState).mockResolvedValueOnce(draft);
    const page = await ParticipatingNsosPage({
      params: Promise.resolve({ gameId: '8' }),
    });
    expect(page.props.initialDraft).toBeNull();
    expect(page.props.initialDraftIssue).toBe(issue);
  });

  it.each(['invalid', '-1', '0', '2147483648'])(
    'rejects invalid Game ID %s before querying the database',
    async (gameId) => {
      getParticipatingNsos.mockClear();
      await expect(
        ParticipatingNsosPage({ params: Promise.resolve({ gameId }) }),
      ).rejects.toThrow('NEXT_NOT_FOUND');
      expect(getParticipatingNsos).not.toHaveBeenCalled();
    },
  );
});

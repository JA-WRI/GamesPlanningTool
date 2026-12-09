// AI contribution: 100% AI-generated
import { describe, expect, it, vi } from 'vitest';

const { getParticipatingNsos, getActiveNsos, getGameById } = vi.hoisted(() => ({
  getParticipatingNsos: vi.fn(),
  getActiveNsos: vi.fn(),
  getGameById: vi.fn(),
}));
vi.mock('@/lib/draft-actions', () => ({
  getDraftDocument: vi.fn().mockResolvedValue(null),
}));
vi.mock('@/server/queries/nsos', () => ({
  getParticipatingNsos,
  getActiveNsos,
}));
vi.mock('@/server/queries/games', () => ({ getGameById }));
vi.mock('@/features/system-settings/actions/participatingNsos', () => ({
  checkNsoRemoval: vi.fn(),
  saveParticipatingNsos: vi.fn(),
}));
vi.mock('next/navigation', () => ({
  notFound: () => {
    throw new Error('NEXT_NOT_FOUND');
  },
}));

import ParticipatingNsosPage from '@/app/(application)/admin/system-settings/[gameId]/participating-nsos/page';
import { getDraftDocument } from '@/lib/draft-actions';

describe('Participating NSOs page', () => {
  it('loads the NSOs for the Game in the route', async () => {
    const nsos = [
      { id: '1', name: 'Ski Canada', sport: 'Skiing', isActive: true },
    ];
    getParticipatingNsos.mockResolvedValueOnce(nsos);
    getActiveNsos.mockResolvedValueOnce(nsos);
    getGameById.mockResolvedValueOnce({ id: 8, name: 'Test Games' });

    const page = await ParticipatingNsosPage({
      params: Promise.resolve({ gameId: '8' }),
    });

    expect(getParticipatingNsos).toHaveBeenCalledWith(8);
    expect(page.props.initialNsos).toEqual(nsos);
    expect(page.props.initialAvailableNsos).toEqual(nsos);
    expect(page.props.gameName).toBe('Test Games');
    expect(getDraftDocument).toHaveBeenCalledWith(
      'admin:participating-nsos:8',
      1,
    );
    expect(page.props.initialDraft).toBeNull();
  });

  it('passes the user-scoped Game draft to the component', async () => {
    const row = {
      id: '1',
      name: 'Ski Canada',
      sport: 'Skiing',
      isActive: true,
    };
    const draft = {
      savedNsos: [row],
      draftNsos: [{ ...row, isActive: false }],
    };
    getParticipatingNsos.mockResolvedValueOnce([row]);
    getActiveNsos.mockResolvedValueOnce([row]);
    getGameById.mockResolvedValueOnce({ id: 8, name: 'Test Games' });
    vi.mocked(getDraftDocument).mockResolvedValueOnce(draft);
    const page = await ParticipatingNsosPage({
      params: Promise.resolve({ gameId: '8' }),
    });
    expect(page.props.initialDraft).toEqual(draft);
  });

  it('rejects invalid Game IDs before querying the database', async () => {
    getParticipatingNsos.mockClear();
    await expect(
      ParticipatingNsosPage({ params: Promise.resolve({ gameId: 'invalid' }) }),
    ).rejects.toThrow('NEXT_NOT_FOUND');
    expect(getParticipatingNsos).not.toHaveBeenCalled();
  });
});

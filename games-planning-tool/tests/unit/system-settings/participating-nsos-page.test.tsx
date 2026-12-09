// AI contribution: 100% AI-generated
import { describe, expect, it, vi } from 'vitest';

const getParticipatingNsos = vi.hoisted(() => vi.fn());
vi.mock('@/server/queries/nsos', () => ({ getParticipatingNsos }));
vi.mock('next/navigation', () => ({
  notFound: () => {
    throw new Error('NEXT_NOT_FOUND');
  },
}));

import ParticipatingNsosPage from '@/app/(application)/admin/system-settings/[gameId]/participating-nsos/page';

describe('Participating NSOs page', () => {
  it('loads the NSOs for the Game in the route', async () => {
    const nsos = [
      { id: '1', name: 'Ski Canada', sport: 'Skiing', isActive: true },
    ];
    getParticipatingNsos.mockResolvedValueOnce(nsos);

    const page = await ParticipatingNsosPage({
      params: Promise.resolve({ gameId: '8' }),
    });

    expect(getParticipatingNsos).toHaveBeenCalledWith(8);
    expect(page.props.initialNsos).toEqual(nsos);
  });

  it('rejects invalid Game IDs before querying the database', async () => {
    getParticipatingNsos.mockClear();
    await expect(
      ParticipatingNsosPage({ params: Promise.resolve({ gameId: 'invalid' }) }),
    ).rejects.toThrow('NEXT_NOT_FOUND');
    expect(getParticipatingNsos).not.toHaveBeenCalled();
  });
});

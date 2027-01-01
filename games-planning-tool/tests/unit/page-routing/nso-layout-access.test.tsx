// AI Contribution: over 50% AI-generated
import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  getSession: vi.fn(),
  getGamesWithNsos: vi.fn(),
  findUnique: vi.fn(),
}));

vi.mock('next/navigation', () => ({
  notFound: () => {
    throw new Error('not found');
  },
  redirect: (path: string) => {
    throw new Error(`redirect ${path}`);
  },
}));
vi.mock('@/server/auth/session', () => ({ getSession: mocks.getSession }));
vi.mock('@/server/queries/games', () => ({
  getGamesWithNsos: mocks.getGamesWithNsos,
}));
vi.mock('@/lib/prisma', () => ({
  prisma: { gameNso: { findUnique: mocks.findUnique } },
}));

import GameLayout from '@/app/(application)/[gameId]/layout';
import NsoLayout from '@/app/(application)/[gameId]/[nsoId]/layout';

const own = '11111111-1111-4111-8111-111111111111';
const other = '22222222-2222-4222-8222-222222222222';
const children = 'content';

beforeEach(() => {
  vi.resetAllMocks();
  mocks.getSession.mockResolvedValue({ user: { role: 'nso', nsoId: own } });
  mocks.getGamesWithNsos.mockResolvedValue([
    { id: 1, name: 'One', nsos: [{ id: own }, { id: other }] },
    { id: 2, name: 'Two', nsos: [{ id: other }] },
  ]);
  mocks.findUnique.mockResolvedValue({
    id: 'membership',
    nso: { isActive: true },
  });
});

describe('NSO route access', () => {
  it.each([
    ['invalid', own],
    ['0', own],
    ['2147483648', own],
    ['1', 'invalid'],
  ])(
    'rejects invalid route parameters before accessing the session',
    async (gameId, nsoId) => {
      await expect(
        NsoLayout({ children, params: Promise.resolve({ gameId, nsoId }) }),
      ).rejects.toThrow('not found');
      expect(mocks.getSession).not.toHaveBeenCalled();
      expect(mocks.findUnique).not.toHaveBeenCalled();
    },
  );

  it('only allows an NSO user into games associated with their NSO', async () => {
    await expect(
      GameLayout({ children, params: Promise.resolve({ gameId: '1' }) }),
    ).resolves.toBeDefined();
    await expect(
      GameLayout({ children, params: Promise.resolve({ gameId: '2' }) }),
    ).rejects.toThrow('not found');
  });

  it('sends an NSO user to Forbidden for another NSO even when both participate in the same game', async () => {
    await expect(
      NsoLayout({
        children,
        params: Promise.resolve({ gameId: '1', nsoId: other }),
      }),
    ).rejects.toThrow('redirect /forbidden');
    await expect(
      NsoLayout({
        children,
        params: Promise.resolve({ gameId: '1', nsoId: own }),
      }),
    ).resolves.toBeDefined();
  });

  it.each(['admin', 'coc'])(
    'allows %s to open another active participating NSO',
    async (role) => {
      mocks.getSession.mockResolvedValue({ user: { role } });
      await expect(
        NsoLayout({
          children,
          params: Promise.resolve({ gameId: '1', nsoId: other }),
        }),
      ).resolves.toBeDefined();
    },
  );

  it('shows Not Found to an NSO user when the NSO does not exist', async () => {
    mocks.findUnique.mockResolvedValue(null);
    await expect(
      NsoLayout({
        children,
        params: Promise.resolve({ gameId: '1', nsoId: other }),
      }),
    ).rejects.toThrow('not found');
  });

  it('shows Not Found when the game does not exist', async () => {
    mocks.getSession.mockResolvedValue({ user: { role: 'admin' } });
    await expect(
      GameLayout({ children, params: Promise.resolve({ gameId: '999' }) }),
    ).rejects.toThrow('not found');
  });

  it('rejects missing and inactive memberships', async () => {
    mocks.findUnique
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce({ id: 'membership', nso: { isActive: false } });
    const request = () =>
      NsoLayout({
        children,
        params: Promise.resolve({ gameId: '1', nsoId: own }),
      });
    await expect(request()).rejects.toThrow('not found');
    await expect(request()).rejects.toThrow('not found');
  });
});

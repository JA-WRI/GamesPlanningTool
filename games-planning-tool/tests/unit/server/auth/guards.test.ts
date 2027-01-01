// @vitest-environment node
//50% or more AI generated
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { redirect } from 'next/navigation';
import { requireNsoAccess, requireRole } from '@/server/auth/guards';
import { getSession, type SessionUser } from '@/server/auth/session';

vi.mock('@/server/auth/session', () => ({ getSession: vi.fn() }));
vi.mock('@/server/queries/games', () => ({
  getGamesWithNsos: async () => [
    { id: 1, name: 'Games', nsos: [{ id: 'nso-1' }, { id: 'nso-2' }] },
  ],
}));
// The real functions throw to stop the page, so the fakes do too.
vi.mock('next/navigation', () => ({
  notFound: () => {
    throw new Error('NOT_FOUND');
  },
  redirect: vi.fn((path: string) => {
    throw new Error(`REDIRECT:${path}`);
  }),
}));

const admin: SessionUser = { id: 'u1', name: 'Admin', role: 'admin' };
const coc: SessionUser = { id: 'u2', name: 'COC', role: 'coc' };
const nso: SessionUser = {
  id: 'u3',
  name: 'NSO',
  role: 'nso',
  nsoId: 'nso-1',
};
const nsoWithoutId: SessionUser = { id: 'u4', name: 'NSO', role: 'nso' };

const signInAs = (user: SessionUser) =>
  vi.mocked(getSession).mockResolvedValue({ user });

const FORBIDDEN = 'REDIRECT:/forbidden';

beforeEach(() => {
  vi.clearAllMocks();
});

describe('requireRole', () => {
  it('returns the user when their role is allowed', async () => {
    signInAs(admin);
    await expect(requireRole('admin')).resolves.toEqual(admin);
    expect(redirect).not.toHaveBeenCalled();
  });

  it('accepts any one of several roles', async () => {
    signInAs(coc);
    await expect(requireRole('coc', 'admin')).resolves.toEqual(coc);
  });

  it.each([coc, nso])(
    'redirects a $role user from an admin page',
    async (user) => {
      signInAs(user);
      await expect(requireRole('admin')).rejects.toThrow(FORBIDDEN);
    },
  );

  it('redirects an NSO user from the COC dashboard', async () => {
    signInAs(nso);
    await expect(requireRole('coc', 'admin')).rejects.toThrow(FORBIDDEN);
  });
});

describe('requireNsoAccess', () => {
  it.each([admin, coc])('lets a $role user open any NSO', async (user) => {
    signInAs(user);
    await expect(requireNsoAccess('nso-2')).resolves.toEqual(user);
    expect(redirect).not.toHaveBeenCalled();
  });

  it('lets an NSO user open their own NSO', async () => {
    signInAs(nso);
    await expect(requireNsoAccess('nso-1')).resolves.toEqual(nso);
    expect(redirect).not.toHaveBeenCalled();
  });

  it('ignores the letter case of the NSO id in the URL', async () => {
    signInAs(nso);
    await expect(requireNsoAccess('NSO-1')).resolves.toEqual(nso);
  });

  it('redirects an NSO user who opens another NSO', async () => {
    signInAs(nso);
    await expect(requireNsoAccess('nso-2')).rejects.toThrow(FORBIDDEN);
  });

  it('shows Not Found to an NSO user when the NSO does not exist', async () => {
    signInAs(nso);
    await expect(requireNsoAccess('missing')).rejects.toThrow('NOT_FOUND');
  });

  it('redirects an NSO user who has no NSO assigned', async () => {
    signInAs(nsoWithoutId);
    await expect(requireNsoAccess('nso-1')).rejects.toThrow(FORBIDDEN);
  });
});

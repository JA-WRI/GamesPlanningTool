// @vitest-environment node
//50% or more AI generated
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { redirect } from 'next/navigation';
import { requireNsoAccess, requireRole } from '@/server/auth/guards';
import { getSession, type SessionUser } from '@/server/auth/session';

// The real package throws outside Next's server environment.
vi.mock('server-only', () => ({}));
vi.mock('@/server/auth/session', () => ({ getSession: vi.fn() }));
// The real redirect() throws to stop the page, so the fake does too.
vi.mock('next/navigation', () => ({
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

const UNAUTHORIZED = 'REDIRECT:/unauthorized';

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
      await expect(requireRole('admin')).rejects.toThrow(UNAUTHORIZED);
    },
  );

  it('redirects an NSO user from the COC dashboard', async () => {
    signInAs(nso);
    await expect(requireRole('coc', 'admin')).rejects.toThrow(UNAUTHORIZED);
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

  it('redirects an NSO user who opens another NSO', async () => {
    signInAs(nso);
    await expect(requireNsoAccess('nso-2')).rejects.toThrow(UNAUTHORIZED);
  });

  it('redirects an NSO user who has no NSO assigned', async () => {
    signInAs(nsoWithoutId);
    await expect(requireNsoAccess('nso-1')).rejects.toThrow(UNAUTHORIZED);
  });
});

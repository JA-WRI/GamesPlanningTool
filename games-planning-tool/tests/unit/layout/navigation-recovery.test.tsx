//50% or more AI generated
// The header and navbar must lead back to real pages when the ids in the URL
// don't exist, because they are the only way out of the Not Found page.
import '@testing-library/jest-dom/vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  push: vi.fn(),
  params: {} as Record<string, string>,
  pathname: '/',
}));
vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: mocks.push }),
  useParams: () => mocks.params,
  usePathname: () => mocks.pathname,
  useSearchParams: () => new URLSearchParams(),
}));

import HeaderSelectors from '@/components/layout/HeaderSelectors';
import Navbar from '@/components/layout/Navbar';

const games = [
  {
    id: 4,
    name: 'Summer Games',
    nsos: [
      { id: 'nso-a', name: 'A' },
      { id: 'nso-b', name: 'B' },
    ],
  },
];

function visit(pathname: string, params: Record<string, string>) {
  mocks.pathname = pathname;
  mocks.params = params;
}

const pick = (label: string, value: string) =>
  fireEvent.change(screen.getByLabelText(label), { target: { value } });

const tabHref = (name: string) =>
  screen.getByRole('link', { name }).getAttribute('href');

beforeEach(() => {
  mocks.push.mockClear();
  // jsdom has no layout; give the navbar room to show every tab.
  vi.spyOn(Element.prototype, 'clientWidth', 'get').mockReturnValue(2000);
  vi.stubGlobal(
    'ResizeObserver',
    class {
      observe() {}
      disconnect() {}
    },
  );
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

it('asks for a game when the one in the URL does not exist', () => {
  visit('/999/dashboard', { gameId: '999' });
  render(<HeaderSelectors role="admin" games={games} />);

  expect(screen.getByLabelText('Select game')).toHaveDisplayValue(
    'Select game',
  );
  expect(screen.queryByLabelText('Select NSO')).not.toBeInTheDocument();
  pick('Select game', '4');
  expect(mocks.push).toHaveBeenCalledWith('/4/dashboard');
});

it('sends an NSO user to their own dashboard from a page without an NSO', () => {
  visit('/unauthorized', {});
  render(<HeaderSelectors role="nso" userNsoId="nso-b" games={games} />);

  pick('Select game', '4');
  expect(mocks.push).toHaveBeenCalledWith('/4/nso-b/dashboard');
});

it.each([
  ['/4/missing/resources', '/4/nso-b/resources'],
  ['/4/missing', '/4/dashboard?nso=nso-b'],
])('asks for an NSO when the one in %s does not exist', (path, expected) => {
  visit(path, { gameId: '4', nsoId: 'missing' });
  render(<HeaderSelectors role="admin" games={games} />);

  expect(screen.getByLabelText('Select NSO')).toHaveDisplayValue('Select NSO');
  pick('Select NSO', 'nso-b');
  expect(mocks.push).toHaveBeenCalledWith(expected);
});

it('keeps the current game and NSO when they exist', () => {
  visit('/4/nso-b/resources', { gameId: '4', nsoId: 'nso-b' });
  render(<HeaderSelectors role="admin" games={games} />);
  render(<Navbar role="admin" games={games} />);

  expect(screen.getByLabelText('Select game')).toHaveValue('4');
  expect(screen.getByLabelText('Select NSO')).toHaveValue('nso-b');
  expect(tabHref('Team Journey')).toBe('/4/nso-b/team-journey');
});

it('recognises an NSO id typed in capitals', () => {
  visit('/4/NSO-B/resources', { gameId: '4', nsoId: 'NSO-B' });
  render(<HeaderSelectors role="admin" games={games} />);
  render(<Navbar role="admin" games={games} />);

  expect(screen.getByLabelText('Select NSO')).toHaveValue('nso-b');
  expect(tabHref('Team Journey')).toBe('/4/nso-b/team-journey');
});

it.each<Record<string, string>>([
  { gameId: '999' },
  { gameId: '999', nsoId: 'missing' },
  { gameId: '4', nsoId: 'missing' },
])('points the tabs at real pages for the URL ids %o', (params) => {
  visit('/somewhere', params);
  render(<Navbar role="admin" games={games} />);

  expect(tabHref('Dashboard')).toBe('/4/dashboard');
  expect(tabHref('Team Journey')).toBe('/4/nso-a/team-journey');
});

//More than 50% AI generated Code
'use client';

import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { usePathname, useParams, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import {
  Calculator,
  BookUser,
  FolderOpen,
  LayoutDashboard,
  Route,
  Settings,
  Users,
  type LucideIcon,
} from 'lucide-react';
import type { GameWithNsos, Role } from '@/lib/types';
import { findGame, tabRoute, isActive } from '@/lib/routing/Navigation';
import {
  countVisibleItems,
  moveActiveIntoView,
} from '@/lib/routing/NavOverflow';

type NavItem = {
  label: string;
  path: string;
  icon: LucideIcon;
  roles: Role[];
};

const navItems: NavItem[] = [
  {
    label: 'Dashboard',
    path: 'dashboard',
    icon: LayoutDashboard,
    roles: ['nso', 'coc', 'admin'],
  },
  {
    label: 'Team Journey',
    path: 'team-journey',
    icon: Route,
    roles: ['nso', 'coc', 'admin'],
  },
  {
    label: 'Calculator Estimator',
    path: 'calculator',
    icon: Calculator,
    roles: ['nso', 'coc', 'admin'],
  },
  {
    label: 'Contact & Information',
    path: 'contact-information',
    icon: BookUser,
    roles: ['nso', 'coc', 'admin'],
  },
  {
    label: 'Resources',
    path: 'resources',
    icon: FolderOpen,
    roles: ['nso', 'coc', 'admin'],
  },
  {
    label: 'User Management',
    path: '/admin/user-management',
    icon: Users,
    roles: ['admin'],
  },
  {
    label: 'Configurations',
    path: '/admin/system-settings',
    icon: Settings,
    roles: ['admin'],
  },
];

// Layout constants used by the overflow calculation.
const BUFFER = 4;
const FALLBACK_MORE_WIDTH = 48;

// Icon + label, shared by the visible tabs, the dropdown, and the measuring row.
function NavLabel({ icon: Icon, label }: Pick<NavItem, 'icon' | 'label'>) {
  return (
    <>
      <Icon size={20} aria-hidden="true" />
      {label}
    </>
  );
}

// Shared with the measuring row so measured and rendered widths match.
const TAB_CLASS =
  'flex items-center gap-2 whitespace-nowrap pt-3.5 pb-2.5 text-sm font-medium';
// Only admins have more than five tabs; shorter navbars have room to spread out.
const tabPadding = (itemCount: number) =>
  itemCount > 5
    ? 'px-4 xl:px-5 min-[90rem]:px-6'
    : 'px-4 lg:px-5 xl:px-8 min-[90rem]:px-10';
const FOCUS_CLASS =
  'focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-burgundy';

const tabBorder = (active: boolean) =>
  active
    ? 'border-b-4 border-burgundy text-burgundy'
    : 'border-b-4 border-transparent text-foreground';

export default function Navbar({
  role,
  userNsoId,
  games,
}: {
  role: Role;
  userNsoId?: string;
  games: GameWithNsos[];
}) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { nsoId, gameId } = useParams<{ nsoId?: string; gameId?: string }>();

  const game = gameId ?? String(games[0]?.id ?? '');
  // COC/Admin fall back to the first NSO taking part in the current game.
  // NSO users always use their own NSO, never another team's.
  const defaultNso = findGame(games, game)?.nsos[0]?.id ?? '';
  const pickedNso = nsoId ?? searchParams.get('nso');
  const nso = role === 'nso' ? (userNsoId ?? '') : (pickedNso ?? defaultNso);

  // Only show navigation items allowed for the current role.
  const items = navItems
    .filter((item) => item.roles.includes(role))
    .map(({ label, path, icon }) => {
      const { route, href } = tabRoute(path, {
        role,
        game,
        nso,
        picked: pickedNso,
      });
      return { label, path, icon, href, active: isActive(pathname, route) };
    });

  const itemCount = items.length;
  const tabClass = `${TAB_CLASS} ${tabPadding(itemCount)}`;
  const activeIndex = items.findIndex((item) => item.active);

  // Refs used to measure how much space each item needs.
  const containerRef = useRef<HTMLUListElement>(null);
  const itemRefs = useRef<(HTMLLIElement | null)[]>([]);
  const moreBtnMeasureRef = useRef<HTMLButtonElement>(null);

  const [visibleCount, setVisibleCount] = useState(itemCount);
  // Stays false until the first measurement, so the server-rendered (unmeasured)
  // navbar is never visible.
  const [measured, setMeasured] = useState(false);

  const routeKey = `${pathname}?${searchParams.toString()}`;
  const [menuOpen, setMenuOpen] = useState(false);
  const [lastRouteKey, setLastRouteKey] = useState(routeKey);

  // Close the menu whenever the route changes (link click, Back/Forward, etc.).
  // Setting state during render is React's recommended way to reset state when
  // a value changes, and it avoids an extra effect.
  if (lastRouteKey !== routeKey) {
    setLastRouteKey(routeKey);
    setMenuOpen(false);
  }

  // Work out how many items fit; the rest go into the three-dot menu.
  useLayoutEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const recalculate = () => {
      // Measured widths already include each item's divider border.
      const widths = Array.from(
        { length: itemCount },
        (_, i) => itemRefs.current[i]?.getBoundingClientRect().width ?? 0,
      );

      setVisibleCount(
        countVisibleItems({
          widths,
          available: container.clientWidth - BUFFER,
          moreWidth:
            moreBtnMeasureRef.current?.offsetWidth ?? FALLBACK_MORE_WIDTH,
          activeIndex,
        }),
      );
      setMeasured(true);
    };

    recalculate();

    // Also covers window resizes, since the container is fluid.
    const observer = new ResizeObserver(recalculate);
    observer.observe(container);
    return () => observer.disconnect();
  }, [itemCount, activeIndex]);

  // Close the three-dot menu on outside click or Escape.
  useEffect(() => {
    if (!menuOpen) return;

    const handleMouseDown = (event: MouseEvent) => {
      if (!(event.target as Element).closest('[data-more-menu]')) {
        setMenuOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMenuOpen(false);
    };

    document.addEventListener('mousedown', handleMouseDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleMouseDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [menuOpen]);

  // If the active tab would be hidden, move it into the last visible slot.
  const ordered = moveActiveIntoView(items, activeIndex, visibleCount);

  const shownItems = ordered.slice(0, visibleCount);
  const overflowItems = ordered.slice(visibleCount);
  const hasOverflow = overflowItems.length > 0;

  return (
    <nav
      aria-label="Main"
      className="relative border-b border-gray-200 bg-white lg:px-20"
    >
      {/* Hidden row used only to measure the natural width of each item. */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 invisible overflow-hidden"
      >
        <ul className="flex w-max">
          {items.map(({ label, path, icon }, index) => (
            <li
              key={path}
              ref={(element) => {
                itemRefs.current[index] = element;
              }}
              className="shrink-0"
            >
              <span className={tabClass}>
                <NavLabel icon={icon} label={label} />
              </span>
            </li>
          ))}

          <li className="shrink-0">
            <button
              ref={moreBtnMeasureRef}
              type="button"
              tabIndex={-1}
              className="flex h-full items-center justify-center px-4 py-3 text-sm font-medium"
            >
              &#8942;
            </button>
          </li>
        </ul>
      </div>

      {/* Actual navbar */}
      <ul
        ref={containerRef}
        className={`flex overflow-hidden ${measured ? '' : 'invisible'}`}
      >
        {shownItems.map(({ label, path, href, icon, active }) => (
          <li key={path} className="shrink-0 first:ml-auto last:mr-auto">
            <Link
              href={href}
              aria-current={active ? 'page' : undefined}
              className={`${tabClass} ${FOCUS_CLASS} hover:bg-gray-50 ${tabBorder(active)}`}
            >
              <NavLabel icon={icon} label={label} />
            </Link>
          </li>
        ))}

        {hasOverflow && (
          <li className="ml-auto shrink-0">
            <button
              data-more-menu
              type="button"
              onClick={() => setMenuOpen((open) => !open)}
              className={`flex h-full items-center justify-center px-4 py-3 text-sm font-medium text-gray-700 hover:bg-gray-50 ${FOCUS_CLASS}`}
              aria-expanded={menuOpen}
              aria-label="More navigation options"
            >
              &#8942;
            </button>
          </li>
        )}
      </ul>

      {/* Three-dot dropdown */}
      {menuOpen && hasOverflow && (
        <ul
          data-more-menu
          className="absolute right-0 top-full lg:right-20 z-20 min-w-45 divide-y divide-gray-200 border border-gray-200 bg-white shadow-lg"
        >
          {overflowItems.map(({ label, path, href, icon, active }) => (
            <li key={path}>
              <Link
                href={href}
                aria-current={active ? 'page' : undefined}
                onClick={() => setMenuOpen(false)}
                className={`${TAB_CLASS} px-4 ${FOCUS_CLASS} hover:bg-gray-50 ${tabBorder(active)}`}
              >
                <NavLabel icon={icon} label={label} />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </nav>
  );
}

//No Substantial AI generated code
'use client';

import { Suspense } from 'react';
import { usePathname } from 'next/navigation';
import GamesSelector from './GamesSelector';
import NsoSelector from './NsoSelector';
import { isAdminPath } from '@/lib/routing/Navigation';
import type { GameWithNsos, Role } from '@/lib/types';

// The header's Game and NSO selectors, hidden on admin pages
export default function HeaderSelectors({
  role,
  games,
}: {
  role: Role;
  games: GameWithNsos[];
}) {
  const pathname = usePathname();
  if (isAdminPath(pathname)) return null;

  return (
    <div className="order-last -ml-2 flex w-full items-center gap-1 lg:order-none lg:ml-3 lg:w-auto lg:border-l lg:border-white/30 lg:pl-5">
      <GamesSelector role={role} games={games} />
      {(role === 'coc' || role === 'admin') && (
        <>
          <span aria-hidden="true" className="text-white/50">
            /
          </span>
          <Suspense>
            <NsoSelector games={games} />
          </Suspense>
        </>
      )}
    </div>
  );
}

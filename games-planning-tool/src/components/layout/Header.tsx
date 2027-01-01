//More than 50% AI Generated
import Image from 'next/image';
import HeaderSelectors from './HeaderSelectors';
import DevUserToggle from './DevUserToggle';
import type { GameWithNsos } from '@/lib/types';
import type { SessionUser } from '@/server/auth/session';

const ROLE_LABELS = { admin: 'Admin', coc: 'COC', nso: 'NSO' } as const;

function initials(name: string) {
  return name
    .split(' ')
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();
}

export default function Header({
  user,
  games,
  devUsers,
}: {
  user: SessionUser;
  games: GameWithNsos[];
  devUsers: SessionUser[]; // temporary: remove with the toggle later
}) {
  const { role } = user;
  return (
    <header className="relative z-10 flex flex-wrap items-center gap-x-4 gap-y-3 bg-dark-maroon px-4 py-3 lg:pl-24">
      {/* On wide screens the badge hangs over the navbar, which leaves room for it. */}
      <Image
        src="/Team-Canada-logo.png"
        alt="team canada logo"
        width={51}
        height={80}
        className="h-11 w-auto lg:absolute lg:left-5.5 lg:top-3 lg:h-20"
      />
      <div className="min-w-0 flex-1 text-lg font-bold leading-tight text-white lg:flex-none">
        Games Planning Tool
      </div>
      <HeaderSelectors role={role} games={games} />
      <div className="ml-auto flex items-center gap-4">
        {/* temporary: remove the toggle once real authentication is implemented */}
        <DevUserToggle users={devUsers} currentUserId={user.id} />
        <div className="mr-2 hidden text-right text-sm leading-tight xl:block">
          <div className="font-bold text-white">{user.name}</div>
          <div className="text-xs text-white/75">{ROLE_LABELS[role]}</div>
        </div>
        <button
          title={user.name}
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white text-sm font-bold text-dark-maroon outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-dark-maroon"
        >
          {initials(user.name)}
        </button>
      </div>
    </header>
  );
}

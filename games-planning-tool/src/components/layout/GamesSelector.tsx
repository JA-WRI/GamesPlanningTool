//no substantial AI generated code
'use client';
import type { Game, Role } from '@/lib/types';
import { useRouter, useParams } from 'next/navigation';
import { findGame, gameSwitchHref } from '@/lib/routing/Navigation';

export default function GamesSelector({
  role,
  userNsoId,
  games,
}: {
  role: Role;
  userNsoId?: string;
  games: Game[];
}) {
  const router = useRouter();
  const params = useParams<{ gameId?: string }>();
  // Undefined on pages without a game, and when the URL's game doesn't exist.
  const current = findGame(games, params.gameId);

  function handleChange(newGameId: string) {
    router.push(gameSwitchHref(newGameId, role, userNsoId));
  }

  return (
    <select
      value={current?.id ?? ''}
      onChange={(e) => handleChange(e.target.value)}
      aria-label="Select game"
      className="rounded-full bg-white px-6 p-2 pr-5 text-xs font-semibold outline-none focus-visible:ring-2 focus-visible:ring-white/70 focus-visible:ring-offset-2 focus-visible:ring-offset-burgundy"
    >
      {!current && (
        <option value="" disabled>
          Select game
        </option>
      )}
      {games.map((game) => (
        <option key={game.id} value={game.id}>
          {game.name}
        </option>
      ))}
    </select>
  );
}

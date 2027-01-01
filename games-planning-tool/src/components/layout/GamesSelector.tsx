//no substantial AI generated code
'use client';
import type { Game, Role } from '@/lib/types';
import { useRouter, useParams } from 'next/navigation';
import { gameSwitchHref } from '@/lib/routing/Navigation';

export default function GamesSelector({
  role,
  games,
}: {
  role: Role;
  games: Game[];
}) {
  const router = useRouter();
  const params = useParams<{ gameId?: string; nsoId?: string }>();

  function handleChange(newGameId: string) {
    router.push(gameSwitchHref(newGameId, role, params.nsoId));
  }

  return (
    <select
      value={params.gameId ?? ''}
      onChange={(e) => handleChange(e.target.value)}
      aria-label="Select game"
      className="header-select"
    >
      {!params.gameId && (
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

//no substantial AI generated code
'use client';
import type { GameWithNsos } from '@/lib/types';
import {
  useRouter,
  useParams,
  usePathname,
  useSearchParams,
} from 'next/navigation';
import { findGame, nsoSwitchHref } from '@/lib/routing/Navigation';

export default function NsoSelector({ games }: { games: GameWithNsos[] }) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const params = useParams<{ gameId: string; nsoId?: string }>();

  // No game on the admin pages, or the URL's game doesn't exist
  const game = findGame(games, params.gameId);
  if (!game) return null;

  const urlNsoId = (params.nsoId ?? searchParams.get('nso'))?.toLowerCase();
  const selected = game.nsos.find((nso) => nso.id === urlNsoId)?.id ?? '';

  function handleChange(newNsoId: string) {
    router.push(
      nsoSwitchHref({
        pathname,
        gameId: params.gameId,
        nsoId: params.nsoId,
        newNso: newNsoId,
      }),
    );
  }

  return (
    <select
      value={selected}
      onChange={(e) => handleChange(e.target.value)}
      aria-label="Select NSO"
      className="rounded-full bg-white px-6 p-2 pr-5 text-xs font-semibold outline-none focus-visible:ring-2 focus-visible:ring-white/70 focus-visible:ring-offset-2 focus-visible:ring-offset-burgundy"
    >
      {!selected && (
        <option value="" disabled>
          Select NSO
        </option>
      )}
      {game.nsos.map((nso) => (
        <option key={nso.id} value={nso.id}>
          {nso.name}
        </option>
      ))}
    </select>
  );
}

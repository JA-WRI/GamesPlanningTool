// AI contribution: 50% or more generated (extracted from TeamJourneyClient.tsx)
'use client';

import { useState } from 'react';
import { saveTeamSize } from '@/features/team-size/actions/teamSizeActions';
import { saveMedalRows } from '@/features/team-size/actions/medalPotentialActions';
import { saveTeamJourneyMembers } from '@/features/team-journey/actions/teamJourneyActions';
import type { TeamSize } from '@/features/team-size/lib/teamSizeLogic';
import type {
  DisciplineBreakdown,
  MedalRow,
} from '@/features/team-size/lib/teamSizeGridLogic';
import type { TeamJourneyRow } from '@/features/team-journey/components/TeamJourneyTable/types';

export function useTeamJourneySaves(gameId: string, nsoId: string) {
  const [saveFailed, setSaveFailed] = useState(false);

  const handleSave = async <T extends { ok: boolean }>(
    save: () => Promise<T>,
  ): Promise<T> => {
    try {
      const result = await save();

      if (!result.ok) throw new Error('Save was rejected.');

      setSaveFailed(false);
      return result;
    } catch (error) {
      setSaveFailed(true);
      throw error;
    }
  };

  const saveToDb = async (
    teamSize: TeamSize,
    disciplines: DisciplineBreakdown,
  ): Promise<void> => {
    await handleSave(() => saveTeamSize(gameId, nsoId, teamSize, disciplines));
  };

  const saveMedals = async (rows: MedalRow[]): Promise<void> => {
    await handleSave(() => saveMedalRows(gameId, nsoId, rows));
  };

  const saveMembers = async (rows: TeamJourneyRow[]) => {
    const result = await saveTeamJourneyMembers(gameId, nsoId, rows);

    if (!result.ok) {
      throw new Error('Save was rejected.');
    }

    setSaveFailed(false);
    return result.rows;
  };

  return { saveFailed, saveToDb, saveMedals, saveMembers };
}

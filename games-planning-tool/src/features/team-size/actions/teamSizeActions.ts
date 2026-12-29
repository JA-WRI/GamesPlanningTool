// AI contribution: 50% or more AI-generated
'use server';

import {
  PlanningStepAccessError,
  savePlanningStep,
} from '@/server/queries/stepStatus';
import { runDraftSave } from '@/lib/db-helpers';
import type { TeamSize } from '../lib/teamSizeLogic';
import type { DisciplineBreakdown } from '../lib/teamSizeGridLogic';
import {
  disciplinesToDb,
  hasTeamSizeShape,
  isTeamSizeSavable,
  teamSizeToDb,
} from '../lib/teamSizeDbMapping';
import { toDbIds } from '@/lib/ids';

// saves one NSO team size for one game, creates the rows the first time and updates them after
export async function saveTeamSize(
  gameId: string,
  nsoId: string,
  teamSize: TeamSize,
  disciplines: DisciplineBreakdown,
): Promise<{ ok: boolean }> {
  const ids = toDbIds(gameId, nsoId);
  if (!ids) return { ok: false };

  try {
    const outcome = await runDraftSave(
      { ids, teamSize, disciplines },
      {
        validate: ({ teamSize: draft, disciplines: breakdown }) =>
          hasTeamSizeShape(draft, breakdown) &&
          isTeamSizeSavable(draft, breakdown),
        map: ({ teamSize: draft, disciplines: breakdown }) => ({
          estimate: teamSizeToDb(draft, breakdown),
          disciplines: disciplinesToDb(breakdown),
        }),
        // same path as the other planning steps: access check, save and status in one transaction
        persist: ({ estimate, disciplines: rows }, { ids: dbIds }) =>
          savePlanningStep(
            dbIds.gameId,
            dbIds.nsoId,
            'teamSize',
            async (tx) => {
              await tx.teamSizeEstimate.upsert({
                where: { nsoId_gameId: dbIds },
                create: { ...dbIds, ...estimate },
                update: estimate,
              });
              for (const row of rows) {
                await tx.disciplineBreakdown.upsert({
                  where: {
                    nsoId_gameId_discipline: {
                      ...dbIds,
                      discipline: row.discipline,
                    },
                  },
                  create: { ...dbIds, ...row },
                  update: row,
                });
              }
            },
          ),
      },
    );
    return { ok: outcome.ok };
  } catch (error) {
    // not allowed or not in this Game: same answer as before, db errors still throw
    if (error instanceof PlanningStepAccessError) return { ok: false };
    throw error;
  }
}

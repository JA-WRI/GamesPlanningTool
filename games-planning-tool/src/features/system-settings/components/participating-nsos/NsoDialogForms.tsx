// AI contribution: 100% AI-generated
import { Checkbox } from '@mui/material';
import type { Dispatch, SetStateAction } from 'react';
import type { ParticipatingNso, Season } from '../../participating-nsos-types';
import {
  MAX_NSO_NAME_LENGTH,
  MAX_NSO_SPORT_LENGTH,
  PARTICIPATING_NSO_SEASONS,
} from '../../participating-nsos-constants';
import { toggleSeason } from './useAddNsoDialog';
import type { AddNsoDialogState } from './useAddNsoDialog';

function SeasonCheckboxes({
  seasons,
  setSeasons,
}: {
  seasons: Season[];
  setSeasons: Dispatch<SetStateAction<Season[]>>;
}) {
  return (
    <div className="flex flex-wrap gap-4">
      {PARTICIPATING_NSO_SEASONS.map((season) => (
        <label key={season} className="flex items-center gap-2 text-sm">
          <Checkbox
            checked={seasons.includes(season)}
            onChange={(event) =>
              setSeasons((current) =>
                toggleSeason(current, season, event.target.checked),
              )
            }
            slotProps={{ input: { 'aria-label': `${season} season` } }}
          />
          {season}
        </label>
      ))}
    </div>
  );
}

function NsoIdentityFields({
  creation,
}: {
  creation: AddNsoDialogState['creation'];
}) {
  return (
    <>
      <label className="block text-sm">
        NSO name
        <input
          value={creation.name}
          onChange={(event) => creation.setName(event.target.value)}
          maxLength={MAX_NSO_NAME_LENGTH}
          required
          className="mt-1 w-full rounded-md border border-gray-300 px-3 py-2"
        />
      </label>
      <label className="block text-sm">
        Sport
        <input
          value={creation.sport}
          onChange={(event) => creation.setSport(event.target.value)}
          maxLength={MAX_NSO_SPORT_LENGTH}
          required
          className="mt-1 w-full rounded-md border border-gray-300 px-3 py-2"
        />
      </label>
    </>
  );
}

export function CreateNsoForm({
  creation,
}: {
  creation: AddNsoDialogState['creation'];
}) {
  return (
    <form
      id="create-nso-form"
      onSubmit={creation.submit}
      className="space-y-4 pt-2"
    >
      <NsoIdentityFields creation={creation} />
      <fieldset className="space-y-1">
        <legend className="text-sm font-medium">Season tags</legend>
        <SeasonCheckboxes
          seasons={creation.seasons}
          setSeasons={creation.setSeasons}
        />
      </fieldset>
      {creation.error && (
        <p role="alert" className="text-error text-sm">
          {creation.error}
        </p>
      )}
      <p className="text-muted text-sm">
        The NSO and its season tags will be saved when you save your changes.
      </p>
    </form>
  );
}

export function EditNsoSeasons({
  nso,
  editor,
}: {
  nso: ParticipatingNso;
  editor: AddNsoDialogState['editor'];
}) {
  return (
    <div className="space-y-4 pt-2">
      <p className="text-sm">
        Save Season Tags immediately saves classifications for {nso.name} across
        all Games. Discarding the Game membership draft will not undo these
        global changes.
      </p>
      <SeasonCheckboxes
        seasons={editor.seasons}
        setSeasons={editor.setSeasons}
      />
      {editor.error && (
        <p role="alert" className="text-error text-sm">
          {editor.error}
        </p>
      )}
    </div>
  );
}

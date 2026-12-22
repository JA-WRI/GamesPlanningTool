// AI contribution: 100% AI-generated
import { Button, Checkbox } from '@mui/material';
import SearchBar from '@/components/commons/SearchBar';
import type { ParticipatingNso } from '../../participating-nsos-types';
import { PARTICIPATING_NSO_SEASONS } from '../../participating-nsos-constants';
import { filterNsos } from '../../lib/participatingNsosLogic';
import NsoSeasonTags from './NsoSeasonTags';
import ReactivateNsoButton from './ReactivateNsoButton';
import type { AddNsoDialogProps, AddNsoDialogState } from './useAddNsoDialog';

type Selection = AddNsoDialogState['selection'];
type PanelProps = Pick<
  AddNsoDialogProps,
  'catalog' | 'selectable' | 'draft' | 'reactivationBlockedIds' | 'onReactivate'
> & {
  selection: Selection;
  onEdit: (nso: ParticipatingNso) => void;
  onCreate: () => void;
};

function SelectionControls({ selection }: { selection: Selection }) {
  return (
    <>
      <label className="block">
        <span className="sr-only">Search available NSOs by name or sport</span>
        <SearchBar
          value={selection.search}
          onChange={selection.setSearch}
          placeholder="Search by name or sport..."
          clearable
        />
      </label>
      <div className="flex flex-wrap gap-2">
        {PARTICIPATING_NSO_SEASONS.map((season) => (
          <Button
            key={season}
            size="small"
            onClick={() => selection.selectSeason(season)}
          >
            Select all {season}
          </Button>
        ))}
        <Button
          size="small"
          onClick={() => selection.setSelectedIds([])}
          disabled={selection.selectedIds.length === 0}
        >
          Clear selection
        </Button>
      </div>
      <div className="text-muted text-sm" aria-live="polite">
        {selection.selectedIds.length} selected
      </div>
    </>
  );
}

function NsoOptionDetails({
  nso,
  inDraft,
}: {
  nso: ParticipatingNso;
  inDraft: boolean;
}) {
  return (
    <div className="min-w-0">
      <p>{nso.name}</p>
      <p className="text-muted">{nso.sport}</p>
      <div className="mt-1">
        <NsoSeasonTags seasons={nso.seasons} />
      </div>
      {!nso.isActive && <p className="text-muted mt-1 text-xs">Inactive</p>}
      {inDraft && (
        <p className="text-muted mt-1 text-xs">Already participating</p>
      )}
    </div>
  );
}

type OptionProps = Pick<
  PanelProps,
  'selection' | 'reactivationBlockedIds' | 'onReactivate' | 'onEdit'
> & {
  nso: ParticipatingNso;
  canSelect: boolean;
  inDraft: boolean;
};

function NsoOption({
  nso,
  canSelect,
  inDraft,
  selection,
  reactivationBlockedIds,
  onReactivate,
  onEdit,
}: OptionProps) {
  return (
    <div className="grid grid-cols-[auto_1fr_auto] items-center gap-3 border-b border-black/10 px-4 py-3 text-sm hover:bg-black/5">
      <Checkbox
        checked={selection.selectedIds.includes(nso.id)}
        disabled={!canSelect}
        onChange={(event) =>
          selection.toggleSelection(nso.id, event.target.checked)
        }
        slotProps={{
          input: { 'aria-label': `Select ${nso.name}, ${nso.sport}` },
        }}
        size="small"
      />
      <NsoOptionDetails nso={nso} inDraft={inDraft} />
      <div className="flex flex-col items-end">
        {!nso.isActive && !reactivationBlockedIds.has(nso.id.toLowerCase()) && (
          <ReactivateNsoButton nso={nso} onReactivate={onReactivate} />
        )}
        <Button
          size="small"
          onClick={() => onEdit(nso)}
          aria-label={`Edit season tags for ${nso.name}`}
        >
          Edit tags
        </Button>
      </div>
    </div>
  );
}

export default function NsoSelectionPanel(props: PanelProps) {
  const options = filterNsos(props.catalog, props.selection.search);
  const draftIds = new Set(props.draft.map((nso) => nso.id.toLowerCase()));
  const selectableIds = new Set(
    props.selectable.map((nso) => nso.id.toLowerCase()),
  );
  return (
    <div className="space-y-4 pt-2">
      <SelectionControls selection={props.selection} />
      <div className="max-h-64 overflow-auto rounded-md border border-black/15">
        {options.map((nso) => (
          <NsoOption
            key={nso.id}
            nso={nso}
            canSelect={selectableIds.has(nso.id.toLowerCase())}
            inDraft={draftIds.has(nso.id.toLowerCase())}
            selection={props.selection}
            reactivationBlockedIds={props.reactivationBlockedIds}
            onReactivate={props.onReactivate}
            onEdit={props.onEdit}
          />
        ))}
        {options.length === 0 && (
          <p className="text-muted p-4 text-sm">No NSOs match your search.</p>
        )}
      </div>
      <button
        type="button"
        onClick={props.onCreate}
        className="text-burgundy text-sm font-medium underline"
      >
        Create new NSO
      </button>
    </div>
  );
}

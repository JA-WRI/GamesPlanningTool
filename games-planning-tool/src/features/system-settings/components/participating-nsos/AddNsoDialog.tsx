// AI contribution: over 50% AI-generated
'use client';

import {
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
} from '@mui/material';
import { CreateNsoForm, EditNsoSeasons } from './NsoDialogForms';
import NsoSelectionPanel from './NsoSelectionPanel';
import { useAddNsoDialog } from './useAddNsoDialog';
import type { AddNsoDialogProps, AddNsoDialogState } from './useAddNsoDialog';

function NsoDialogActions({ state }: { state: AddNsoDialogState }) {
  const { editor, creation, selection, close, confirmSelection } = state;
  if (editor.editingNso) {
    return (
      <>
        <Button onClick={editor.cancel} disabled={editor.isSaving}>
          Cancel
        </Button>
        <Button onClick={() => void editor.save()} disabled={editor.isSaving}>
          Save Season Tags
        </Button>
      </>
    );
  }
  if (creation.creating) {
    return (
      <>
        <Button onClick={creation.reset}>Back</Button>
        <Button type="submit" form="create-nso-form">
          Add to draft
        </Button>
      </>
    );
  }
  return (
    <>
      <Button onClick={close}>Cancel</Button>
      <Button
        onClick={confirmSelection}
        disabled={selection.selectedIds.length === 0}
      >
        Add {selection.selectedIds.length} to draft
      </Button>
    </>
  );
}

function NsoDialogContent({
  state,
  props,
}: {
  state: AddNsoDialogState;
  props: AddNsoDialogProps;
}) {
  if (state.editor.editingNso) {
    return (
      <EditNsoSeasons nso={state.editor.editingNso} editor={state.editor} />
    );
  }
  if (state.creation.creating)
    return <CreateNsoForm creation={state.creation} />;
  return (
    <NsoSelectionPanel
      catalog={props.catalog}
      selectable={props.selectable}
      draft={props.draft}
      reactivationBlockedIds={props.reactivationBlockedIds}
      onReactivate={props.onReactivate}
      selection={state.selection}
      onEdit={state.editor.openEditor}
      onCreate={() => {
        state.creation.setCreating(true);
        state.creation.setError('');
      }}
    />
  );
}

export default function AddNsoDialog(props: AddNsoDialogProps) {
  const state = useAddNsoDialog(props);
  return (
    <Dialog
      open={props.open}
      onClose={state.close}
      fullWidth
      maxWidth="sm"
      aria-labelledby="add-nso-title"
    >
      <DialogTitle id="add-nso-title">
        {state.editor.editingNso ? 'Edit NSO Season Tags' : 'Add NSO to Game'}
      </DialogTitle>
      <DialogContent>
        <NsoDialogContent state={state} props={props} />
      </DialogContent>
      <DialogActions>
        <NsoDialogActions state={state} />
      </DialogActions>
    </Dialog>
  );
}

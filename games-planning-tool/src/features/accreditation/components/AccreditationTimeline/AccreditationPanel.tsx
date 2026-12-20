// AI contribution: 50% or more AI-generated.
'use client';

import { typeStyles, type TimelineData } from '../../lib/timelineLogic';
import DeleteConfirmDialog from './DeleteConfirmDialog';
import PanelContent from './PanelContent';
import { useAccreditationActions } from './useAccreditationActions';
import {
  useAccreditationForm,
  type EditingPeriod,
} from './useAccreditationForm';

type AccreditationPanelProps = {
  gameId: string;
  nsoId: string;
  timeline: TimelineData;
  editing: EditingPeriod;
  onClose: () => void;
  onSaved: () => void;
};

export default function AccreditationPanel({
  gameId,
  nsoId,
  timeline,
  editing,
  onClose,
  onSaved,
}: AccreditationPanelProps) {
  const form = useAccreditationForm(editing, timeline);
  const actions = useAccreditationActions({
    gameId,
    nsoId,
    editing,
    values: form.values,
    ready: form.ready,
    onClose,
    onSaved,
  });
  const types = typeStyles(timeline.types);

  return (
    <div className="fixed inset-0 z-50 bg-black/40">
      <button
        type="button"
        aria-label="Close panel"
        disabled={actions.pending}
        onClick={onClose}
        className="absolute inset-0 cursor-default disabled:cursor-default"
      />
      <PanelContent
        timeline={timeline}
        editing={editing}
        form={form}
        actions={actions}
        types={types}
        onClose={onClose}
      />
      {editing && (
        <DeleteConfirmDialog
          open={actions.confirming}
          pending={actions.pending}
          onCancel={() => actions.setConfirming(false)}
          onConfirm={actions.confirmDelete}
        />
      )}
    </div>
  );
}

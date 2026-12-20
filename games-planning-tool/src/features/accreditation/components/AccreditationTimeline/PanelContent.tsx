// AI contribution: 50% or more AI-generated.
'use client';

import type { TimelineData } from '../../lib/timelineLogic';
import AccreditationForm from './AccreditationForm';
import ExistingPeriods from './ExistingPeriods';
import type { useAccreditationActions } from './useAccreditationActions';
import type {
  useAccreditationForm,
  EditingPeriod,
} from './useAccreditationForm';
import { usePanelFocus } from './usePanelFocus';

type PanelContentProps = {
  timeline: TimelineData;
  editing: EditingPeriod;
  form: ReturnType<typeof useAccreditationForm>;
  actions: ReturnType<typeof useAccreditationActions>;
  types: Record<number, { name: string; color: string }>;
  onClose: () => void;
};

export default function PanelContent({
  timeline,
  editing,
  form,
  actions,
  types,
  onClose,
}: PanelContentProps) {
  const { panelRef, onKeyDown } = usePanelFocus(onClose, actions.pending);

  return (
    <aside
      ref={panelRef}
      role="dialog"
      aria-modal="true"
      aria-labelledby="accreditation-panel-title"
      tabIndex={-1}
      onKeyDown={onKeyDown}
      className="absolute right-0 top-0 flex h-full w-full max-w-md flex-col gap-4 overflow-y-auto bg-white p-6 shadow-2xl"
    >
      <h2
        id="accreditation-panel-title"
        className="text-lg font-semibold text-foreground"
      >
        {editing ? 'Edit Accreditation' : '+ Add Accreditation'}
      </h2>
      <AccreditationForm
        timeline={timeline}
        editing={editing !== null}
        form={form}
        actions={actions}
        types={types}
        onClose={onClose}
      />
      <section className="flex flex-col gap-2">
        <h3 className="text-xs font-semibold uppercase tracking-wide text-muted">
          {form.member ? `${form.member.name}'s periods` : 'Periods'}
        </h3>
        <ExistingPeriods
          timeline={timeline}
          types={types}
          periods={form.member?.periods ?? []}
          editingId={editing?.period.id}
        />
      </section>
    </aside>
  );
}

'use client';

import { useState } from 'react';
import SettingsSectionCard from '@/components/system-settings/SettingsSectionCard';
import type { EstimatedCostInput } from '@/lib/types';
import { saveEstimatedCosts } from '../../actions/saveEstimatedCosts';
import EstimatedCostsTable, {
  costErrors,
  type CostRow,
} from './EstimatedCostsTable';

const blankFields = { name: '', amountCad: '', unitOfMeasure: '', notes: '' };

type Props = { gameId: number; initialRows: EstimatedCostInput[] };

function toRows(items: EstimatedCostInput[]): CostRow[] {
  return items.map(({ id, name, unitOfMeasure, notes, amountCad }) => ({
    id,
    key: String(id),
    name,
    amountCad: amountCad.toFixed(2),
    unitOfMeasure,
    notes: notes ?? '',
  }));
}

function toInput({
  id,
  name,
  amountCad,
  unitOfMeasure,
  notes,
}: CostRow): EstimatedCostInput {
  return { id, name, amountCad: Number(amountCad), unitOfMeasure, notes };
}

function useCosts({ gameId, initialRows }: Props) {
  const [saved, setSaved] = useState(() => toRows(initialRows));
  const [draft, setDraft] = useState<CostRow[] | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const rows = draft ?? saved;
  const dirty =
    draft !== null && JSON.stringify(rows) !== JSON.stringify(saved);
  const errorCount = draft
    ? rows.reduce(
        (count, row) =>
          count + Object.values(costErrors(row)).filter(Boolean).length,
        0,
      )
    : 0;

  function change(next: CostRow[] | null) {
    setDraft(next);
    setError('');
  }

  async function save() {
    if (!dirty || saving || errorCount) return;
    setSaving(true);
    setError('');
    try {
      const result = await saveEstimatedCosts(gameId, rows.map(toInput));
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setSaved(toRows(result.rows));
      change(null);
    } catch {
      setError('Could not save estimated costs. Please try again.');
    } finally {
      setSaving(false);
    }
  }
  return {
    rows,
    editing: draft !== null,
    dirty,
    saving,
    error,
    errorCount,
    change,
    save,
  };
}

function EditToolbar({
  dirty,
  editing,
  onToggle,
}: {
  dirty: boolean;
  editing: boolean;
  onToggle: () => void;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <p className="text-muted text-sm">
        These CAD rates apply to all NSOs in this Game.
      </p>

      <button
        type="button"
        className="rounded-md border px-4 py-2 text-sm font-medium hover:bg-black/5"
        disabled={dirty}
        onClick={onToggle}
      >
        {dirty ? 'Editing' : editing ? 'Exit edit mode' : 'Edit'}
      </button>
    </div>
  );
}

export default function EstimatedCostsForm(props: Props) {
  const { rows, editing, dirty, saving, error, errorCount, change, save } =
    useCosts(props);
  function add() {
    change([...rows, { key: crypto.randomUUID(), ...blankFields }]);
  }
  return (
    <SettingsSectionCard
      title="Estimated Costs"
      isDirty={dirty}
      errorCount={errorCount}
      isSaving={saving}
      onSave={save}
      onCancel={() => change(null)}
    >
      <div className="space-y-4">
        <EditToolbar
          dirty={dirty}
          editing={editing}
          onToggle={() => change(editing ? null : rows)}
        />
        {error && (
          <p role="alert" className="text-error text-sm">
            {error}
          </p>
        )}
        <EstimatedCostsTable
          rows={rows}
          editing={editing}
          disabled={saving}
          onChange={change}
        />
        {editing && (
          <button
            type="button"
            disabled={saving}
            onClick={add}
            className="rounded-md border px-4 py-2 text-sm font-medium hover:bg-black/5 disabled:opacity-50"
          >
            + Add cost item
          </button>
        )}
      </div>
    </SettingsSectionCard>
  );
}

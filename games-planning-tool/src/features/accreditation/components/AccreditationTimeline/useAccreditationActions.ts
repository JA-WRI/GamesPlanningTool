// AI contribution: 50% or more AI-generated.
'use client';

import { useState, useTransition, type FormEvent } from 'react';
import {
  createAccreditationPeriod,
  deleteAccreditationPeriod,
  updateAccreditationPeriod,
  type PeriodResult,
} from '../../actions/accreditationPeriodActions';
import type { EditingPeriod, FormValues } from './useAccreditationForm';

type Args = {
  gameId: string;
  nsoId: string;
  editing: EditingPeriod;
  values: FormValues;
  ready: boolean;
  onClose: () => void;
  onSaved: () => void;
};

function toInput(values: FormValues) {
  return {
    gameMemberId: values.memberId,
    propertyId: values.propertyId,
    accreditationTypeId: Number(values.accreditationTypeId),
    startDate: values.startDate,
    endDate: values.endDate,
    status: values.status,
  };
}

export function useAccreditationActions({
  gameId,
  nsoId,
  editing,
  values,
  ready,
  onClose,
  onSaved,
}: Args) {
  const [error, setError] = useState<string | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [pending, startTransition] = useTransition();

  const run = (save: () => Promise<PeriodResult>) => {
    startTransition(async () => {
      try {
        const result = await save();
        if (!result.ok) {
          setError(result.error ?? 'The period could not be saved.');
          return;
        }
        onSaved();
        onClose();
      } catch {
        setError('The change could not be saved. Please try again.');
      }
    });
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!ready) return;
    const input = toInput(values);
    run(() =>
      editing
        ? updateAccreditationPeriod(gameId, nsoId, editing.period.id, input)
        : createAccreditationPeriod(gameId, nsoId, input),
    );
  };

  const confirmDelete = () => {
    setConfirming(false);
    if (!editing) return;
    run(() => deleteAccreditationPeriod(gameId, nsoId, editing.period.id));
  };

  return { error, pending, confirming, setConfirming, submit, confirmDelete };
}

// AI contribution: 100% AI-generated
'use client';

import { useState } from 'react';
import {
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
} from '@mui/material';
import type { ParticipatingNso } from '../../participating-nsos-types';

function ReactivationConfirmation({
  name,
  open,
  saving,
  error,
  onClose,
  onConfirm,
}: {
  name: string;
  open: boolean;
  saving: boolean;
  error: string;
  onClose: () => void;
  onConfirm: () => void;
}) {
  return (
    <Dialog
      open={open}
      onClose={onClose}
      aria-labelledby="reactivate-nso-title"
    >
      <DialogTitle id="reactivate-nso-title">Reactivate {name}?</DialogTitle>
      <DialogContent>
        <p>
          Reactivation applies globally across all Games and is saved
          immediately. Discarding the Game membership draft will not undo it.
          This does not add the NSO to this Game.
        </p>
        {error && (
          <p role="alert" className="text-error text-sm">
            {error}
          </p>
        )}
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose} disabled={saving}>
          Cancel
        </Button>
        <Button onClick={onConfirm} disabled={saving}>
          Reactivate NSO
        </Button>
      </DialogActions>
    </Dialog>
  );
}

export default function ReactivateNsoButton({
  nso,
  onReactivate,
}: {
  nso: ParticipatingNso;
  onReactivate: (
    id: string,
  ) => Promise<{ ok: true } | { ok: false; error: string }>;
}) {
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  function close() {
    if (saving) return;
    setOpen(false);
    setError('');
  }

  async function confirm() {
    setSaving(true);
    setError('');
    try {
      const result = await onReactivate(nso.id);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setOpen(false);
    } catch (saveError) {
      console.error('Failed to reactivate NSO:', saveError);
      setError('Could not reactivate this NSO. Please try again.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <Button
        size="small"
        onClick={() => setOpen(true)}
        aria-label={`Reactivate ${nso.name}`}
      >
        Reactivate
      </Button>
      <ReactivationConfirmation
        name={nso.name}
        open={open}
        saving={saving}
        error={error}
        onClose={close}
        onConfirm={() => void confirm()}
      />
    </>
  );
}

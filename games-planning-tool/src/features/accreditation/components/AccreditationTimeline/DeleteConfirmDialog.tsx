// AI contribution: 50% or more AI-generated.
'use client';

import {
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
} from '@mui/material';

type DeleteConfirmDialogProps = {
  open: boolean;
  pending: boolean;
  onCancel: () => void;
  onConfirm: () => void;
};

export default function DeleteConfirmDialog({
  open,
  pending,
  onCancel,
  onConfirm,
}: DeleteConfirmDialogProps) {
  return (
    <Dialog
      open={open}
      onClose={() => {
        if (!pending) onCancel();
      }}
      aria-labelledby="delete-accreditation-title"
    >
      <DialogTitle id="delete-accreditation-title" sx={{ fontWeight: 600 }}>
        Delete this accreditation?
      </DialogTitle>
      <DialogContent>
        <DialogContentText>
          This accreditation period will be permanently deleted. This action
          cannot be undone.
        </DialogContentText>
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2 }}>
        <Button
          onClick={onCancel}
          disabled={pending}
          variant="outlined"
          sx={{
            textTransform: 'none',
            color: 'var(--color-foreground, #2b2428)',
            borderColor: 'var(--color-muted, #6f666b)',
          }}
        >
          Cancel
        </Button>
        <Button
          onClick={onConfirm}
          disabled={pending}
          variant="contained"
          sx={{
            textTransform: 'none',
            backgroundColor: 'var(--color-error, #8a181a)',
            '&:hover': {
              backgroundColor: 'var(--color-terracotta, #8c2d2e)',
            },
          }}
        >
          Delete
        </Button>
      </DialogActions>
    </Dialog>
  );
}

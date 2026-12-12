// No Substantial AI Contribution
import {
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
} from '@mui/material';
import type { NsoDraftRow } from '../../participating-nsos-types';

export default function RemovalWarningDialog({
  nso,
  gameName,
  onClose,
}: {
  nso: NsoDraftRow | null;
  gameName: string;
  onClose: () => void;
}) {
  return (
    <Dialog
      open={nso !== null}
      onClose={onClose}
      aria-labelledby="cannot-remove-nso"
    >
      <DialogTitle id="cannot-remove-nso">Cannot Remove NSO</DialogTitle>
      <DialogContent>
        {nso?.name} could not be removed from {gameName} because it already has
        planning data for this Game.
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Close</Button>
      </DialogActions>
    </Dialog>
  );
}

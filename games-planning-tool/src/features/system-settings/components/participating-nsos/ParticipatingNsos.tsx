// AI contribution: under 50% AI-generated
'use client';

import { useState } from 'react';
import SearchBar from '@/components/commons/SearchBar';
import SettingsSectionCard from '@/components/system-settings/SettingsSectionCard';
import type {
  ParticipatingNso,
  ParticipatingNsosDraft,
} from '../../participating-nsos-types';
import AddNsoDialog from './AddNsoDialog';
import NsoTable from './NsoTable';
import NsoToolbar from './NsoToolbar';
import { filterNsos } from '../../lib/participatingNsosLogic';
import RemovalWarningDialog from './RemovalWarningDialog';
import { useParticipatingNsos } from '../../hooks/useParticipatingNsos';

type NsoState = ReturnType<typeof useParticipatingNsos>;

function NsoNotices({ nsos, canEdit }: { nsos: NsoState; canEdit: boolean }) {
  return (
    <>
      {nsos.error && (
        <p role="alert" className="text-error text-sm">
          {nsos.error}
        </p>
      )}
      {nsos.draftIssue && (
        <p role="alert" className="text-error text-sm">
          {nsos.draftIssue === 'unsupported'
            ? 'This draft uses an unsupported version.'
            : 'This draft is malformed and cannot be restored.'}{' '}
          It has been preserved. To edit this section, choose Discard Draft;
          this permanently removes the draft.
        </p>
      )}
      {nsos.conflict && (
        <p role="alert" className="text-error text-sm">
          Participating NSOs or statuses changed since this draft was started.
          Your draft is preserved. To use the latest data, choose Discard Draft
          and then reload this page; this discards all pending changes.
        </p>
      )}
      {canEdit && (
        <p className="text-muted text-sm">
          NSO status changes apply across all Games and are saved when you click
          Save Changes. Deactivating an NSO prevents its users from accessing
          their associated Games. Save new memberships before changing their
          status.
        </p>
      )}
    </>
  );
}

function NsoDialogs({ nsos, gameName }: { nsos: NsoState; gameName: string }) {
  return (
    <>
      {nsos.isAddOpen && (
        <AddNsoDialog
          open
          catalog={nsos.nsoCatalog}
          selectable={nsos.selectableNsos}
          draft={nsos.draftRows}
          reactivationBlockedIds={nsos.reactivationBlockedIds}
          onClose={() => nsos.setIsAddOpen(false)}
          onSelect={nsos.addNsos}
          onCreate={nsos.createNso}
          onUpdateSeasons={nsos.updateSeasonTags}
          onReactivate={nsos.reactivateCatalogNso}
        />
      )}
      <RemovalWarningDialog
        nso={nsos.blockedNso}
        gameName={gameName}
        onClose={nsos.closeBlockedDialog}
      />
    </>
  );
}

function NsoContent({ nsos }: { nsos: NsoState }) {
  const [search, setSearch] = useState('');
  const canEdit = nsos.viewMode === 'edit';
  const isLocked = nsos.isBusy || nsos.requiresReload;
  return (
    <div className="space-y-4">
      <label className="block max-w-lg">
        <span className="sr-only">Search NSOs by name or sport</span>
        <SearchBar
          value={search}
          onChange={setSearch}
          placeholder="Search by name or sport..."
          clearable
        />
      </label>
      <NsoNotices nsos={nsos} canEdit={canEdit} />
      <NsoTable
        nsos={filterNsos(nsos.draftRows, search)}
        hasParticipants={nsos.draftRows.length > 0}
        canEdit={canEdit}
        isBusy={isLocked}
        baselineIds={new Set(nsos.draftBaseline.map((nso) => nso.id))}
        onChangeStatus={nsos.changeStatus}
        onRemove={nsos.removeNso}
      />
      {canEdit && (
        <button
          type="button"
          disabled={isLocked}
          onClick={() => nsos.setIsAddOpen(true)}
          className="rounded-md bg-burgundy px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
        >
          + Add NSO
        </button>
      )}
    </div>
  );
}

export default function ParticipatingNsos({
  gameId,
  gameName,
  initialNsos,
  initialNsoCatalog,
  initialDraft,
  initialDraftIssue,
  draftKey,
}: {
  gameId: number;
  gameName: string;
  initialNsos: ParticipatingNso[];
  initialNsoCatalog: ParticipatingNso[];
  initialDraft: ParticipatingNsosDraft | null;
  initialDraftIssue?: 'malformed' | 'unsupported' | null;
  draftKey: string;
}) {
  const nsos = useParticipatingNsos({
    gameId,
    initialNsos,
    initialNsoCatalog,
    initialDraft,
    initialDraftIssue,
    draftKey,
  });
  const isLocked = nsos.isBusy || nsos.requiresReload;

  return (
    <SettingsSectionCard
      title="Participating NSOs"
      showFooter={false}
      headerActions={
        <NsoToolbar
          viewMode={nsos.viewMode}
          onChangeMode={nsos.setViewMode}
          onDiscard={nsos.discardDraft}
          onSave={nsos.save}
          isDirty={nsos.isDirty && !nsos.conflict}
          isBusy={isLocked}
          isEditDisabled={nsos.draftIssue !== null}
          hasDraft={nsos.hasDraft}
          statusMessage={nsos.statusMessage}
        />
      }
    >
      <NsoContent nsos={nsos} />
      <NsoDialogs nsos={nsos} gameName={gameName} />
    </SettingsSectionCard>
  );
}

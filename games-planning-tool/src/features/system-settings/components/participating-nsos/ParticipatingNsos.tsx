// AI contribution: under 50% AI-generated
'use client';

import { useState } from 'react';
import SearchBar from '@/components/commons/SearchBar';
import SettingsSectionCard from '@/components/system-settings/SettingsSectionCard';

type Nso = {
  id: string;
  name: string;
  sport: string;
  isActive: boolean;
};

function copyNsos(nsos: Nso[]) {
  return nsos.map((nso) => ({ ...nso }));
}

function sameNsos(left: Nso[], right: Nso[]) {
  return (
    left.length === right.length &&
    left.every((nso, index) => {
      const saved = right[index];
      return (
        nso.id === saved.id &&
        nso.name === saved.name &&
        nso.sport === saved.sport &&
        nso.isActive === saved.isActive
      );
    })
  );
}

export default function ParticipatingNsos({
  initialNsos,
}: {
  initialNsos: Nso[];
}) {
  const [savedNsos] = useState(initialNsos);
  const [draftNsos, setDraftNsos] = useState(() => copyNsos(initialNsos));
  const [isEditing, setIsEditing] = useState(false);
  const [isPreview, setIsPreview] = useState(false);
  const [search, setSearch] = useState('');
  const isDirty = !sameNsos(draftNsos, savedNsos);
  const query = search.trim().toLowerCase();
  const currentNsos = isEditing ? draftNsos : savedNsos;
  const visibleNsos = currentNsos.filter(
    (nso) =>
      nso.name.toLowerCase().includes(query) ||
      nso.sport.toLowerCase().includes(query),
  );

  function discardDraft() {
    setDraftNsos(copyNsos(savedNsos));
    setIsEditing(false);
    setIsPreview(false);
  }

  return (
    <SettingsSectionCard
      title="Participating NSOs"
      isDirty={isDirty}
      onCancel={discardDraft}
      showFooter={false}
      headerActions={
        <NsoActions
          isEditing={isEditing}
          isPreview={isPreview}
          onEdit={() => setIsEditing(true)}
          onPreview={setIsPreview}
          onDiscard={discardDraft}
        />
      }
    >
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
        <NsoTable nsos={visibleNsos} hasParticipants={currentNsos.length > 0} />
      </div>
    </SettingsSectionCard>
  );
}

function NsoActions({
  isEditing,
  isPreview,
  onEdit,
  onPreview,
  onDiscard,
}: {
  isEditing: boolean;
  isPreview: boolean;
  onEdit: () => void;
  onPreview: (preview: boolean) => void;
  onDiscard: () => void;
}) {
  const buttonClass =
    'rounded-md px-4 py-2 text-sm font-medium transition-colors';

  return isEditing ? (
    <div className="flex flex-wrap items-center gap-2">
      <button
        type="button"
        onClick={onDiscard}
        className={`${buttonClass} border border-gray-300 hover:bg-gray-50`}
      >
        Discard Draft
      </button>
      <div className="flex rounded-full bg-gray-100 p-1">
        {[false, true].map((preview) => (
          <button
            key={String(preview)}
            type="button"
            aria-pressed={isPreview === preview}
            onClick={() => onPreview(preview)}
            className={`${buttonClass} ${isPreview === preview ? 'bg-burgundy text-white' : 'text-gray-700'}`}
          >
            {preview ? 'Preview' : 'Edit View'}
          </button>
        ))}
      </div>
      <button
        type="button"
        disabled
        className={`${buttonClass} bg-burgundy text-white disabled:cursor-not-allowed disabled:opacity-50`}
      >
        Save Changes
      </button>
    </div>
  ) : (
    <button
      type="button"
      onClick={onEdit}
      className={`${buttonClass} bg-gray-200 text-gray-700 hover:bg-gray-300`}
    >
      Edit
    </button>
  );
}

function NsoTable({
  nsos,
  hasParticipants,
}: {
  nsos: Nso[];
  hasParticipants: boolean;
}) {
  return (
    <div className="overflow-x-auto rounded-md border border-black/15">
      <table className="w-full text-left text-sm">
        <thead className="bg-black/5">
          <tr>
            <th scope="col" className="px-4 py-3">
              NSO Name
            </th>
            <th scope="col" className="px-4 py-3">
              Sport
            </th>
            <th scope="col" className="px-4 py-3">
              Status
            </th>
          </tr>
        </thead>
        <tbody>
          {nsos.map((nso) => (
            <tr key={nso.id} className="border-t border-black/15">
              <td className="px-4 py-3">{nso.name}</td>
              <td className="px-4 py-3">{nso.sport}</td>
              <td className="px-4 py-3">
                <span
                  className={`inline-block rounded px-3 py-1 text-xs ${nso.isActive ? 'bg-green-100 text-green-800' : 'bg-gray-200 text-gray-600'}`}
                >
                  {nso.isActive ? 'Active' : 'Inactive'}
                </span>
              </td>
            </tr>
          ))}
          {nsos.length === 0 && (
            <tr>
              <td colSpan={3} className="text-muted px-4 py-6 text-center">
                {hasParticipants
                  ? 'No NSOs match your search.'
                  : 'No NSOs participate in this Game yet.'}
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}

// AI Contribution: above 50% AI-Generated
import { Pencil, Trash2 } from 'lucide-react';
import type { NsoDraftRow } from '../../participating-nsos-types';
import NsoSeasonTags from './NsoSeasonTags';

type NsoRowProps = {
  nso: NsoDraftRow;
  canEdit: boolean;
  isBusy: boolean;
  baselineIds: Set<string>;
  onChangeStatus: (nso: NsoDraftRow) => void;
  onRemove: (nso: NsoDraftRow) => void;
};

function NsoTableHeader({ canEdit }: { canEdit: boolean }) {
  return (
    <thead className="bg-black/5">
      <tr>
        <th scope="col" className="px-4 py-3">
          NSO Name
        </th>
        <th scope="col" className="px-4 py-3">
          Sport
        </th>
        <th scope="col" className="px-4 py-3">
          Seasons
        </th>
        <th scope="col" className="px-4 py-3">
          Status
        </th>
        {canEdit && (
          <th scope="col" className="px-4 py-3">
            Actions
          </th>
        )}
      </tr>
    </thead>
  );
}

function NsoRow({
  nso,
  canEdit,
  isBusy,
  baselineIds,
  onChangeStatus,
  onRemove,
}: NsoRowProps) {
  return (
    <tr className="border-t border-black/15">
      <td className="px-4 py-3">{nso.name}</td>
      <td className="px-4 py-3">{nso.sport}</td>
      <td className="px-4 py-3">
        <NsoSeasonTags seasons={nso.seasons} />
      </td>
      <td className="px-4 py-3">
        <span
          className={`inline-block rounded px-3 py-1 text-xs ${nso.isActive ? 'bg-green-100 text-green-800' : 'bg-gray-200 text-gray-600'}`}
        >
          {nso.isActive ? 'Active' : 'Inactive'}
        </span>
        {canEdit && (
          <button
            type="button"
            disabled={isBusy || !baselineIds.has(nso.id)}
            onClick={() => onChangeStatus(nso)}
            aria-label={`Change status of ${nso.name} (currently ${nso.isActive ? 'Active' : 'Inactive'})`}
            title={
              baselineIds.has(nso.id)
                ? 'Change status across all Games'
                : 'Save this membership before changing its status'
            }
            className="ml-2 text-gray-600 disabled:opacity-50"
          >
            <Pencil size={16} aria-hidden />
          </button>
        )}
      </td>
      {canEdit && (
        <td className="px-4 py-3">
          <button
            type="button"
            disabled={isBusy}
            onClick={() => onRemove(nso)}
            aria-label={`Remove ${nso.name}`}
            className="text-error disabled:opacity-50"
          >
            <Trash2 size={18} aria-hidden />
          </button>
        </td>
      )}
    </tr>
  );
}

export default function NsoTable({
  nsos,
  hasParticipants,
  canEdit,
  isBusy,
  baselineIds,
  onChangeStatus,
  onRemove,
}: {
  nsos: NsoDraftRow[];
  hasParticipants: boolean;
  canEdit: boolean;
  isBusy: boolean;
  baselineIds: Set<string>;
  onChangeStatus: (nso: NsoDraftRow) => void;
  onRemove: (nso: NsoDraftRow) => void;
}) {
  return (
    <div className="overflow-x-auto rounded-md border border-black/15">
      <table className="w-full text-left text-sm">
        <NsoTableHeader canEdit={canEdit} />
        <tbody>
          {nsos.map((nso) => (
            <NsoRow
              key={nso.id}
              {...{
                nso,
                canEdit,
                isBusy,
                baselineIds,
                onChangeStatus,
                onRemove,
              }}
            />
          ))}
          {nsos.length === 0 && (
            <tr>
              <td
                colSpan={canEdit ? 5 : 4}
                className="text-muted px-4 py-6 text-center"
              >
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

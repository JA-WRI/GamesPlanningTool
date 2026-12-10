// AI Contribution: above 50% AI-Generated
import { Trash2 } from 'lucide-react';
import type { NsoViewMode } from '../../participating-nsos-types';

export default function NsoToolbar({
  viewMode,
  onChangeMode,
  onDiscard,
  onSave,
  isDirty,
  isBusy,
  isEditDisabled,
  hasDraft,
  statusMessage,
}: {
  viewMode: NsoViewMode;
  onChangeMode: (mode: NsoViewMode) => void;
  onDiscard: () => void;
  onSave: () => void;
  isDirty: boolean;
  isBusy: boolean;
  isEditDisabled: boolean;
  hasDraft: boolean;
  statusMessage?: string;
}) {
  const buttonClass =
    'rounded-md px-4 py-2 text-sm font-medium transition-colors';

  return (
    <div className="flex flex-col items-end gap-1">
      <div className="flex flex-wrap items-center gap-2">
        {viewMode !== 'view' ? (
          <>
            <button
              type="button"
              onClick={onDiscard}
              disabled={isBusy}
              className={`${buttonClass} border border-gray-300 hover:bg-gray-50`}
            >
              Discard Draft
            </button>
            <div className="flex rounded-full bg-gray-100 p-1">
              {(['edit', 'preview'] as const).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  aria-pressed={viewMode === mode}
                  onClick={() => onChangeMode(mode)}
                  disabled={isBusy}
                  className={`${buttonClass} ${viewMode === mode ? 'bg-burgundy text-white' : 'text-gray-700'}`}
                >
                  {mode === 'preview' ? 'Preview' : 'Edit View'}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={onSave}
              disabled={!isDirty || isBusy}
              className={`${buttonClass} bg-burgundy text-white disabled:cursor-not-allowed disabled:opacity-50`}
            >
              {isBusy ? 'Please wait...' : 'Save Changes'}
            </button>
          </>
        ) : (
          <>
            {hasDraft && (
              <button
                type="button"
                onClick={onDiscard}
                disabled={isBusy}
                className={`${buttonClass} inline-flex items-center gap-2 border border-red-200 text-red-700 hover:bg-red-50 disabled:opacity-70`}
              >
                <Trash2 size={16} aria-hidden />
                Discard Draft
              </button>
            )}
            <button
              type="button"
              onClick={() => onChangeMode('edit')}
              disabled={isBusy || isEditDisabled}
              className={`${buttonClass} bg-gray-200 text-gray-700 hover:bg-gray-300 disabled:opacity-70`}
            >
              Edit
            </button>
          </>
        )}
      </div>
      {statusMessage && (
        <span
          role="status"
          aria-live="polite"
          className="text-right text-xs text-gray-600"
        >
          {statusMessage}
        </span>
      )}
    </div>
  );
}

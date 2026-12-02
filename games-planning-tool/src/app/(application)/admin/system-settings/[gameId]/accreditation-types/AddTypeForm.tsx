// More than 50% AI generated code
import { useId, useState } from 'react';

type Props = {
  isBusy: boolean;
  isAdding: boolean;
  onAdd: (name: string) => Promise<void>;
  onCancel: () => void;
};

export default function AddTypeForm({
  isBusy,
  isAdding,
  onAdd,
  onCancel,
}: Props) {
  const [newTypeName, setNewTypeName] = useState('');
  const inputId = useId();
  const name = newTypeName.trim();

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        const name = newTypeName.trim();
        if (!isBusy && name) void onAdd(name);
      }}
      className="space-y-3 rounded-md border border-black/15 p-4"
    >
      <label htmlFor={inputId} className="block text-sm font-medium">
        Accreditation type name
      </label>
      <input
        id={inputId}
        type="text"
        value={newTypeName}
        disabled={isBusy}
        onChange={(event) => setNewTypeName(event.target.value)}
        placeholder="e.g. Performance Analyst"
        className="w-full rounded-md border border-black/20 px-3 py-2 text-sm"
      />
      <div className="flex justify-end gap-2">
        <button
          type="button"
          disabled={isBusy}
          onClick={onCancel}
          className="rounded border px-3 py-1.5 text-sm"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={isBusy || !name}
          className="rounded bg-black/10 px-3 py-1.5 text-sm disabled:opacity-50"
        >
          {isAdding ? 'Adding…' : 'Add type'}
        </button>
      </div>
    </form>
  );
}

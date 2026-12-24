// AI contribution: 50% or more AI-generated.
type PanelActionsProps = {
  editing: boolean;
  pending: boolean;
  ready: boolean;
  onDelete: () => void;
  onClose: () => void;
};

export default function PanelActions({
  editing,
  pending,
  ready,
  onDelete,
  onClose,
}: PanelActionsProps) {
  return (
    <div className="flex items-center gap-2">
      {editing && (
        <button
          type="button"
          disabled={pending}
          onClick={onDelete}
          className="mr-auto text-sm font-semibold text-error hover:underline disabled:opacity-60"
        >
          Delete
        </button>
      )}
      <button
        type="button"
        disabled={pending}
        onClick={onClose}
        className="ml-auto rounded-lg border border-gray-200 px-4 py-2 text-sm font-semibold text-foreground disabled:opacity-60"
      >
        Cancel
      </button>
      <button
        type="submit"
        disabled={!ready || pending}
        className="rounded-lg bg-[#B5650D] px-4 py-2 text-sm font-semibold text-white disabled:opacity-60"
      >
        {editing ? 'Save' : 'Add'}
      </button>
    </div>
  );
}

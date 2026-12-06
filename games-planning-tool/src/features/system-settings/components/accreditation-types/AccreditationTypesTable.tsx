// More than 50% AI generated code

type AccreditationType = {
  id: number;
  name: string;
  isEnabled: boolean;
};

type Props = {
  types: AccreditationType[];
  disabled: boolean;
  onToggle: (id: number) => void;
};

export default function AccreditationTypesTable({
  types,
  disabled,
  onToggle,
}: Props) {
  return (
    <div className="overflow-hidden rounded-md border border-black/15">
      <table className="w-full text-left text-sm">
        <thead className="bg-black/5">
          <tr>
            <th scope="col" className="w-1/2 px-4 py-3">
              Accreditation type
            </th>
            <th scope="col" className="px-4 py-3">
              Enabled for this Game
            </th>
          </tr>
        </thead>

        <tbody>
          {types.map((type) => (
            <AccreditationTypeRow
              key={type.id}
              type={type}
              disabled={disabled}
              onToggle={onToggle}
            />
          ))}
          {types.length === 0 && (
            <tr>
              <td colSpan={2} className="text-muted px-4 py-6 text-center">
                No accreditation types have been created yet.
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}

type RowProps = {
  type: AccreditationType;
  disabled: boolean;
  onToggle: (id: number) => void;
};

function AccreditationTypeRow({ type, disabled, onToggle }: RowProps) {
  return (
    <tr className="border-t border-black/15">
      <td className="px-4 py-3">{type.name}</td>
      <td className="px-4 py-3">
        <button
          type="button"
          role="switch"
          aria-checked={type.isEnabled}
          aria-label={`${type.name} accreditation`}
          disabled={disabled}
          onClick={() => onToggle(type.id)}
          className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors disabled:opacity-50 ${
            type.isEnabled ? 'bg-green-600' : 'bg-gray-400'
          }`}
        >
          <span
            className={`inline-block h-5 w-5 rounded-full bg-white transition-transform ${
              type.isEnabled ? 'translate-x-5' : 'translate-x-0.5'
            }`}
          />
        </button>
      </td>
    </tr>
  );
}

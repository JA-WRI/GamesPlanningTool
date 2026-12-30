// Above 50% AI generated
import DeleteIcon from '@mui/icons-material/Delete';
import { isValidAmount } from '../../estimated-costs-validation';

const labels = {
  name: 'Cost item',
  amountCad: 'Amount in CAD',
  unitOfMeasure: 'Unit of measure',
  notes: 'Notes',
};
type Field = keyof typeof labels;
const fields = Object.keys(labels) as Field[];
export type CostRow = Record<Field, string> & { key: string; id?: number };

export function costErrors(row: CostRow): Partial<Record<Field, string>> {
  const amount = row.amountCad.trim();
  return {
    name: row.name.trim() ? '' : 'Enter a cost item.',
    amountCad:
      /^(?:\d+(?:\.\d{0,2})?|\.\d{1,2})$/.test(amount) &&
      isValidAmount(Number(amount))
        ? ''
        : 'Enter $0.01 to $21,474,836.47 with up to two decimal places.',
    unitOfMeasure: row.unitOfMeasure.trim() ? '' : 'Enter a unit of measure.',
  };
}

type Props = {
  rows: CostRow[];
  editing: boolean;
  disabled: boolean;
  onChange: (rows: CostRow[]) => void;
};

type RowProps = Omit<Props, 'editing'> & { row: CostRow; index: number };

function EditableRow(props: RowProps) {
  const { row, index, rows, disabled, onChange } = props;
  const errors = costErrors(row);
  function update(field: Field, value: string) {
    onChange(
      rows.map((item) =>
        item.key === row.key ? { ...item, [field]: value } : item,
      ),
    );
  }
  return (
    <tr className="border-t border-black/15 align-top">
      {fields.map((field) => {
        const errorId = field + '-' + row.key;
        return (
          <td className="px-3 py-3" key={field}>
            <input
              aria-label={labels[field] + ' ' + (index + 1)}
              aria-invalid={!!errors[field]}
              aria-describedby={errors[field] ? errorId : undefined}
              inputMode={field === 'amountCad' ? 'decimal' : 'text'}
              disabled={disabled}
              value={row[field]}
              onChange={(event) => update(field, event.target.value)}
              className="w-full rounded border border-black/25 bg-surface px-2 py-2 aria-invalid:border-red-600 disabled:opacity-50"
            />
            {errors[field] && (
              <p className="text-error mt-1 text-xs" id={errorId}>
                {errors[field]}
              </p>
            )}
          </td>
        );
      })}
      <td className="px-2 py-3">
        <button
          type="button"
          disabled={disabled}
          aria-label={'Delete cost item ' + (index + 1)}
          onClick={() => onChange(rows.filter((item) => item.key !== row.key))}
          className="text-error rounded p-2 hover:bg-black/5 disabled:opacity-50"
        >
          <DeleteIcon fontSize="small" />
        </button>
      </td>
    </tr>
  );
}

const cad = new Intl.NumberFormat('en-CA', {
  style: 'currency',
  currency: 'CAD',
});

function TableHead({ editing }: { editing: boolean }) {
  return (
    <thead className="bg-black/5">
      <tr>
        {fields.map((field) => (
          <th key={field} scope="col" className="px-3 py-3">
            {labels[field]}
          </th>
        ))}
        {editing && (
          <th scope="col" className="w-14">
            <span className="sr-only">Delete</span>
          </th>
        )}
      </tr>
    </thead>
  );
}

export default function EstimatedCostsTable(props: Props) {
  const { rows, editing } = props;
  return (
    <div className="overflow-x-auto rounded-md border border-black/15">
      <table
        aria-label="Estimated costs"
        className="w-full min-w-[680px] table-fixed text-left text-sm"
      >
        <TableHead editing={editing} />
        <tbody>
          {rows.map((row, index) =>
            editing ? (
              <EditableRow key={row.key} {...props} row={row} index={index} />
            ) : (
              <tr key={row.key} className="border-t border-black/15">
                {fields.map((field) => (
                  <td className="break-words px-3 py-3" key={field}>
                    {field === 'amountCad'
                      ? cad.format(Number(row[field]))
                      : row[field]}
                  </td>
                ))}
              </tr>
            ),
          )}
          {!rows.length && (
            <tr>
              <td
                colSpan={editing ? 5 : 4}
                className="text-muted px-4 py-6 text-center"
              >
                No cost items configured. This step is incomplete without at
                least one item.
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}

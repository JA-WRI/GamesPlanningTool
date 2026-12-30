// 60% AI generated code

'use client';

import { Box } from '@mui/material';
import BaseGridPage from '@/components/commons/BaseGridPage';
import type { ColumnDefinition } from '@/components/commons/Grid';
import { flushActiveDrafts } from '@/lib/draft-navigation';
import ConversionRates, {
  type Currency,
  type CurrencyRates,
  displayAmount,
} from './ConversionRates';

export type EstimatedCostRow = Record<string, unknown> & {
  id: string;
  category: string;
  amount: number;
  unitOfMeasure: string;
  notes: string;
};

type EstimatedCostsProps = {
  readonly rates: CurrencyRates;
  readonly initialItems?: EstimatedCostRow[];
  readonly currency: Currency;
  readonly onCurrencyChange: (currency: Currency) => void | Promise<void>;
};

// keep the amounts in CAD and only convert the values shown in the table
function displayCosts(
  rows: EstimatedCostRow[],
  currency: Currency,
  rates: CurrencyRates,
): EstimatedCostRow[] {
  return rows.map((row) => ({
    ...row,
    amount: displayAmount(row.amount, currency, rates),
    unitOfMeasure: row.unitOfMeasure.replace(/^(CAD|USD|EUR)/, currency),
  }));
}

const columns: ColumnDefinition<EstimatedCostRow>[] = [
  { field: 'category', label: 'Cost Item', type: 'text', width: '30%' },
  {
    field: 'amount',
    label: 'Amount',
    type: 'number',
    min: 0,
    step: 0.01,
    width: '15%',
  },
  {
    field: 'unitOfMeasure',
    label: 'Unit of Measure',
    type: 'text',
    width: '16%',
  },
  { field: 'notes', label: 'Notes', type: 'text', width: '39%' },
];

export default function EstimatedCosts({
  rates,
  initialItems = [],
  currency,
  onCurrencyChange,
}: EstimatedCostsProps) {
  const handleCurrencyChange = async (nextCurrency: Currency) => {
    if (nextCurrency === currency) return;
    try {
      await flushActiveDrafts();
      await onCurrencyChange(nextCurrency);
    } catch {
      alert('Could not save your draft. Currency was not changed.');
    }
  };

  return (
    <Box className="mt-10 min-w-0 [&>div>div:first-child]:rounded-b-none! [&>div>div:first-child]:border-b-0!">
      <Box className="rounded-lg shadow-sm">
        <BaseGridPage<EstimatedCostRow>
          key={currency}
          title="ESTIMATED COSTS"
          initialData={displayCosts(initialItems, currency, rates)}
          readOnly
          columns={columns}
          showSearch={false}
          fitWidth
          createEmptyRow={() => {
            throw new Error('Estimated costs are read-only');
          }}
        />

        <Box className="border-x border-b border-gray-200 rounded-b-lg bg-white px-6 py-3">
          <ConversionRates
            rates={rates}
            currency={currency}
            onCurrencyChange={handleCurrencyChange}
          />
        </Box>
      </Box>
    </Box>
  );
}

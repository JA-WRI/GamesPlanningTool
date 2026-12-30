// 40% AI
'use client';

import { Box } from '@mui/material';
import CalculatorContent, {
  type CalculatorContentHandle,
} from './CalculatorContent';
import EstimatedCosts from './EstimatedCosts';
import type { CalculatorRow } from './CalculatorContent';
import type { EstimatedCostRow } from './EstimatedCosts';
import { useRef, useState } from 'react';
import { type Currency, type CurrencyRates } from './ConversionRates';

type CalculatorClientProps = {
  readonly rates: CurrencyRates;
  readonly categories: { name: string }[];
  readonly calculatorId: number;
  readonly gameName: string;
  readonly children?: React.ReactNode;
  readonly travelerDraftKey: string;
  readonly initialTravelers?: CalculatorRow[];
  readonly initialTravelerDraft?: unknown;
  readonly initialEstimatedCosts?: EstimatedCostRow[];
  readonly onSaveTravelers: (
    calculatorId: number,
    rows: CalculatorRow[],
  ) => Promise<CalculatorRow[]>;
};

export default function CalculatorClient(props: CalculatorClientProps) {
  const { rates, categories, calculatorId, gameName, children } = props;
  const [currency, setCurrency] = useState<Currency>('CAD');
  const travelerGrid = useRef<CalculatorContentHandle>(null);

  return (
    <Box component="main" className="min-h-full px-4 py-5 space-y-10">
      <CalculatorContent
        rates={rates}
        categories={categories}
        ref={travelerGrid}
        calculatorId={calculatorId}
        gameName={gameName}
        currency={currency}
        initialItems={props.initialTravelers}
        initialDraft={props.initialTravelerDraft}
        draftKey={props.travelerDraftKey}
        onSaveAction={props.onSaveTravelers}
      />
      <EstimatedCosts
        rates={rates}
        initialItems={props.initialEstimatedCosts}
        currency={currency}
        onCurrencyChange={(nextCurrency) => {
          travelerGrid.current?.prepareCurrencyChange();
          setCurrency(nextCurrency);
        }}
      />
      {children}
    </Box>
  );
}

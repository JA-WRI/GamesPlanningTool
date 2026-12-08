// AI contribution: 50% or more generated (extracted from TeamJourneyClient.tsx)
'use client';

import { useSearchParams } from 'next/navigation';
import { parseStep, stepQuery } from '@/features/team-journey/lib/stepperLogic';

export function useJourneyNavigation() {
  const searchParams = useSearchParams();
  const currentStep = parseStep(searchParams.get('step'));

  const goToStep = (step: number) => {
    if (step === currentStep) return;

    window.history.pushState(
      null,
      '',
      stepQuery(searchParams.toString(), step),
    );
  };

  return { currentStep, goToStep };
}

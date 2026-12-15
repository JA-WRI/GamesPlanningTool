// AI contribution: 50% or more generated (extracted from TeamJourneyClient.tsx)
'use client';

import { useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { parseStep, stepQuery } from '@/features/team-journey/lib/stepperLogic';

export function useJourneyNavigation() {
  const searchParams = useSearchParams();
  const [currentStep, setCurrentStep] = useState(() =>
    parseStep(searchParams.get('step')),
  );

  useEffect(() => {
    const syncFromUrl = () => {
      setCurrentStep(
        parseStep(new URL(window.location.href).searchParams.get('step')),
      );
    };

    window.addEventListener('popstate', syncFromUrl);
    return () => window.removeEventListener('popstate', syncFromUrl);
  }, []);

  const goToStep = (step: number) => {
    if (step === currentStep) return;

    window.history.pushState(
      null,
      '',
      stepQuery(searchParams.toString(), step),
    );
    setCurrentStep(step);
  };

  return { currentStep, goToStep };
}

// AI contribution: more than 50% AI-generated
import { renderHook, act } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const { mockSearchParams } = vi.hoisted(() => ({
  mockSearchParams: vi.fn(),
}));

vi.mock('next/navigation', () => ({
  useSearchParams: mockSearchParams,
}));

import { useJourneyNavigation } from '@/app/(application)/[gameId]/[nsoId]/team-journey/_components/useJourneyNavigation';
import { parseStep, stepQuery } from '@/features/team-journey/lib/stepperLogic';

describe('useJourneyNavigation', () => {
  beforeEach(() => {
    vi.clearAllMocks();

    mockSearchParams.mockReturnValue(new URLSearchParams('step=1'));

    window.history.replaceState(null, '', '/team-journey?step=1');
  });

  it('returns the current step from the URL', () => {
    const { result } = renderHook(() => useJourneyNavigation());

    expect(result.current.currentStep).toBe(parseStep('1'));
  });

  it('uses the default step when no step parameter exists', () => {
    mockSearchParams.mockReturnValue(new URLSearchParams());

    const { result } = renderHook(() => useJourneyNavigation());

    expect(result.current.currentStep).toBe(parseStep(null));
  });

  it('navigates to another step', () => {
    const { result } = renderHook(() => useJourneyNavigation());

    act(() => {
      result.current.goToStep(2);
    });

    expect(window.location.search).toBe(stepQuery('step=1', 2));
  });

  it('preserves other query parameters when navigating', () => {
    mockSearchParams.mockReturnValue(
      new URLSearchParams('step=1&tab=staff&filter=active'),
    );

    const { result } = renderHook(() => useJourneyNavigation());

    act(() => {
      result.current.goToStep(3);
    });

    const params = new URLSearchParams(window.location.search);

    expect(params.get('step')).toBe('3');
    expect(params.get('tab')).toBe('staff');
    expect(params.get('filter')).toBe('active');
  });

  it('does not navigate when selecting the current step', () => {
    const pushStateSpy = vi.spyOn(window.history, 'pushState');

    const { result } = renderHook(() => useJourneyNavigation());

    act(() => {
      result.current.goToStep(1);
    });

    expect(pushStateSpy).not.toHaveBeenCalled();
  });
});

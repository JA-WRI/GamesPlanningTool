// Made with AI agents (Antigravity)
import { useRef } from 'react';
import {
  createSweepState,
  runSweepStep,
  SweepGestureState,
} from '../utilities/sweep-selection';

interface SweepTrackingParams {
  startX: number;
  startY: number;
  cardId: string;
  resources: { id: string }[];
  selectedIds: Set<string>;
  onUpdateSelectedIds:
    | ((newIds: Set<string> | ((prev: Set<string>) => Set<string>)) => void)
    | undefined;
  onSelectMultiple: ((ids: string[], select: boolean) => void) | undefined;
  scrollContainerRef: React.RefObject<HTMLElement | null>;
  isSweepSelecting: React.MutableRefObject<boolean>;
  justFinishedSweepRef: React.MutableRefObject<boolean>;
}

interface SweepTracker {
  started: boolean;
  state: SweepGestureState | null;
}

function createSweepMoveHandler(
  params: SweepTrackingParams,
  tracker: SweepTracker,
) {
  return (moveEvent: PointerEvent) => {
    const dist = Math.hypot(
      moveEvent.clientX - params.startX,
      moveEvent.clientY - params.startY,
    );
    if (dist <= 6) return;
    if (!tracker.started) {
      const startIndex = params.resources.findIndex(
        (r) => r.id === params.cardId,
      );
      if (startIndex === -1) return;
      tracker.started = true;
      params.isSweepSelecting.current = true;
      tracker.state = createSweepState(
        startIndex,
        params.cardId,
        params.startX,
        params.startY,
        params.selectedIds,
        params.resources,
        params.scrollContainerRef.current,
      );
    }
    if (tracker.state) {
      runSweepStep(
        moveEvent,
        tracker.state,
        params.resources,
        params.selectedIds,
        params.onUpdateSelectedIds
          ? (newIds) => params.onUpdateSelectedIds!(newIds)
          : undefined,
        params.onSelectMultiple,
      );
    }
  };
}

function createSweepCleanup(
  params: SweepTrackingParams,
  tracker: SweepTracker,
  onMoveCheck: (moveEvent: PointerEvent) => void,
) {
  const onCleanup = () => {
    window.removeEventListener('pointermove', onMoveCheck);
    window.removeEventListener('pointerup', onCleanup);
    window.removeEventListener('pointercancel', onCleanup);
    if (tracker.started) {
      params.justFinishedSweepRef.current = true;
      setTimeout(() => {
        params.justFinishedSweepRef.current = false;
      }, 150);
      params.isSweepSelecting.current = false;
    }
  };
  return onCleanup;
}

function beginSweepTracking(params: SweepTrackingParams) {
  const tracker: SweepTracker = { started: false, state: null };
  const onMoveCheck = createSweepMoveHandler(params, tracker);
  const onCleanup = createSweepCleanup(params, tracker, onMoveCheck);
  window.addEventListener('pointermove', onMoveCheck);
  window.addEventListener('pointerup', onCleanup);
  window.addEventListener('pointercancel', onCleanup);
}

export function useSweepSelection<T extends { id: string }>(
  resources: T[],
  selectedIds: Set<string>,
  onUpdateSelectedIds:
    | ((newIds: Set<string> | ((prev: Set<string>) => Set<string>)) => void)
    | undefined,
  onSelectMultiple: ((ids: string[], select: boolean) => void) | undefined,
  isEditing: boolean,
  scrollContainerRef: React.RefObject<HTMLElement | null>,
) {
  const isSweepSelecting = useRef(false);
  const justFinishedSweepRef = useRef(false);

  const startSweepTracking = (
    startX: number,
    startY: number,
    cardId: string,
  ) => {
    beginSweepTracking({
      startX,
      startY,
      cardId,
      resources,
      selectedIds,
      onUpdateSelectedIds,
      onSelectMultiple,
      scrollContainerRef,
      isSweepSelecting,
      justFinishedSweepRef,
    });
  };

  const handleSweepPointerDown = (
    startX: number,
    startY: number,
    cardId: string,
  ) => {
    startSweepTracking(startX, startY, cardId);
  };

  const handleCardPointerDown = (e: React.PointerEvent, cardId: string) => {
    if (!isEditing || selectedIds.size === 0) return;
    startSweepTracking(e.clientX, e.clientY, cardId);
  };

  return {
    handleSweepPointerDown,
    handleCardPointerDown,
    isSweepSelecting,
    justFinishedSweepRef,
  };
}

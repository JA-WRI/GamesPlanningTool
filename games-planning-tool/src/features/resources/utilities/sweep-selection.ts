// Made with AI agents (Antigravity)

export type SweepGestureState = {
  startIndex: number;
  cardId: string;
  startX: number;
  startY: number;
  initialDir: 'forward' | 'backward';
  lastCurrentIndex: number;
  lastClientX: number;
  lastClientY: number;
  movingDirection: 'forward' | 'backward';
  initialSelectedSnapshot: Set<string>;
  filteredResources: { id: string; [key: string]: unknown }[];
  scrollContainer: HTMLElement | null;
};

export function createSweepState(
  startIndex: number,
  cardId: string,
  startX: number,
  startY: number,
  selectedIds: Set<string>,
  filteredResources: { id: string; [key: string]: unknown }[],
  scrollContainer: HTMLElement | null,
): SweepGestureState {
  return {
    startIndex,
    cardId,
    startX,
    startY,
    initialDir: 'forward',
    lastCurrentIndex: startIndex,
    lastClientX: startX,
    lastClientY: startY,
    movingDirection: 'forward',
    initialSelectedSnapshot: new Set(selectedIds),
    filteredResources,
    scrollContainer,
  };
}

export function autoScrollContainer(
  container: HTMLElement | null,
  clientX: number,
  clientY: number,
) {
  if (container) {
    const rect = container.getBoundingClientRect();
    if (clientX < rect.left + 40) container.scrollLeft -= 12;
    else if (clientX > rect.right - 40) container.scrollLeft += 12;
    if (clientY < rect.top + 40) container.scrollTop -= 12;
    else if (clientY > rect.bottom - 40) container.scrollTop += 12;
  } else {
    if (clientY < 40) window.scrollBy(0, -12);
    else if (clientY > window.innerHeight - 40) window.scrollBy(0, 12);
  }
}

function findClosestSweepCardIndex(
  moveEvent: PointerEvent,
  state: SweepGestureState,
): number {
  const { filteredResources, scrollContainer } = state;
  const containerToQuery = scrollContainer || document;
  const cards = Array.from(
    containerToQuery.querySelectorAll('[data-resource-id]'),
  );
  let closestIdx = -1;
  let closestDist = Infinity;
  cards.forEach((c) => {
    const rect = c.getBoundingClientRect();
    const cardMidX = rect.left + rect.width / 2;
    const cardMidY = rect.top + rect.height / 2;
    const d = Math.hypot(
      moveEvent.clientX - cardMidX,
      moveEvent.clientY - cardMidY,
    );
    if (d < closestDist) {
      closestDist = d;
      const cId = c.getAttribute('data-resource-id');
      closestIdx = filteredResources.findIndex((r) => r.id === cId);
    }
  });
  return closestIdx;
}

function findCurrentSweepIndex(
  moveEvent: PointerEvent,
  state: SweepGestureState,
): number {
  const elem =
    typeof document.elementFromPoint === 'function'
      ? document.elementFromPoint(moveEvent.clientX, moveEvent.clientY)
      : null;
  const cardElem = elem?.closest('[data-resource-id]');
  const hoveredCardId = cardElem?.getAttribute('data-resource-id');
  let currentIndex = state.lastCurrentIndex;

  if (hoveredCardId) {
    const idx = state.filteredResources.findIndex(
      (r) => r.id === hoveredCardId,
    );
    if (idx !== -1) currentIndex = idx;
  } else {
    const closestIdx = findClosestSweepCardIndex(moveEvent, state);
    if (closestIdx !== -1) currentIndex = closestIdx;
  }
  return currentIndex;
}

function getSweepMovingDirection(
  moveEvent: PointerEvent,
  state: SweepGestureState,
): 'forward' | 'backward' {
  const deltaX = moveEvent.clientX - state.lastClientX;
  const deltaY = moveEvent.clientY - state.lastClientY;
  if (Math.abs(deltaX) <= 2 && Math.abs(deltaY) <= 2) {
    return state.movingDirection;
  }
  if (Math.abs(deltaX) > Math.abs(deltaY)) {
    return deltaX > 0 ? 'forward' : 'backward';
  }
  return deltaY > 0 ? 'forward' : 'backward';
}

function getSweepInitialDirection(
  state: SweepGestureState,
  currentIndex: number,
  movingDirection: 'forward' | 'backward',
): 'forward' | 'backward' {
  if (currentIndex > state.startIndex) return 'forward';
  if (currentIndex < state.startIndex) return 'backward';
  if (state.lastCurrentIndex === state.startIndex) return movingDirection;
  return state.initialDir;
}

function isUnselectingSweepCluster(
  state: SweepGestureState,
  currentIndex: number,
  movingDirection: 'forward' | 'backward',
): boolean {
  const { startIndex, cardId, filteredResources, initialSelectedSnapshot } =
    state;
  if (!initialSelectedSnapshot.has(cardId)) return false;
  if (currentIndex > startIndex) {
    return filteredResources
      .slice(startIndex + 1)
      .some((r) => initialSelectedSnapshot.has(r.id));
  }
  if (currentIndex < startIndex) {
    return filteredResources
      .slice(0, startIndex)
      .some((r) => initialSelectedSnapshot.has(r.id));
  }
  return movingDirection === 'forward'
    ? filteredResources
        .slice(startIndex + 1)
        .some((r) => initialSelectedSnapshot.has(r.id))
    : filteredResources
        .slice(0, startIndex)
        .some((r) => initialSelectedSnapshot.has(r.id));
}

function getSweepRange(
  moveEvent: PointerEvent,
  state: SweepGestureState,
  currentIndex: number,
  movingDirection: 'forward' | 'backward',
  initialDir: 'forward' | 'backward',
): { minIdx: number; maxIdx: number } {
  if (currentIndex > state.startIndex) {
    return { minIdx: state.startIndex, maxIdx: currentIndex };
  }
  if (currentIndex < state.startIndex) {
    return { minIdx: currentIndex, maxIdx: state.startIndex };
  }
  const isAtRest =
    (movingDirection === 'forward' &&
      moveEvent.clientX >= state.startX &&
      initialDir === 'backward') ||
    (movingDirection === 'backward' &&
      moveEvent.clientX <= state.startX &&
      initialDir === 'forward');
  if (isAtRest) return { minIdx: 1, maxIdx: 0 };
  return { minIdx: state.startIndex, maxIdx: state.startIndex };
}

function buildNextSweepSelection(
  state: SweepGestureState,
  minIdx: number,
  maxIdx: number,
  isUnselectingCluster: boolean,
): Set<string> {
  const nextSelection = new Set(state.initialSelectedSnapshot);
  for (let i = 0; i < state.filteredResources.length; i++) {
    const resId = state.filteredResources[i].id;
    if (i >= minIdx && i <= maxIdx) {
      if (isUnselectingCluster) {
        if (state.initialSelectedSnapshot.has(resId))
          nextSelection.delete(resId);
        else nextSelection.add(resId);
      } else {
        nextSelection.add(resId);
      }
    } else {
      if (state.initialSelectedSnapshot.has(resId)) nextSelection.add(resId);
      else nextSelection.delete(resId);
    }
  }
  return nextSelection;
}

export function computeSweepStep(
  moveEvent: PointerEvent,
  state: SweepGestureState,
): {
  nextSelection: Set<string>;
  initialDir: 'forward' | 'backward';
  movingDirection: 'forward' | 'backward';
  lastCurrentIndex: number;
  lastClientX: number;
  lastClientY: number;
} {
  autoScrollContainer(
    state.scrollContainer,
    moveEvent.clientX,
    moveEvent.clientY,
  );
  const currentIndex = findCurrentSweepIndex(moveEvent, state);
  const movingDirection = getSweepMovingDirection(moveEvent, state);
  const initialDir = getSweepInitialDirection(
    state,
    currentIndex,
    movingDirection,
  );
  const isUnselectingCluster = isUnselectingSweepCluster(
    state,
    currentIndex,
    movingDirection,
  );
  const { minIdx, maxIdx } = getSweepRange(
    moveEvent,
    state,
    currentIndex,
    movingDirection,
    initialDir,
  );
  const nextSelection = buildNextSweepSelection(
    state,
    minIdx,
    maxIdx,
    isUnselectingCluster,
  );

  return {
    nextSelection,
    initialDir,
    movingDirection,
    lastCurrentIndex: currentIndex,
    lastClientX: moveEvent.clientX,
    lastClientY: moveEvent.clientY,
  };
}

export function applySelectionUpdate(
  nextSelection: Set<string>,
  filteredResources: { id: string; [key: string]: unknown }[],
  selectedIds: Set<string>,
  onUpdateSelectedIds?: (newIds: Set<string>) => void,
  onSelectMultiple?: (ids: string[], select: boolean) => void,
) {
  if (onUpdateSelectedIds) {
    onUpdateSelectedIds(nextSelection);
  } else if (onSelectMultiple) {
    const toAdd: string[] = [];
    const toRemove: string[] = [];
    filteredResources.forEach((r) => {
      const shouldBeSelected = nextSelection.has(r.id);
      const isCurrentlySelected = selectedIds.has(r.id);
      if (shouldBeSelected && !isCurrentlySelected) toAdd.push(r.id);
      if (!shouldBeSelected && isCurrentlySelected) toRemove.push(r.id);
    });
    if (toAdd.length > 0) onSelectMultiple(toAdd, true);
    if (toRemove.length > 0) onSelectMultiple(toRemove, false);
  }
}

export function runSweepStep(
  moveEvent: PointerEvent,
  sweepState: SweepGestureState,
  filteredResources: { id: string; [key: string]: unknown }[],
  selectedIds: Set<string>,
  onUpdateSelectedIds?: (newIds: Set<string>) => void,
  onSelectMultiple?: (ids: string[], select: boolean) => void,
) {
  const result = computeSweepStep(moveEvent, sweepState);
  sweepState.initialDir = result.initialDir;
  sweepState.movingDirection = result.movingDirection;
  sweepState.lastCurrentIndex = result.lastCurrentIndex;
  sweepState.lastClientX = result.lastClientX;
  sweepState.lastClientY = result.lastClientY;

  applySelectionUpdate(
    result.nextSelection,
    filteredResources,
    selectedIds,
    onUpdateSelectedIds,
    onSelectMultiple,
  );
}

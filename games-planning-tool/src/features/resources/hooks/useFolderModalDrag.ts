// 50% or more AI-generated
'use client';

import { useState, useRef, useEffect, useCallback } from 'react';
import { Resource } from '@/features/resources/types/resource';
import { reorderListWithInjection } from '../utilities/folderModalDragHelpers';
import {
  handleFolderModalPointerMove,
  handleFolderModalPointerUp,
} from './folderModalDragHandlers';

export interface UseFolderModalDragProps {
  isReadOnly?: boolean;
  allResources: Resource[];
  currentFolderId: string;
  onMoveResourceToFolder: (
    resourceIds: string[],
    targetFolderId: string | null,
  ) => void;
  onReorderInFolder: (parentId: string, updatedChildren: Resource[]) => void;
  onDropOnMainPage?: (ids: string[], targetId: string | null) => void;
  onPointerHoverMainPage?: (
    clientX: number,
    clientY: number,
    ids: string[],
    isDrop?: boolean,
  ) => void;
  onClose: () => void;
  setCurrentFolderId: React.Dispatch<React.SetStateAction<string | null>>;
  setIsEditingFolder: React.Dispatch<React.SetStateAction<boolean>>;
  selectedIds: Set<string>;
  setLocalOrderedChildren: React.Dispatch<React.SetStateAction<Resource[]>>;
  localOrderedRef: React.MutableRefObject<Resource[]>;
}

export interface PointerDragState {
  ids: string[];
  startX: number;
  startY: number;
  started: boolean;
}

function useFolderModalVisualState() {
  const [isDraggingOutside, setIsDraggingOutside] = useState(false);
  const [hasExitedWindow, setHasExitedWindow] = useState(false);
  const hasExitedWindowRef = useRef(false);
  const hasEnteredWindowRef = useRef(false);
  const [pointerDragIds, setPointerDragIds] = useState<string[]>([]);
  const ghostRef = useRef<HTMLDivElement>(null);
  const [dropTargetFolderId, setDropTargetFolderId] = useState<string | null>(
    null,
  );
  const [pointerDropTarget, setPointerDropTarget] = useState<string | null>(
    null,
  );

  return {
    isDraggingOutside,
    setIsDraggingOutside,
    hasExitedWindow,
    setHasExitedWindow,
    hasExitedWindowRef,
    hasEnteredWindowRef,
    pointerDragIds,
    setPointerDragIds,
    ghostRef,
    dropTargetFolderId,
    setDropTargetFolderId,
    pointerDropTarget,
    setPointerDropTarget,
  };
}

function useFolderModalRefs() {
  const pointerDragRef = useRef<PointerDragState | null>(null);
  const draggedCardIdRef = useRef<string | null>(null);
  const isDraggingOutsideRef = useRef(false);
  const springTimerRef = useRef<NodeJS.Timeout | null>(null);
  const justDraggedRef = useRef(false);
  const lastNavigatedRef = useRef(0);
  const deadDropTargetRef = useRef<string | null>(null);
  const pointerDropTargetRef = useRef<string | null>(null);
  const dropTargetFolderIdRef = useRef<string | null>(null);
  const modalWrapperRef = useRef<HTMLDivElement>(null);
  const modalPanelRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);

  return {
    pointerDragRef,
    draggedCardIdRef,
    isDraggingOutsideRef,
    springTimerRef,
    justDraggedRef,
    lastNavigatedRef,
    deadDropTargetRef,
    pointerDropTargetRef,
    dropTargetFolderIdRef,
    modalWrapperRef,
    modalPanelRef,
    contentRef,
  };
}

function useFolderModalDragState() {
  const visual = useFolderModalVisualState();
  const refs = useFolderModalRefs();
  return { ...visual, ...refs };
}

type FolderModalDragState = ReturnType<typeof useFolderModalDragState>;

function useFolderModalReorderInject({
  allResources,
  setLocalOrderedChildren,
  localOrderedRef,
}: Pick<
  UseFolderModalDragProps,
  'allResources' | 'setLocalOrderedChildren' | 'localOrderedRef'
>) {
  return useCallback(
    (
      clientX: number,
      targetId: string,
      draggedIds: string[],
      rect: DOMRect,
    ) => {
      setLocalOrderedChildren((currentList) => {
        const updated = reorderListWithInjection(
          currentList,
          allResources,
          draggedIds,
          targetId,
          clientX,
          rect,
        );
        localOrderedRef.current = updated;
        return updated;
      });
    },
    [allResources, setLocalOrderedChildren, localOrderedRef],
  );
}

function useFolderModalDragCallbacks(
  state: FolderModalDragState,
  props: Pick<
    UseFolderModalDragProps,
    'allResources' | 'setLocalOrderedChildren' | 'localOrderedRef'
  >,
) {
  const {
    springTimerRef,
    setDropTargetFolderId,
    dropTargetFolderIdRef,
    setPointerDropTarget,
    pointerDropTargetRef,
  } = state;

  const clearSpringTimer = useCallback(() => {
    if (springTimerRef.current) {
      clearTimeout(springTimerRef.current);
      springTimerRef.current = null;
    }
  }, [springTimerRef]);

  const clearDropTargets = useCallback(() => {
    setDropTargetFolderId(null);
    dropTargetFolderIdRef.current = null;
    setPointerDropTarget(null);
    pointerDropTargetRef.current = null;
  }, [
    setDropTargetFolderId,
    dropTargetFolderIdRef,
    setPointerDropTarget,
    pointerDropTargetRef,
  ]);

  const handleReorderInject = useFolderModalReorderInject(props);
  return { clearSpringTimer, clearDropTargets, handleReorderInject };
}

export type FolderModalDragContext = UseFolderModalDragProps &
  FolderModalDragState &
  ReturnType<typeof useFolderModalDragCallbacks> & {
    pointerMoveHandlerRef: React.MutableRefObject<(e: PointerEvent) => void>;
    pointerUpHandlerRef: React.MutableRefObject<(e: PointerEvent) => void>;
  };

function useStablePointerHandlers(
  pointerMoveHandlerRef: React.MutableRefObject<(e: PointerEvent) => void>,
  pointerUpHandlerRef: React.MutableRefObject<(e: PointerEvent) => void>,
) {
  const stablePointerMove = useCallback(
    (e: PointerEvent) => {
      pointerMoveHandlerRef.current(e);
    },
    [pointerMoveHandlerRef],
  );
  const stablePointerUp = useCallback(
    (e: PointerEvent) => {
      pointerUpHandlerRef.current(e);
    },
    [pointerUpHandlerRef],
  );
  return [stablePointerMove, stablePointerUp] as const;
}

function useFolderModalPointerListeners(ctx: FolderModalDragContext) {
  const { pointerMoveHandlerRef, pointerUpHandlerRef } = ctx;
  const { allResources, currentFolderId } = ctx;
  const { onMoveResourceToFolder, onReorderInFolder } = ctx;
  const { clearSpringTimer, clearDropTargets } = ctx;
  const { onDropOnMainPage, handleReorderInject } = ctx;
  const { onClose, onPointerHoverMainPage } = ctx;
  const { setIsEditingFolder, selectedIds } = ctx;
  const { setCurrentFolderId, localOrderedRef } = ctx;
  const [stablePointerMove, stablePointerUp] = useStablePointerHandlers(
    pointerMoveHandlerRef,
    pointerUpHandlerRef,
  );

  useEffect(() => {
    pointerMoveHandlerRef.current = (e) => handleFolderModalPointerMove(ctx, e);
    pointerUpHandlerRef.current = (e) => handleFolderModalPointerUp(ctx, e);
    window.addEventListener('pointermove', stablePointerMove);
    window.addEventListener('pointerup', stablePointerUp);
    return () => {
      window.removeEventListener('pointermove', stablePointerMove);
      window.removeEventListener('pointerup', stablePointerUp);
      clearSpringTimer();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    stablePointerMove,
    stablePointerUp,
    allResources,
    currentFolderId,
    onMoveResourceToFolder,
    onReorderInFolder,
    clearSpringTimer,
    clearDropTargets,
    onDropOnMainPage,
    handleReorderInject,
    onClose,
    onPointerHoverMainPage,
    setIsEditingFolder,
    selectedIds,
    setCurrentFolderId,
    localOrderedRef,
  ]);
}

function startFolderPointerDrag(
  ctx: FolderModalDragContext,
  e: React.PointerEvent,
  id: string,
) {
  if (ctx.isReadOnly || e.button !== 0) return;
  const idsToDrag =
    ctx.selectedIds.size > 0 && ctx.selectedIds.has(id)
      ? Array.from(ctx.selectedIds)
      : [id];
  ctx.pointerDragRef.current = {
    ids: idsToDrag,
    startX: e.clientX,
    startY: e.clientY,
    started: false,
  };
  ctx.draggedCardIdRef.current = id;
  ctx.justDraggedRef.current = false;
  e.preventDefault();
}

function resetFolderDragStates(ctx: FolderModalDragContext) {
  ctx.setHasExitedWindow(false);
  ctx.hasExitedWindowRef.current = false;
  ctx.hasEnteredWindowRef.current = false;
  ctx.setIsDraggingOutside(false);
  ctx.isDraggingOutsideRef.current = false;
}

export function useFolderModalDrag(props: UseFolderModalDragProps) {
  const state = useFolderModalDragState();
  const callbacks = useFolderModalDragCallbacks(state, props);
  const pointerMoveHandlerRef = useRef<(e: PointerEvent) => void>(() => {});
  const pointerUpHandlerRef = useRef<(e: PointerEvent) => void>(() => {});
  const ctx: FolderModalDragContext = {
    ...props,
    ...state,
    ...callbacks,
    pointerMoveHandlerRef,
    pointerUpHandlerRef,
  };
  useFolderModalPointerListeners(ctx);

  return {
    isDraggingOutside: state.isDraggingOutside,
    hasExitedWindow: state.hasExitedWindow,
    pointerDragIds: state.pointerDragIds,
    ghostRef: state.ghostRef,
    dropTargetFolderId: state.dropTargetFolderId,
    pointerDropTarget: state.pointerDropTarget,
    justDraggedRef: state.justDraggedRef,
    modalWrapperRef: state.modalWrapperRef,
    modalPanelRef: state.modalPanelRef,
    contentRef: state.contentRef,
    startPointerDrag: (e: React.PointerEvent, id: string) =>
      startFolderPointerDrag(ctx, e, id),
    handleReorderInject: callbacks.handleReorderInject,
    setDropTargetFolderId: state.setDropTargetFolderId,
    dropTargetFolderIdRef: state.dropTargetFolderIdRef,
    clearSpringTimer: callbacks.clearSpringTimer,
    springTimerRef: state.springTimerRef,
    resetDragStates: () => resetFolderDragStates(ctx),
  };
}

export default useFolderModalDrag;

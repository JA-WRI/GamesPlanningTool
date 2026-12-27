// AI contribution: more than 50% AI-generated code
'use client';

import { FolderResource, Resource } from '@/features/resources/types/resource';
import { isPointInsidePanel } from '@/features/resources/utilities/folderModalDragHelpers';
import type {
  FolderModalDragContext,
  PointerDragState,
} from './useFolderModalDrag';

function ensurePointerDragStarted(
  ctx: FolderModalDragContext,
  e: PointerEvent,
) {
  const drag = ctx.pointerDragRef.current;
  if (!drag) return false;
  if (!drag.started) {
    const dx = e.clientX - drag.startX;
    const dy = e.clientY - drag.startY;
    if (Math.abs(dx) + Math.abs(dy) < 5) return false;
    drag.started = true;
    ctx.setIsEditingFolder(true);
    ctx.setPointerDragIds(drag.ids);
    ctx.draggedCardIdRef.current = drag.ids[0];
  }
  if (ctx.ghostRef.current) {
    ctx.ghostRef.current.style.transform = `translate(${e.clientX + 12}px, ${e.clientY - 12}px)`;
  }
  return true;
}

function updateOutsidePanelState(ctx: FolderModalDragContext, e: PointerEvent) {
  const isInsidePanel = ctx.hasExitedWindowRef.current
    ? false
    : isPointInsidePanel(ctx.modalPanelRef.current, e.clientX, e.clientY);
  if (!ctx.pointerDragRef.current?.started) return;

  if (isInsidePanel && !ctx.hasEnteredWindowRef.current) {
    ctx.hasEnteredWindowRef.current = true;
  }

  if (
    !isInsidePanel &&
    ctx.hasEnteredWindowRef.current &&
    !ctx.isDraggingOutsideRef.current
  ) {
    ctx.isDraggingOutsideRef.current = true;
    ctx.setIsDraggingOutside(true);
    ctx.setHasExitedWindow(true);
    ctx.hasExitedWindowRef.current = true;
  } else if (
    isInsidePanel &&
    ctx.isDraggingOutsideRef.current &&
    !ctx.hasExitedWindowRef.current
  ) {
    ctx.isDraggingOutsideRef.current = false;
    ctx.setIsDraggingOutside(false);
    ctx.onPointerHoverMainPage?.(-1, -1, []);
  }
}

function handleOutsidePointerMove(
  ctx: FolderModalDragContext,
  e: PointerEvent,
  drag: PointerDragState,
  elem: Element,
) {
  const targetElem = elem.closest('[data-resource-id]');
  const targetId = targetElem?.getAttribute('data-resource-id');
  if (targetId) {
    ctx.setPointerDropTarget(targetId);
    ctx.pointerDropTargetRef.current = targetId;
  } else {
    ctx.setPointerDropTarget('__backdrop__');
    ctx.pointerDropTargetRef.current = '__backdrop__';
  }
  ctx.setDropTargetFolderId(null);
  ctx.dropTargetFolderIdRef.current = null;
  ctx.clearSpringTimer();
  ctx.onPointerHoverMainPage?.(e.clientX, e.clientY, drag.ids);
}

function handleBackDropTarget(ctx: FolderModalDragContext, elem: Element) {
  const backArrow = elem.closest('[data-folder-nav="back"]');
  if (backArrow && !backArrow.hasAttribute('disabled')) {
    if (ctx.deadDropTargetRef.current === '__back__') {
      ctx.setPointerDropTarget(null);
      ctx.pointerDropTargetRef.current = null;
      ctx.setDropTargetFolderId(null);
      ctx.dropTargetFolderIdRef.current = null;
    } else {
      ctx.setPointerDropTarget('__back__');
      ctx.pointerDropTargetRef.current = '__back__';
      ctx.setDropTargetFolderId(null);
      ctx.dropTargetFolderIdRef.current = null;
      if (!ctx.springTimerRef.current) {
        backArrow.classList.add('bg-white/30', 'scale-110');
        ctx.springTimerRef.current = setTimeout(() => {
          ctx.springTimerRef.current = null;
          ctx.lastNavigatedRef.current = Date.now();
          ctx.deadDropTargetRef.current = '__back__';
          ctx.setCurrentFolderId((prevId) => {
            const curFolder = ctx.allResources.find((r) => r.id === prevId) as
              FolderResource | undefined;
            if (curFolder?.parentId) return curFolder.parentId;
            return prevId;
          });
        }, 800);
      }
      return true;
    }
  } else {
    const backBtn = ctx.modalPanelRef.current?.querySelector(
      '[data-folder-nav="back"]',
    );
    backBtn?.classList.remove('bg-white/30', 'scale-110');
    if (ctx.deadDropTargetRef.current === '__back__') {
      ctx.deadDropTargetRef.current = null;
    }
  }
  return false;
}

function handleBreadcrumbDropTarget(
  ctx: FolderModalDragContext,
  elem: Element,
) {
  const breadcrumbEl = elem.closest('[data-breadcrumb-id]');
  if (breadcrumbEl) {
    const bcId = breadcrumbEl.getAttribute('data-breadcrumb-id');
    if (ctx.deadDropTargetRef.current === `__breadcrumb__${bcId}`) {
      ctx.setPointerDropTarget(null);
      ctx.pointerDropTargetRef.current = null;
      ctx.setDropTargetFolderId(null);
      ctx.dropTargetFolderIdRef.current = null;
    } else {
      ctx.setPointerDropTarget(`__breadcrumb__${bcId}`);
      ctx.pointerDropTargetRef.current = `__breadcrumb__${bcId}`;
      ctx.setDropTargetFolderId(null);
      ctx.dropTargetFolderIdRef.current = null;
      if (!ctx.springTimerRef.current && bcId) {
        breadcrumbEl.classList.add('bg-white/30', 'rounded', 'px-1');
        ctx.springTimerRef.current = setTimeout(() => {
          ctx.springTimerRef.current = null;
          ctx.lastNavigatedRef.current = Date.now();
          ctx.deadDropTargetRef.current = `__breadcrumb__${bcId}`;
          ctx.setCurrentFolderId(bcId);
        }, 800);
      }
      return true;
    }
  } else {
    ctx.modalPanelRef.current
      ?.querySelectorAll('[data-breadcrumb-id]')
      .forEach((el) => {
        el.classList.remove('bg-white/30', 'rounded', 'px-1');
      });
    if (ctx.deadDropTargetRef.current?.startsWith('__breadcrumb__')) {
      ctx.deadDropTargetRef.current = null;
    }
  }
  return false;
}

function isFolderSelfOrDescendant(
  allResources: Resource[],
  movingIds: string[],
  folderId: string,
): boolean {
  if (movingIds.includes(folderId)) return true;
  const targetItem = allResources.find((r) => r.id === folderId);
  if (targetItem?.parentId) {
    return isFolderSelfOrDescendant(
      allResources,
      movingIds,
      targetItem.parentId,
    );
  }
  return false;
}

function handleFolderTargetHover(
  ctx: FolderModalDragContext,
  drag: PointerDragState,
  targetId: string,
) {
  if (isFolderSelfOrDescendant(ctx.allResources, drag.ids, targetId)) {
    ctx.clearSpringTimer();
    ctx.clearDropTargets();
    return;
  }
  if (ctx.deadDropTargetRef.current === targetId) {
    ctx.clearDropTargets();
    return;
  }
  ctx.setDropTargetFolderId(targetId);
  ctx.dropTargetFolderIdRef.current = targetId;

  if (!ctx.springTimerRef.current) {
    ctx.springTimerRef.current = setTimeout(() => {
      ctx.springTimerRef.current = null;
      ctx.lastNavigatedRef.current = Date.now();
      ctx.deadDropTargetRef.current = targetId;
      ctx.setCurrentFolderId(targetId);
      ctx.clearDropTargets();
    }, 800);
  }
}

function handlePointerTargetCard(
  ctx: FolderModalDragContext,
  e: PointerEvent,
  drag: PointerDragState,
  elem: Element,
) {
  const targetCard = elem.closest('[data-folder-item-id]');
  if (!targetCard) {
    ctx.clearSpringTimer();
    ctx.clearDropTargets();
    return;
  }
  const targetId = targetCard.getAttribute('data-folder-item-id');
  const targetType = targetCard.getAttribute('data-resource-type');
  if (!targetId || drag.ids.includes(targetId)) {
    ctx.clearSpringTimer();
    ctx.clearDropTargets();
    return;
  }
  if (targetType === 'folder') {
    handleFolderTargetHover(ctx, drag, targetId);
    return;
  }

  ctx.clearSpringTimer();
  ctx.clearDropTargets();
  if (drag.ids.length === 1 && ctx.selectedIds.size === 0) {
    const rect = targetCard.getBoundingClientRect();
    ctx.handleReorderInject(e.clientX, targetId, drag.ids, rect);
  }
}

export function handleFolderModalPointerMove(
  ctx: FolderModalDragContext,
  e: PointerEvent,
) {
  if (!ensurePointerDragStarted(ctx, e)) return;
  const drag = ctx.pointerDragRef.current;
  if (!drag) return;
  updateOutsidePanelState(ctx, e);
  const elem = document.elementFromPoint(e.clientX, e.clientY);
  if (!elem) return;
  if (ctx.isDraggingOutsideRef.current) {
    handleOutsidePointerMove(ctx, e, drag, elem);
    return;
  }
  if (handleBackDropTarget(ctx, elem)) return;
  if (handleBreadcrumbDropTarget(ctx, elem)) return;
  handlePointerTargetCard(ctx, e, drag, elem);
}

function handlePointerUpOutside(
  ctx: FolderModalDragContext,
  drag: PointerDragState,
  e: PointerEvent,
) {
  const elem = document.elementFromPoint(e.clientX, e.clientY);
  const targetElem = elem?.closest('[data-resource-id]');
  const targetId = targetElem?.getAttribute('data-resource-id');
  ctx.onDropOnMainPage?.(drag.ids, targetId || null);
  ctx.onPointerHoverMainPage?.(-1, -1, [], true);
  ctx.onClose();
  ctx.draggedCardIdRef.current = null;
  ctx.setPointerDragIds([]);
  ctx.pointerDragRef.current = null;
  ctx.isDraggingOutsideRef.current = false;
  ctx.setIsDraggingOutside(false);
  ctx.setPointerDropTarget(null);
  ctx.pointerDropTargetRef.current = null;
}

function reorderCombinedOnDrop(
  ctx: FolderModalDragContext,
  drag: PointerDragState,
) {
  const existingIds = new Set(ctx.localOrderedRef.current.map((r) => r.id));
  const itemsToAdd = drag.ids
    .filter((id) => !existingIds.has(id))
    .map((id) => ctx.allResources.find((r) => r.id === id))
    .filter(Boolean) as Resource[];
  const combined = [...ctx.localOrderedRef.current, ...itemsToAdd];
  const updatedChildren = combined.map((r) =>
    drag.ids.includes(r.id)
      ? { ...r, parentId: ctx.currentFolderId || undefined }
      : r,
  );
  ctx.onReorderInFolder(ctx.currentFolderId, updatedChildren);
  ctx.setIsEditingFolder(false);
}

function applyPointerUpDrop(
  ctx: FolderModalDragContext,
  drag: PointerDragState,
) {
  const justNavigated = Date.now() - ctx.lastNavigatedRef.current < 500;
  let activePointerTarget = ctx.pointerDropTargetRef.current;
  if (activePointerTarget === ctx.deadDropTargetRef.current) {
    activePointerTarget = null;
  }
  let activeFolderTarget = ctx.dropTargetFolderIdRef.current;
  if (activeFolderTarget === ctx.deadDropTargetRef.current) {
    activeFolderTarget = null;
  }

  if (!justNavigated && activePointerTarget?.startsWith('__breadcrumb__')) {
    const bcId = activePointerTarget.replace('__breadcrumb__', '');
    ctx.onMoveResourceToFolder(drag.ids, bcId);
    ctx.setIsEditingFolder(false);
    return;
  }
  if (!justNavigated && activePointerTarget === '__back__') {
    const curFolder = ctx.allResources.find(
      (r) => r.id === ctx.currentFolderId,
    ) as FolderResource | undefined;
    ctx.onMoveResourceToFolder(drag.ids, curFolder?.parentId || null);
    ctx.setIsEditingFolder(false);
    return;
  }
  if (activePointerTarget === '__backdrop__') {
    ctx.onMoveResourceToFolder(drag.ids, null);
    ctx.setIsEditingFolder(false);
  } else if (activeFolderTarget) {
    ctx.onMoveResourceToFolder(drag.ids, activeFolderTarget);
    ctx.setIsEditingFolder(false);
  } else {
    reorderCombinedOnDrop(ctx, drag);
  }
}

function finishPointerUpInside(ctx: FolderModalDragContext) {
  ctx.clearDropTargets();
  ctx.draggedCardIdRef.current = null;
  ctx.setPointerDragIds([]);
  ctx.pointerDragRef.current = null;
  ctx.justDraggedRef.current = true;
  setTimeout(() => {
    ctx.justDraggedRef.current = false;
  }, 100);
}

export function handleFolderModalPointerUp(
  ctx: FolderModalDragContext,
  e: PointerEvent,
) {
  const drag = ctx.pointerDragRef.current;
  if (!drag || !drag.started) {
    ctx.pointerDragRef.current = null;
    return;
  }
  const isInsidePanel = isPointInsidePanel(
    ctx.modalPanelRef.current,
    e.clientX,
    e.clientY,
  );
  ctx.clearSpringTimer();
  if (!isInsidePanel) {
    handlePointerUpOutside(ctx, drag, e);
    return;
  }
  applyPointerUpDrop(ctx, drag);
  finishPointerUpInside(ctx);
}

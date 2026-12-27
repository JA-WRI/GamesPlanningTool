// 50% or more AI-generated
'use client';

import React, { useState, useRef, useEffect } from 'react';
import { Resource, FolderResource } from '@/features/resources/types/resource';
import { hasSameResourceOrder } from '@/features/resources/utilities/resourceHelpers';

interface UseResourcesDragAndDropProps {
  filteredResources: Resource[];
  allResources: Resource[];
  isReadOnly: boolean;
  selectedIds: Set<string>;
  onMoveResourceToFolder: (
    resourceId: string,
    targetFolderId: string | null,
  ) => void;
  onReorderResources: (orderedResources: Resource[]) => void;
  showToast: (msg: string) => void;
  setActiveDirectoryFolder: (folder: FolderResource | null) => void;
  setIsEditing: (isEditing: boolean) => void;
}

function useResourcesDragState(filteredResources: Resource[]) {
  const [localOrderedResources, setLocalOrderedResources] =
    useState<Resource[]>(filteredResources);
  const localOrderedRef = useRef<Resource[]>(filteredResources);
  const [draggedCardId, setDraggedCardId] = useState<string | null>(null);
  const draggedCardIdRef = useRef<string | null>(null);
  const [externalPointerDraggedIds, setExternalPointerDraggedIds] = useState<
    string[]
  >([]);
  const externalPointerDraggedIdsRef = useRef<string[]>([]);
  const [hoverFolderDropTargetId, setHoverFolderDropTargetId] = useState<
    string | null
  >(null);
  const hoverFolderDropTargetIdRef = useRef<string | null>(null);
  const dragDroppedSuccessfullyRef = useRef(false);
  const droppedInFolderRef = useRef(false);

  useEffect(() => {
    if (!draggedCardIdRef.current) {
      setLocalOrderedResources(filteredResources);
      localOrderedRef.current = filteredResources;
    }
  }, [filteredResources]);

  return {
    localOrderedResources,
    setLocalOrderedResources,
    localOrderedRef,
    draggedCardId,
    setDraggedCardId,
    draggedCardIdRef,
    externalPointerDraggedIds,
    setExternalPointerDraggedIds,
    externalPointerDraggedIdsRef,
    hoverFolderDropTargetId,
    setHoverFolderDropTargetId,
    hoverFolderDropTargetIdRef,
    dragDroppedSuccessfullyRef,
    droppedInFolderRef,
  };
}

type ResourcesDragContext = UseResourcesDragAndDropProps &
  ReturnType<typeof useResourcesDragState> & {
    springLoadTimeoutRef: React.MutableRefObject<NodeJS.Timeout | null>;
  };

function startResourceDrag(
  ctx: ResourcesDragContext,
  e: React.DragEvent,
  id: string,
) {
  if (ctx.isReadOnly || ctx.selectedIds.size > 0) {
    e.preventDefault();
    return;
  }
  ctx.draggedCardIdRef.current = id;
  ctx.setDraggedCardId(id);
  ctx.setIsEditing(true);
  ctx.dragDroppedSuccessfullyRef.current = false;
  ctx.droppedInFolderRef.current = false;
  e.dataTransfer.effectAllowed = 'move';
  e.dataTransfer.setData('text/plain', id);
}

function isWithinFolderHoverZone(
  currentHoverId: string | null,
  targetId: string,
  relativeX: number,
) {
  const isCurrentlyHoveredFolder = currentHoverId === targetId;
  const minX = isCurrentlyHoveredFolder ? 0.05 : 0.15;
  const maxX = isCurrentlyHoveredFolder ? 0.95 : 0.85;
  return relativeX >= minX && relativeX <= maxX;
}

function scheduleFolderSpringLoad(
  ctx: ResourcesDragContext,
  targetId: string,
  targetResource?: Resource,
) {
  ctx.setHoverFolderDropTargetId(targetId);
  ctx.hoverFolderDropTargetIdRef.current = targetId;
  if (ctx.springLoadTimeoutRef.current) {
    clearTimeout(ctx.springLoadTimeoutRef.current);
  }
  ctx.springLoadTimeoutRef.current = setTimeout(() => {
    const resource =
      targetResource ??
      ctx.localOrderedRef.current.find((r) => r.id === targetId);
    if (resource) {
      ctx.setActiveDirectoryFolder({ ...resource } as FolderResource);
    }
    ctx.setHoverFolderDropTargetId(null);
    ctx.hoverFolderDropTargetIdRef.current = null;
  }, 600);
}

function clearFolderHover(
  ctx: ResourcesDragContext,
  resetTimerHandle: boolean,
) {
  ctx.setHoverFolderDropTargetId(null);
  ctx.hoverFolderDropTargetIdRef.current = null;
  if (ctx.springLoadTimeoutRef.current) {
    clearTimeout(ctx.springLoadTimeoutRef.current);
    if (resetTimerHandle) ctx.springLoadTimeoutRef.current = null;
  }
}

function reorderOnDragOver(
  currentList: Resource[],
  sourceId: string,
  targetId: string,
  clientX: number,
  midX: number,
) {
  const sourceIdx = currentList.findIndex((r) => r.id === sourceId);
  const targetIdx = currentList.findIndex((r) => r.id === targetId);
  if (sourceIdx === -1 || targetIdx === -1 || sourceIdx === targetIdx) {
    return currentList;
  }
  if (sourceIdx < targetIdx && clientX < midX) return currentList;
  if (sourceIdx > targetIdx && clientX > midX) return currentList;
  const updated = [...currentList];
  const [movedItem] = updated.splice(sourceIdx, 1);
  updated.splice(targetIdx, 0, movedItem);
  return updated;
}

function handleResourceDragOver(
  ctx: ResourcesDragContext,
  e: React.DragEvent,
  targetId: string,
) {
  if (ctx.isReadOnly) return;
  e.preventDefault();
  e.dataTransfer.dropEffect = 'move';
  const sourceId = ctx.draggedCardIdRef.current;
  if (!sourceId || sourceId === targetId) return;

  const targetResource = ctx.localOrderedResources.find(
    (r) => r.id === targetId,
  );
  if (targetResource?.type === 'folder') {
    const rect = e.currentTarget.getBoundingClientRect();
    const relativeX = (e.clientX - rect.left) / rect.width;
    if (
      isWithinFolderHoverZone(
        ctx.hoverFolderDropTargetIdRef.current,
        targetId,
        relativeX,
      )
    ) {
      if (ctx.hoverFolderDropTargetIdRef.current !== targetId) {
        scheduleFolderSpringLoad(ctx, targetId, targetResource);
      }
      return;
    }
  }

  clearFolderHover(ctx, true);
  if (ctx.selectedIds.size === 0) {
    const rect = e.currentTarget.getBoundingClientRect();
    const midX = rect.left + rect.width / 2;
    ctx.setLocalOrderedResources((currentList) => {
      const updated = reorderOnDragOver(
        currentList,
        sourceId,
        targetId,
        e.clientX,
        midX,
      );
      if (updated !== currentList) ctx.localOrderedRef.current = updated;
      return updated;
    });
  }
}

function dropResource(
  ctx: ResourcesDragContext,
  e: React.DragEvent,
  targetId?: string,
) {
  if (ctx.isReadOnly) return;
  e.preventDefault();
  ctx.dragDroppedSuccessfullyRef.current = true;
  const itemToMove = ctx.draggedCardIdRef.current;
  const folderDropTarget =
    ctx.hoverFolderDropTargetId ||
    (targetId &&
    ctx.localOrderedResources.find((r) => r.id === targetId)?.type === 'folder'
      ? targetId
      : null);

  if (folderDropTarget && itemToMove && itemToMove !== folderDropTarget) {
    ctx.onMoveResourceToFolder(itemToMove, folderDropTarget);
    ctx.showToast('Moved item into folder');
  } else if (itemToMove && ctx.selectedIds.size === 0) {
    ctx.onReorderResources(ctx.localOrderedRef.current);
  }
  ctx.setDraggedCardId(null);
  ctx.draggedCardIdRef.current = null;
  ctx.setHoverFolderDropTargetId(null);
  ctx.setActiveDirectoryFolder(null);
  ctx.setIsEditing(false);
}

function finishResourceDrag(ctx: ResourcesDragContext) {
  if (!ctx.dragDroppedSuccessfullyRef.current) {
    ctx.setLocalOrderedResources(ctx.filteredResources);
    ctx.localOrderedRef.current = ctx.filteredResources;
  }
  ctx.setDraggedCardId(null);
  ctx.draggedCardIdRef.current = null;
  ctx.setHoverFolderDropTargetId(null);
  if (!ctx.droppedInFolderRef.current) {
    ctx.setActiveDirectoryFolder(null);
  }
  ctx.droppedInFolderRef.current = false;
  ctx.setIsEditing(false);
}

function syncExternalPointerDraggedIds(
  ctx: ResourcesDragContext,
  draggedIds: string[],
) {
  if (
    ctx.externalPointerDraggedIdsRef.current.join(',') !== draggedIds.join(',')
  ) {
    ctx.externalPointerDraggedIdsRef.current = draggedIds;
    ctx.setExternalPointerDraggedIds(draggedIds);
  }
}

function resetFilteredOrderIfNeeded(ctx: ResourcesDragContext) {
  ctx.setLocalOrderedResources((currentList) => {
    if (hasSameResourceOrder(currentList, ctx.filteredResources)) {
      return currentList;
    }
    ctx.localOrderedRef.current = ctx.filteredResources;
    return ctx.filteredResources;
  });
}

function injectDraggedResourcesAtTarget(
  ctx: ResourcesDragContext,
  draggedIds: string[],
  targetId: string,
  insertAfter: boolean,
) {
  ctx.setLocalOrderedResources((currentList) => {
    const newList = currentList.filter((r) => !draggedIds.includes(r.id));
    const targetIdx = newList.findIndex((r) => r.id === targetId);
    if (targetIdx === -1) return currentList;
    const itemsToInject = draggedIds
      .map((id) => ctx.allResources.find((r) => r.id === id))
      .filter(Boolean) as Resource[];
    if (itemsToInject.length === 0) return currentList;
    newList.splice(targetIdx + (insertAfter ? 1 : 0), 0, ...itemsToInject);
    if (hasSameResourceOrder(newList, currentList)) return currentList;
    ctx.localOrderedRef.current = newList;
    return newList;
  });
}

function handleMainPagePointerHover(
  ctx: ResourcesDragContext,
  clientX: number,
  clientY: number,
  draggedIds: string[],
  dropped?: boolean,
) {
  syncExternalPointerDraggedIds(ctx, draggedIds);
  if (draggedIds.length === 0) {
    if (!dropped) resetFilteredOrderIfNeeded(ctx);
    return;
  }

  const elem = document.elementFromPoint(clientX, clientY);
  const targetCard = elem?.closest('[data-resource-id]');
  const targetId = targetCard?.getAttribute('data-resource-id');
  const targetType = targetCard?.getAttribute('data-resource-type');
  if (!targetCard || !targetId || draggedIds.includes(targetId)) {
    if (ctx.hoverFolderDropTargetIdRef.current !== null) {
      clearFolderHover(ctx, false);
    }
    return;
  }

  const rect = targetCard.getBoundingClientRect();
  const relativeX = (clientX - rect.left) / rect.width;
  if (
    targetType === 'folder' &&
    isWithinFolderHoverZone(
      ctx.hoverFolderDropTargetIdRef.current,
      targetId,
      relativeX,
    )
  ) {
    if (ctx.hoverFolderDropTargetIdRef.current !== targetId) {
      scheduleFolderSpringLoad(ctx, targetId);
    }
    return;
  }

  if (ctx.hoverFolderDropTargetIdRef.current !== null) {
    clearFolderHover(ctx, false);
  }
  const midX = rect.left + rect.width / 2;
  injectDraggedResourcesAtTarget(ctx, draggedIds, targetId, clientX > midX);
}

export function useResourcesDragAndDrop({
  filteredResources,
  allResources,
  isReadOnly,
  selectedIds,
  onMoveResourceToFolder,
  onReorderResources,
  showToast,
  setActiveDirectoryFolder,
  setIsEditing,
}: UseResourcesDragAndDropProps) {
  const state = useResourcesDragState(filteredResources);
  const springLoadTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const ctx: ResourcesDragContext = {
    filteredResources,
    allResources,
    isReadOnly,
    selectedIds,
    onMoveResourceToFolder,
    onReorderResources,
    showToast,
    setActiveDirectoryFolder,
    setIsEditing,
    ...state,
    springLoadTimeoutRef,
  };

  return {
    ...state,
    handleDragStart: (e: React.DragEvent, id: string) =>
      startResourceDrag(ctx, e, id),
    handleDragOver: (e: React.DragEvent, targetId: string) =>
      handleResourceDragOver(ctx, e, targetId),
    handleDrop: (e: React.DragEvent, targetId?: string) =>
      dropResource(ctx, e, targetId),
    handleDragEnd: () => finishResourceDrag(ctx),
    handlePointerHoverMainPage: (
      clientX: number,
      clientY: number,
      draggedIds: string[],
      dropped?: boolean,
    ) => handleMainPagePointerHover(ctx, clientX, clientY, draggedIds, dropped),
  };
}

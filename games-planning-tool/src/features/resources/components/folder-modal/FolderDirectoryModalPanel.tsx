// AI contribution: more than 50% AI-generated code
'use client';

import React from 'react';
import type { FolderDirectoryViewContext } from '../FolderDirectoryModal';
import { EditCategoriesModal } from '../EditCategoriesModal';
import { FolderDragGhost } from './FolderDragGhost';
import {
  FolderModalContent,
  FolderChildContext,
} from './FolderDirectoryModalContent';
import { FolderModalHeader } from './FolderModalHeader';
import { FolderModalToolbar } from './FolderModalToolbar';

function handleBackdropDragOver(
  ctx: FolderDirectoryViewContext,
  e: React.DragEvent<HTMLButtonElement>,
) {
  e.preventDefault();
  e.stopPropagation();
  e.dataTransfer.dropEffect = 'move';
  if (!ctx.externalDraggedId) return;
  if (ctx.dropTargetFolderIdRef.current === '__backdrop__') return;
  ctx.setDropTargetFolderId('__backdrop__');
  ctx.dropTargetFolderIdRef.current = '__backdrop__';
  ctx.clearSpringTimer();
  ctx.springTimerRef.current = setTimeout(() => {
    ctx.springTimerRef.current = null;
    ctx.onClose();
  }, 800);
}

function handleBackdropDrop(
  ctx: FolderDirectoryViewContext,
  e: React.DragEvent<HTMLButtonElement>,
) {
  e.preventDefault();
  e.stopPropagation();
  if (ctx.isReadOnly) return;
  const draggedId = e.dataTransfer.getData('text/plain');
  if (draggedId) {
    ctx.onMoveResourceToFolder([draggedId], ctx.currentFolderId);
  }
}

function FolderDirectoryBackdrop({
  context,
}: {
  context: FolderDirectoryViewContext;
}) {
  return (
    <button
      type="button"
      tabIndex={-1}
      aria-label="Close dialog"
      className="fixed inset-0 bg-black/60 backdrop-blur-xs animate-in fade-in cursor-default border-none"
      onClick={context.onClose}
      onDragOver={(e) => handleBackdropDragOver(context, e)}
      onDrop={(e) => handleBackdropDrop(context, e)}
    />
  );
}

function handlePanelDragOver(
  ctx: FolderDirectoryViewContext,
  e: React.DragEvent<HTMLDivElement>,
) {
  e.preventDefault();
  e.stopPropagation();
  e.dataTransfer.dropEffect = 'move';
  if (!ctx.externalDraggedId) return;
  const cardEl = (e.target as HTMLElement).closest('[data-resource-id]');
  const targetId = cardEl?.getAttribute('data-resource-id');
  const targetType = cardEl?.getAttribute('data-resource-type');
  if (targetId && targetId !== ctx.externalDraggedId) {
    if (targetType === 'folder') {
      if (ctx.dropTargetFolderIdRef.current !== targetId) {
        ctx.setDropTargetFolderId(targetId);
        ctx.dropTargetFolderIdRef.current = targetId;
        ctx.clearSpringTimer();
        ctx.springTimerRef.current = setTimeout(() => {
          ctx.springTimerRef.current = null;
          ctx.setCurrentFolderId(targetId);
          ctx.setDropTargetFolderId(null);
          ctx.dropTargetFolderIdRef.current = null;
        }, 800);
      }
      return;
    }
    if (ctx.dropTargetFolderIdRef.current !== null) {
      ctx.clearSpringTimer();
      ctx.setDropTargetFolderId(null);
      ctx.dropTargetFolderIdRef.current = null;
    }
    const rect = cardEl!.getBoundingClientRect();
    ctx.handleReorderInject(e.clientX, targetId, [ctx.externalDraggedId], rect);
  } else if (!targetId && ctx.dropTargetFolderIdRef.current !== null) {
    ctx.clearSpringTimer();
    ctx.setDropTargetFolderId(null);
    ctx.dropTargetFolderIdRef.current = null;
  }
}

function handlePanelDrop(
  ctx: FolderDirectoryViewContext,
  e: React.DragEvent<HTMLDivElement>,
) {
  e.preventDefault();
  e.stopPropagation();
  if (ctx.isReadOnly) return;
  const draggedId = e.dataTransfer.getData('text/plain');
  if (!draggedId) return;
  const cardEl = (e.target as HTMLElement).closest('[data-resource-id]');
  let targetFolder = ctx.currentFolderId;
  if (cardEl) {
    const resId = cardEl.getAttribute('data-resource-id');
    const resType = cardEl.getAttribute('data-resource-type');
    if (resId && resType === 'folder') targetFolder = resId;
  }
  if (
    targetFolder === ctx.currentFolderId &&
    ctx.localOrderedRef.current.some((r) => r.id === draggedId)
  ) {
    const updatedChildren = ctx.localOrderedRef.current.map((r) =>
      r.id === draggedId ? { ...r, parentId: targetFolder || undefined } : r,
    );
    ctx.onReorderInFolder?.(ctx.currentFolder.id, updatedChildren);
  } else {
    ctx.onMoveResourceToFolder([draggedId], targetFolder);
  }
}

function getModalWrapperClassName(
  hasExitedWindow: boolean,
  isDraggingOutside: boolean,
  pointerDragCount: number,
) {
  if (hasExitedWindow) return 'hidden';
  if (isDraggingOutside) return 'opacity-20 pointer-events-none';
  if (pointerDragCount > 0) return 'pointer-events-none';
  return '';
}

function getModalPanelClassName(
  hasExitedWindow: boolean,
  isDraggingOutside: boolean,
) {
  if (hasExitedWindow) return 'hidden';
  if (isDraggingOutside) {
    return 'opacity-50 ring-4 ring-primary scale-95 pointer-events-none';
  }
  return 'pointer-events-auto';
}

function FolderDirectoryPanelHeader({
  context,
}: {
  context: FolderDirectoryViewContext;
}) {
  return (
    <FolderModalHeader
      currentFolder={context.currentFolder}
      breadcrumbs={context.breadcrumbs}
      editingNameId={context.editingNameId}
      editNameValue={context.editNameValue}
      setEditNameValue={context.setEditNameValue}
      setEditingNameId={context.setEditingNameId}
      committedRef={context.committedRef}
      onRenameResource={context.onRenameResource}
      onClose={context.onClose}
      onNavigateFolder={context.navigateToFolder}
      isReadOnly={context.isReadOnly}
    />
  );
}

function FolderDirectoryPanelToolbar({
  context,
}: {
  context: FolderDirectoryViewContext;
}) {
  return (
    <FolderModalToolbar
      isReadOnly={context.isReadOnly}
      currentFolder={context.currentFolder}
      isEditingFolder={context.isEditingFolder}
      setIsEditingFolder={context.setIsEditingFolder}
      selectedIds={context.selectedIds}
      setSelectedIds={context.setSelectedIds}
      isEditingCategories={context.isEditingCategories}
      setIsEditingCategories={context.setIsEditingCategories}
      isCreatingFolder={context.isCreatingFolder}
      setIsCreatingFolder={context.setIsCreatingFolder}
      newFolderName={context.newFolderName}
      setNewFolderName={context.setNewFolderName}
      onAddResourceToFolder={context.onAddResourceToFolder}
      onDeleteResources={context.onDeleteResources}
      onCategoriesChange={context.onCategoriesChange}
      handleCreateFolderSubmit={context.handleCreateFolderSubmit}
    />
  );
}

function buildFolderChildContext(
  context: FolderDirectoryViewContext,
): FolderChildContext {
  return {
    allResources: context.allResources,
    selectedIds: context.selectedIds,
    isEditingFolder: context.isEditingFolder,
    isSearchActive: context.isSearchActive,
    canInteract: context.canInteract,
    dropTargetFolderId: context.dropTargetFolderId,
    pointerDragIds: context.pointerDragIds,
    externalDraggedId: context.externalDraggedId,
    isReadOnly: context.isReadOnly,
    handleToggleSelect: context.handleToggleSelect,
    handleSweepPointerDown: context.handleSweepPointerDown,
    handleCardPointerDown: context.handleCardPointerDown,
    startPointerDrag: context.startPointerDrag,
    handleItemClick: context.handleItemClick,
    onRenameResource: context.onRenameResource,
    onEditCategories: (resource) => context.setCategoryEditResource(resource),
  };
}

function FolderDirectoryPanelContent({
  context,
}: {
  context: FolderDirectoryViewContext;
}) {
  return (
    <FolderModalContent
      contentRef={context.contentRef}
      searchQuery={context.searchQuery}
      setSearchQuery={context.setSearchQuery}
      isSearchActive={context.isSearchActive}
      includeNested={context.includeNested}
      setIncludeNested={context.setIncludeNested}
      isReadOnly={context.isReadOnly}
      localOrderedChildren={context.localOrderedChildren}
      displayedChildren={context.displayedChildren}
      childContext={buildFolderChildContext(context)}
    />
  );
}

function FolderDirectoryPanel({
  context,
}: {
  context: FolderDirectoryViewContext;
}) {
  const { modalPanelRef, hasExitedWindow, isDraggingOutside } = context;
  return (
    <div
      ref={modalPanelRef}
      style={{ backgroundColor: '#FEFAF6' }}
      className={`relative w-full max-w-5xl h-[80vh] flex flex-col bg-[#FEFAF6] rounded-2xl shadow-2xl border border-neutral-200 overflow-hidden z-10 transition-all duration-300 ${getModalPanelClassName(hasExitedWindow, isDraggingOutside)}`}
      onDragOver={(e) => handlePanelDragOver(context, e)}
      onDrop={(e) => handlePanelDrop(context, e)}
    >
      <FolderDirectoryPanelHeader context={context} />
      <FolderDirectoryPanelToolbar context={context} />
      <FolderDirectoryPanelContent context={context} />
    </div>
  );
}

function FolderDirectoryDialog({
  context,
}: {
  context: FolderDirectoryViewContext;
}) {
  const {
    modalWrapperRef,
    hasExitedWindow,
    isDraggingOutside,
    pointerDragIds,
  } = context;
  return (
    <div
      ref={modalWrapperRef}
      role="dialog"
      aria-modal="true"
      aria-labelledby="folder-directory-title"
      className={`fixed inset-0 z-50 flex items-center justify-center p-4 transition-all duration-300 ${getModalWrapperClassName(hasExitedWindow, isDraggingOutside, pointerDragIds.length)}`}
    >
      <FolderDirectoryBackdrop context={context} />
      <FolderDirectoryPanel context={context} />
    </div>
  );
}

function FolderDirectoryModalOverlays({
  context,
}: {
  context: FolderDirectoryViewContext;
}) {
  return (
    <>
      <FolderDragGhost
        ghostRef={context.ghostRef}
        pointerDragIds={context.pointerDragIds}
        allResources={context.allResources}
        isDraggingOutside={context.isDraggingOutside}
        pointerDropTarget={context.pointerDropTarget}
      />
      {context.categoryEditResource && (
        <EditCategoriesModal
          resource={context.categoryEditResource}
          nsoCategories={context.nsoCategories}
          onClose={() => context.setCategoryEditResource(null)}
          onSave={(id, cats) => {
            context.onCategoriesChange?.(id, cats);
            context.setCategoryEditResource(null);
          }}
        />
      )}
    </>
  );
}

export function FolderDirectoryModalView({
  context,
}: {
  context: FolderDirectoryViewContext;
}) {
  return (
    <>
      <FolderDirectoryDialog context={context} />
      <FolderDirectoryModalOverlays context={context} />
    </>
  );
}

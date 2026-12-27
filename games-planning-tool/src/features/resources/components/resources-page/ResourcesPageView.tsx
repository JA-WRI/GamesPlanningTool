// AI contribution: more than 50% AI-generated code
'use client';

import React from 'react';
import { FolderResource, Resource } from '@/features/resources/types/resource';
import { getDescendantResourceIds } from '@/lib/resources-data';
import { ResourceCardProps } from '@/features/resources/hooks/useResourceCardInteractions';
import { AddResourceModal } from '../AddResourceModal';
import { ResourceDetailModal } from '../ResourceDetailModal';
import { FolderDirectoryModal } from '../FolderDirectoryModal';
import { EditCategoriesModal } from '../EditCategoriesModal';
import { ResourceCard } from '../ResourceCard';
import { ResourcesToolbar } from '../ResourcesToolbar';
import { CreateFolderModal } from '../CreateFolderModal';
import type { ResourcesPageViewContext } from '../ResourcesPageContent';

function ResourcesPageToast({ message }: { message: string }) {
  return (
    <div className="fixed bottom-6 left-1/2 -translate-x-1/2 bg-neutral-900 text-white px-6 py-3 rounded-full shadow-2xl font-medium text-sm z-50 animate-in slide-in-from-bottom-5">
      {message}
    </div>
  );
}

function ResourcesPageToolbarSection({
  context,
}: {
  context: ResourcesPageViewContext;
}) {
  return (
    <ResourcesToolbar
      globalSearch={context.globalSearch}
      setGlobalSearch={context.setGlobalSearch}
      includeNested={context.includeNested}
      setIncludeNested={context.setIncludeNested}
      isEditing={context.isEditing}
      setIsEditing={context.setIsEditing}
      selectedIds={context.selectedIds}
      setSelectedIds={context.setSelectedIds}
      handleDeleteSelected={context.handleDeleteSelected}
      setIsAddModalOpen={context.setIsAddModalOpen}
      setIsCreateFolderModalOpen={context.setIsCreateFolderModalOpen}
      isReadOnly={context.isReadOnly}
    />
  );
}

function buildGridCardHandlers(
  context: ResourcesPageViewContext,
  resource: Resource,
) {
  const toggleSelection = () => {
    if (!context.isReadOnly && !context.justFinishedSweepRef.current) {
      context.handleToggleSelect(resource.id);
    }
  };
  return {
    onToggleSelect: toggleSelection,
    onRoundButtonPointerDown: (e: React.PointerEvent) => {
      if (!context.isReadOnly) {
        context.handleSweepPointerDown(e.clientX, e.clientY, resource.id);
      }
    },
    onRoundButtonClick: toggleSelection,
    onCardPointerDown: (e: React.PointerEvent) => {
      if (!context.isReadOnly) context.handleCardPointerDown(e, resource.id);
    },
  };
}

function buildResourceGridProps(
  context: ResourcesPageViewContext,
  resource: Resource,
): ResourceCardProps {
  return {
    resource,
    isEditing: context.isEditing,
    isSelected: context.selectedIds.has(resource.id),
    canReorder:
      !context.isReadOnly &&
      context.isEditing &&
      context.selectedIds.size === 0 &&
      !context.isNestedSearchActive,
    canDrag:
      !context.isReadOnly &&
      context.selectedIds.size === 0 &&
      !context.isNestedSearchActive,
    isDraggingThisCard:
      context.draggedCardId === resource.id ||
      context.externalPointerDraggedIds.includes(resource.id),
    showRemovalSymbol: false,
    isFolderDropTarget: context.hoverFolderDropTargetId === resource.id,
    itemCount:
      resource.type === 'folder'
        ? getDescendantResourceIds(context.resources, resource.id).length
        : undefined,
    ...buildGridCardHandlers(context, resource),
    onClick: context.handleResourceClick,
    onDragStart: context.handleDragStart,
    onDragOver: context.handleDragOver,
    onDragEnd: context.handleDragEnd,
    onDrop: context.handleDrop,
    onRename: context.isReadOnly ? undefined : context.handleRenameResource,
    onEditCategories: context.isReadOnly
      ? undefined
      : (res) => context.setCategoryEditResource(res),
  };
}

function ResourcesPageGrid({ context }: { context: ResourcesPageViewContext }) {
  const { scrollContainerRef, localOrderedResources, handleDrop } = context;
  return (
    <div
      className="bg-white border border-gray-200 rounded-xl p-4 sm:p-5 relative flex-1"
      ref={scrollContainerRef}
    >
      {localOrderedResources.length === 0 ? (
        <div className="py-10 text-center text-neutral-500 font-medium">
          No resources match your criteria.
        </div>
      ) : (
        <div
          className="grid gap-3 sm:gap-4 items-start pt-2"
          style={{
            gridTemplateColumns: 'repeat(auto-fill, minmax(88px, 1fr))',
          }}
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => handleDrop(e, undefined)}
        >
          {localOrderedResources.map((resource) => (
            <ResourceCard
              key={resource.id}
              {...buildResourceGridProps(context, resource)}
            />
          ))}
        </div>
      )}
    </div>
  );
}

function findSelectedResource(
  resources: Resource[],
  selected: Resource | null,
) {
  if (!selected) return null;
  return resources.find((r) => r.id === selected.id) ?? selected;
}

function ResourcesAddResourceModal({
  context,
}: {
  context: ResourcesPageViewContext;
}) {
  return (
    <AddResourceModal
      isOpen={context.isAddModalOpen}
      preselectedFolderId={context.addResourceFolderId}
      nsoCategories={context.nsoCategories}
      onClose={() => {
        context.setIsAddModalOpen(false);
        context.setAddResourceFolderId(undefined);
      }}
      onAddResource={context.handleAddResource}
    />
  );
}

function ResourcesDetailModal({
  context,
}: {
  context: ResourcesPageViewContext;
}) {
  return (
    <ResourceDetailModal
      resource={findSelectedResource(context.resources, context.detailResource)}
      nsoCategories={context.nsoCategories}
      onClose={() => context.setDetailResource(null)}
      onRename={context.isReadOnly ? undefined : context.handleRenameResource}
      onCategoriesChange={
        context.isReadOnly ? undefined : context.handleCategoriesChange
      }
    />
  );
}

function ResourcesEditCategoriesModal({
  context,
}: {
  context: ResourcesPageViewContext;
}) {
  return (
    <EditCategoriesModal
      resource={findSelectedResource(
        context.resources,
        context.categoryEditResource,
      )}
      nsoCategories={context.nsoCategories}
      onClose={() => context.setCategoryEditResource(null)}
      onSave={context.handleCategoriesChange}
    />
  );
}

function ResourcesCreateFolderModal({
  context,
}: {
  context: ResourcesPageViewContext;
}) {
  return (
    <CreateFolderModal
      isOpen={context.isCreateFolderModalOpen}
      folderName={context.newFolderNameInput}
      setFolderName={context.setNewFolderNameInput}
      onClose={() => context.setIsCreateFolderModalOpen(false)}
      onSubmit={context.handleCreateFolderSubmit}
    />
  );
}

function ResourcesFolderDirectoryModal({
  context,
}: {
  context: ResourcesPageViewContext;
}) {
  const activeFolder = context.activeDirectoryFolder;
  if (!activeFolder) return null;
  return (
    <FolderDirectoryModal
      folder={
        (context.resources.find(
          (r) => r.id === activeFolder.id,
        ) as FolderResource) ?? activeFolder
      }
      allResources={context.resources}
      nsoCategories={context.nsoCategories}
      currentCategory="Global"
      isReadOnly={context.isReadOnly}
      onClose={() => context.setActiveDirectoryFolder(null)}
      onSelectResourceDetail={context.setDetailResource}
      onCreateSubfolder={context.onCreateSubfolder}
      onAddResourceToFolder={context.onAddResourceToFolder}
      onMoveResourceToFolder={context.onMoveResourceToFolder}
      onReorderInFolder={context.onReorderInFolder}
      onRenameResource={context.handleRenameResource}
      onDeleteResources={context.onDeleteResources}
      onDropOnMainPage={context.onDropOnMainPage}
      onCategoriesChange={context.handleCategoriesChange}
      externalDraggedId={context.draggedCardId}
      onPointerHoverMainPage={context.handlePointerHoverMainPage}
    />
  );
}

function ResourcesPageModals({
  context,
}: {
  context: ResourcesPageViewContext;
}) {
  return (
    <>
      <ResourcesAddResourceModal context={context} />
      <ResourcesDetailModal context={context} />
      <ResourcesEditCategoriesModal context={context} />
      {context.activeDirectoryFolder && (
        <ResourcesFolderDirectoryModal context={context} />
      )}
      <ResourcesCreateFolderModal context={context} />
    </>
  );
}

export function ResourcesPageView({
  context,
}: {
  context: ResourcesPageViewContext;
}) {
  return (
    <div className="w-full px-4 sm:px-6 lg:px-8 py-8 animate-in fade-in duration-500 pb-32 h-full flex flex-col">
      {context.toastMessage && (
        <ResourcesPageToast message={context.toastMessage} />
      )}
      <ResourcesPageToolbarSection context={context} />
      <ResourcesPageGrid context={context} />
      <ResourcesPageModals context={context} />
    </div>
  );
}

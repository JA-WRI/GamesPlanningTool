// 50% or more AI-generated
'use client';

import React, { useState, useMemo, useRef } from 'react';
import {
  Resource,
  FolderResource,
  NewResourceInput,
} from '@/features/resources/types/resource';
import {
  getDescendantResourceIds,
  resourceMatchesQuery,
} from '@/lib/resources-data';
import {
  createFileResource,
  createFolder,
  createLinkResource,
  deleteResources,
  moveResources,
  renameResource,
  reorderResources,
  updateResourceCategories,
} from '../actions';
import { AddResourceModal } from './AddResourceModal';
import { ResourceDetailModal } from './ResourceDetailModal';
import { FolderDirectoryModal } from './FolderDirectoryModal';
import { EditCategoriesModal } from './EditCategoriesModal';
import { useSweepSelection } from '@/features/resources/hooks/useSweepSelection';
import { useResourcesDragAndDrop } from '@/features/resources/hooks/useResourcesDragAndDrop';
import {
  openResourceInNewTab,
  toggleSelectedId,
} from '@/features/resources/utilities/resourceHelpers';
import { ResourceCardProps } from '@/features/resources/hooks/useResourceCardInteractions';
import { ResourceCard } from './ResourceCard';
import { ResourcesToolbar } from './ResourcesToolbar';
import { CreateFolderModal } from './CreateFolderModal';

export interface ResourcesPageContentProps {
  initialResources: Resource[];
  nsoCategories?: string[];
  isReadOnly?: boolean;
}

function useResourcesPageState(initialResources: Resource[]) {
  const [resources, setResources] = useState(initialResources);
  const [globalSearch, setGlobalSearch] = useState('');
  const [includeNested, setIncludeNested] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [addResourceFolderId, setAddResourceFolderId] = useState<string>();
  const [detailResource, setDetailResource] = useState<Resource | null>(null);
  const [categoryEditResource, setCategoryEditResource] =
    useState<Resource | null>(null);
  const [activeDirectoryFolder, setActiveDirectoryFolder] =
    useState<FolderResource | null>(null);
  const [isCreateFolderModalOpen, setIsCreateFolderModalOpen] = useState(false);
  const [newFolderNameInput, setNewFolderNameInput] = useState('');
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);

  return {
    resources,
    setResources,
    globalSearch,
    setGlobalSearch,
    includeNested,
    setIncludeNested,
    isEditing,
    setIsEditing,
    selectedIds,
    setSelectedIds,
    isAddModalOpen,
    setIsAddModalOpen,
    addResourceFolderId,
    setAddResourceFolderId,
    detailResource,
    setDetailResource,
    categoryEditResource,
    setCategoryEditResource,
    activeDirectoryFolder,
    setActiveDirectoryFolder,
    isCreateFolderModalOpen,
    setIsCreateFolderModalOpen,
    newFolderNameInput,
    setNewFolderNameInput,
    scrollContainerRef,
  };
}

type ResourcesPageState = ReturnType<typeof useResourcesPageState>;

function useResourcesToast() {
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };
  return { toastMessage, showToast };
}

function useResourcesPageFilter(
  resources: Resource[],
  globalSearch: string,
  includeNested: boolean,
) {
  const filteredResources = useMemo(() => {
    const normalizedQuery = globalSearch.trim().toLowerCase();
    return resources.filter((res) => {
      if (!normalizedQuery) return !res.parentId;
      if (res.parentId && !includeNested) return false;
      return resourceMatchesQuery(res, normalizedQuery);
    });
  }, [resources, globalSearch, includeNested]);
  const isNestedSearchActive = globalSearch.trim().length > 0 && includeNested;
  return { filteredResources, isNestedSearchActive };
}

type ResourcesPageFilter = ReturnType<typeof useResourcesPageFilter>;

function useResourcesPageDrag(
  state: ResourcesPageState,
  filter: ResourcesPageFilter,
  showToast: (msg: string) => void,
  isReadOnly: boolean,
) {
  return useResourcesDragAndDrop({
    filteredResources: filter.filteredResources,
    allResources: state.resources,
    isReadOnly,
    selectedIds: state.selectedIds,
    onMoveResourceToFolder: async (id, folderId) => {
      state.setResources(await moveResources([id], folderId));
    },
    onReorderResources: async (ordered) => {
      state.setResources(
        await reorderResources(
          null,
          ordered.map((r) => r.id),
        ),
      );
    },
    showToast,
    setActiveDirectoryFolder: state.setActiveDirectoryFolder,
    setIsEditing: state.setIsEditing,
  });
}

type ResourcesPageDrag = ReturnType<typeof useResourcesPageDrag>;

function useResourcesPageSweep(
  state: ResourcesPageState,
  drag: ResourcesPageDrag,
) {
  const {
    handleSweepPointerDown,
    handleCardPointerDown,
    justFinishedSweepRef,
  } = useSweepSelection(
    drag.localOrderedResources,
    state.selectedIds,
    state.setSelectedIds,
    undefined,
    state.isEditing,
    state.scrollContainerRef,
  );
  return {
    handleSweepPointerDown,
    handleCardPointerDown,
    justFinishedSweepRef,
  };
}

async function deleteSelectedResources(
  state: ResourcesPageState,
  showToast: (msg: string) => void,
) {
  if (state.selectedIds.size === 0) return;
  const count = state.selectedIds.size;
  if (
    typeof window !== 'undefined' &&
    !window.confirm(`Delete ${count} resource${count === 1 ? '' : 's'}?`)
  ) {
    return;
  }
  state.setResources(await deleteResources([...state.selectedIds]));
  state.setSelectedIds(new Set());
  state.setIsEditing(false);
  showToast(`Deleted ${count} resource${count === 1 ? '' : 's'}`);
}

async function addResourceAction(
  state: ResourcesPageState,
  showToast: (msg: string) => void,
  input: NewResourceInput,
) {
  if (input.type === 'link') {
    state.setResources(
      await createLinkResource({
        name: input.name,
        url: input.url,
        categories: input.categories,
        parentId: input.parentId,
      }),
    );
  } else {
    const formData = new FormData();
    formData.set('name', input.name);
    formData.set('categories', JSON.stringify(input.categories));
    if (input.parentId) formData.set('parentId', input.parentId);
    formData.set('file', input.file);
    state.setResources(await createFileResource(formData));
  }
  state.setIsAddModalOpen(false);
  showToast('Resource added successfully');
}

async function renameResourceAction(
  state: ResourcesPageState,
  showToast: (msg: string) => void,
  id: string,
  newName: string,
) {
  state.setResources(await renameResource(id, newName));
  showToast('Renamed successfully');
}

async function updateCategoriesAction(
  state: ResourcesPageState,
  showToast: (msg: string) => void,
  id: string,
  newCategories: string[],
) {
  state.setResources(await updateResourceCategories(id, newCategories));
  showToast('Categories updated');
}

async function createFolderAction(
  state: ResourcesPageState,
  showToast: (msg: string) => void,
  e: React.FormEvent,
) {
  e.preventDefault();
  const trimmed = state.newFolderNameInput.trim();
  if (trimmed) {
    state.setResources(await createFolder({ name: trimmed }));
    showToast('Folder created');
  }
  state.setNewFolderNameInput('');
  state.setIsCreateFolderModalOpen(false);
}

function clickResource(state: ResourcesPageState, resource: Resource) {
  if (resource.type === 'folder') {
    state.setActiveDirectoryFolder(resource);
  } else {
    openResourceInNewTab(resource);
  }
}

function useResourcesPageActionHandlers(
  state: ResourcesPageState,
  showToast: (msg: string) => void,
) {
  return {
    handleToggleSelect: (id: string) =>
      state.setSelectedIds((prev) => toggleSelectedId(prev, id)),
    handleDeleteSelected: () => deleteSelectedResources(state, showToast),
    handleAddResource: (input: NewResourceInput) =>
      addResourceAction(state, showToast, input),
    handleRenameResource: (id: string, newName: string) =>
      renameResourceAction(state, showToast, id, newName),
    handleCategoriesChange: (id: string, newCategories: string[]) =>
      updateCategoriesAction(state, showToast, id, newCategories),
    handleCreateFolderSubmit: (e: React.FormEvent) =>
      createFolderAction(state, showToast, e),
    handleResourceClick: (resource: Resource) => clickResource(state, resource),
  };
}

async function moveResourcesFromFolder(
  state: ResourcesPageState,
  drag: ResourcesPageDrag,
  showToast: (msg: string) => void,
  ids: string[],
  targetFolderId: string | null,
) {
  drag.droppedInFolderRef.current = true;
  drag.dragDroppedSuccessfullyRef.current = true;
  drag.setDraggedCardId(null);
  drag.draggedCardIdRef.current = null;
  state.setIsEditing(false);
  state.setResources(await moveResources(ids, targetFolderId));
  showToast(`Moved ${ids.length} item(s)`);
}

async function reorderResourcesInFolder(
  state: ResourcesPageState,
  drag: ResourcesPageDrag,
  parentId: string,
  orderedChildren: Resource[],
) {
  drag.droppedInFolderRef.current = true;
  state.setResources(
    await reorderResources(
      parentId,
      orderedChildren.map((r) => r.id),
    ),
  );
}

async function deleteResourcesFromFolder(
  state: ResourcesPageState,
  showToast: (msg: string) => void,
  ids: string[],
) {
  state.setResources(await deleteResources(ids));
  showToast(`Deleted ${ids.length} item${ids.length === 1 ? '' : 's'}`);
}

function buildMainPageOrder(
  resources: Resource[],
  localOrdered: Resource[],
  ids: string[],
  targetId: string | null,
): Resource[] {
  let updated = resources.map((r) =>
    ids.includes(r.id) ? { ...r, parentId: null } : r,
  );
  const hasInjected = ids.some((id) => localOrdered.some((lr) => lr.id === id));
  if (hasInjected) {
    const reorderedIds = new Set(localOrdered.map((r) => r.id));
    const otherResources = updated.filter((r) => !reorderedIds.has(r.id));
    const finalOrdered = localOrdered
      .map((lr) => updated.find((u) => u.id === lr.id) || lr)
      .filter(Boolean) as Resource[];
    updated = [...otherResources, ...finalOrdered];
  } else if (targetId) {
    const reorderedIds = new Set(localOrdered.map((r) => r.id));
    const otherResources = updated.filter((r) => !reorderedIds.has(r.id));
    let newLocalOrdered = [...localOrdered];
    newLocalOrdered = newLocalOrdered.filter((r) => !ids.includes(r.id));
    const targetIndex = newLocalOrdered.findIndex((r) => r.id === targetId);
    const itemsToInsert = updated.filter((r) => ids.includes(r.id));
    if (targetIndex !== -1) {
      newLocalOrdered.splice(targetIndex, 0, ...itemsToInsert);
    } else {
      newLocalOrdered.push(...itemsToInsert);
    }
    updated = [...otherResources, ...newLocalOrdered];
  }
  return updated;
}

async function dropResourcesOnMainPage(
  state: ResourcesPageState,
  drag: ResourcesPageDrag,
  showToast: (msg: string) => void,
  ids: string[],
  targetId: string | null,
) {
  const target = state.resources.find((r) => r.id === targetId);
  if (target?.type === 'folder') {
    state.setResources(await moveResources(ids, target.id));
    showToast(`Moved ${ids.length} item(s) to folder`);
    return;
  }
  const updated = buildMainPageOrder(
    state.resources,
    drag.localOrderedRef.current,
    ids,
    targetId,
  );
  await moveResources(ids, null);
  state.setResources(
    await reorderResources(
      null,
      updated.filter((r) => !r.parentId).map((r) => r.id),
    ),
  );
  showToast(`Moved ${ids.length} item(s) to main dashboard`);
}

function useResourcesPageFolderHandlers(
  state: ResourcesPageState,
  drag: ResourcesPageDrag,
  showToast: (msg: string) => void,
) {
  return {
    onCreateSubfolder: async (name: string, parentId: string) => {
      state.setResources(await createFolder({ name, parentId }));
    },
    onAddResourceToFolder: (folderId: string) => {
      state.setAddResourceFolderId(folderId);
      state.setIsAddModalOpen(true);
    },
    onMoveResourceToFolder: async (
      ids: string[],
      targetFolderId: string | null,
    ) => moveResourcesFromFolder(state, drag, showToast, ids, targetFolderId),
    onReorderInFolder: async (parentId: string, orderedChildren: Resource[]) =>
      reorderResourcesInFolder(state, drag, parentId, orderedChildren),
    onDeleteResources: async (ids: string[]) =>
      deleteResourcesFromFolder(state, showToast, ids),
    onDropOnMainPage: async (ids: string[], targetId: string | null) =>
      dropResourcesOnMainPage(state, drag, showToast, ids, targetId),
  };
}

function useResourcesPageController(props: ResourcesPageContentProps) {
  const state = useResourcesPageState(props.initialResources);
  const toast = useResourcesToast();
  const filter = useResourcesPageFilter(
    state.resources,
    state.globalSearch,
    state.includeNested,
  );
  const isReadOnly = props.isReadOnly ?? false;
  const drag = useResourcesPageDrag(state, filter, toast.showToast, isReadOnly);
  const sweep = useResourcesPageSweep(state, drag);
  const actions = useResourcesPageActionHandlers(state, toast.showToast);
  const folderHandlers = useResourcesPageFolderHandlers(
    state,
    drag,
    toast.showToast,
  );

  return {
    ...props,
    nsoCategories: props.nsoCategories ?? [],
    isReadOnly,
    ...state,
    ...toast,
    ...filter,
    ...drag,
    ...sweep,
    ...actions,
    ...folderHandlers,
  };
}

type ResourcesPageViewContext = ReturnType<typeof useResourcesPageController>;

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

function ResourcesPageView({ context }: { context: ResourcesPageViewContext }) {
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

export function ResourcesPageContent(props: ResourcesPageContentProps) {
  const context = useResourcesPageController(props);
  return <ResourcesPageView context={context} />;
}

export default ResourcesPageContent;

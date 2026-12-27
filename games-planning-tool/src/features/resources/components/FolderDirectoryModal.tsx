// 50% or more AI-generated
'use client';

import React, { useState, useRef, useEffect, useMemo } from 'react';
import { Resource, FolderResource } from '@/features/resources/types/resource';
import {
  getFolderChildren,
  getDescendantResourceIds,
  resourceMatchesQuery,
} from '@/lib/resources-data';
import { useSweepSelection } from '@/features/resources/hooks/useSweepSelection';
import { useFolderModalDrag } from '@/features/resources/hooks/useFolderModalDrag';
import { getFolderBreadcrumbs } from '@/features/resources/utilities/folderModalDragHelpers';
import {
  openResourceInNewTab,
  toggleSelectedId,
} from '@/features/resources/utilities/resourceHelpers';
import { FolderModalHeader } from './folder-modal/FolderModalHeader';
import { FolderModalToolbar } from './folder-modal/FolderModalToolbar';
import { FolderDragGhost } from './folder-modal/FolderDragGhost';
import { EditCategoriesModal } from './EditCategoriesModal';
import {
  FolderChildContext,
  FolderModalContent,
} from './folder-modal/FolderDirectoryModalContent';

export interface FolderDirectoryModalProps {
  folder: FolderResource | null;
  allResources: Resource[];
  nsoCategories?: string[];
  filterPredicate?: (resource: Resource) => boolean;
  externalDraggedId?: string | null;
  currentCategory?: string;
  isReadOnly?: boolean;
  onClose: () => void;
  onSelectResourceDetail: (resource: Resource) => void;
  onMoveResourceToFolder: (
    resourceIds: string[],
    targetFolderId: string | null,
  ) => void;
  onReorderInFolder: (parentId: string, updatedChildren: Resource[]) => void;
  onAddResourceToFolder: (folderId: string) => void;
  onCreateSubfolder: (name: string, parentId: string) => void;
  onRenameResource?: (id: string, newName: string) => void;
  onDeleteResources?: (ids: string[]) => void;
  onCategoriesChange?: (folderId: string, categories: string[]) => void;
  onDropOnMainPage?: (ids: string[], targetId: string | null) => void;
  onPointerHoverMainPage?: (
    clientX: number,
    clientY: number,
    ids: string[],
    isDrop?: boolean,
  ) => void;
}

function useFolderDirectoryData(
  folder: FolderResource | null,
  allResources: Resource[],
  filterPredicate?: (resource: Resource) => boolean,
) {
  const [currentFolderId, setCurrentFolderId] = useState<string | null>(
    folder?.id || null,
  );
  const currentFolder = useMemo(() => {
    if (!currentFolderId) return null;
    return (
      (allResources.find((r) => r.id === currentFolderId) as
        FolderResource | undefined) || null
    );
  }, [allResources, currentFolderId]);

  const rawChildren = useMemo(() => {
    if (!currentFolder) return [];
    let children = getFolderChildren(allResources, currentFolder.id);
    if (filterPredicate) children = children.filter(filterPredicate);
    return children;
  }, [currentFolder, allResources, filterPredicate]);

  const [localOrderedChildren, setLocalOrderedChildren] =
    useState<Resource[]>(rawChildren);
  const localOrderedRef = useRef<Resource[]>(rawChildren);
  const [prevRawChildren, setPrevRawChildren] = useState(rawChildren);
  if (rawChildren !== prevRawChildren) {
    setPrevRawChildren(rawChildren);
    setLocalOrderedChildren(rawChildren);
  }
  useEffect(() => {
    localOrderedRef.current = localOrderedChildren;
  }, [localOrderedChildren]);

  return {
    currentFolderId,
    setCurrentFolderId,
    currentFolder,
    localOrderedChildren,
    setLocalOrderedChildren,
    localOrderedRef,
  };
}

type FolderDirectoryData = ReturnType<typeof useFolderDirectoryData>;

function useFolderDirectorySearch(
  allResources: Resource[],
  currentFolder: FolderResource | null,
  filterPredicate: ((resource: Resource) => boolean) | undefined,
  localOrderedChildren: Resource[],
) {
  const [searchQuery, setSearchQuery] = useState('');
  const [includeNested, setIncludeNested] = useState(false);
  const isSearchActive = searchQuery.trim().length > 0;

  const displayedChildren = useMemo(() => {
    const normalizedQuery = searchQuery.trim().toLowerCase();
    if (!normalizedQuery) return localOrderedChildren;
    const matches = (resource: Resource) =>
      resourceMatchesQuery(resource, normalizedQuery);
    if (!includeNested || !currentFolder) {
      return localOrderedChildren.filter(matches);
    }
    const descendantIds = new Set(
      getDescendantResourceIds(allResources, currentFolder.id),
    );
    return allResources.filter(
      (resource) =>
        descendantIds.has(resource.id) &&
        (!filterPredicate || filterPredicate(resource)) &&
        matches(resource),
    );
  }, [
    localOrderedChildren,
    searchQuery,
    includeNested,
    allResources,
    currentFolder,
    filterPredicate,
  ]);

  return {
    searchQuery,
    setSearchQuery,
    includeNested,
    setIncludeNested,
    isSearchActive,
    displayedChildren,
  };
}

function useFolderDirectoryUiState() {
  const [isEditingFolder, setIsEditingFolder] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [isCreatingFolder, setIsCreatingFolder] = useState(false);
  const [newFolderName, setNewFolderName] = useState('');
  const [isEditingCategories, setIsEditingCategories] = useState(false);
  const [categoryEditResource, setCategoryEditResource] =
    useState<Resource | null>(null);
  const [editingNameId, setEditingNameId] = useState<string | null>(null);
  const [editNameValue, setEditNameValue] = useState('');
  const committedRef = useRef(false);

  return {
    isEditingFolder,
    setIsEditingFolder,
    selectedIds,
    setSelectedIds,
    isCreatingFolder,
    setIsCreatingFolder,
    newFolderName,
    setNewFolderName,
    isEditingCategories,
    setIsEditingCategories,
    categoryEditResource,
    setCategoryEditResource,
    editingNameId,
    setEditingNameId,
    editNameValue,
    setEditNameValue,
    committedRef,
  };
}

type FolderDirectoryUi = ReturnType<typeof useFolderDirectoryUiState>;

function useFolderDirectoryDrag(
  props: FolderDirectoryModalProps,
  data: FolderDirectoryData,
  ui: FolderDirectoryUi,
) {
  return useFolderModalDrag({
    isReadOnly: props.isReadOnly,
    allResources: props.allResources,
    currentFolderId: data.currentFolderId || '',
    onMoveResourceToFolder: props.onMoveResourceToFolder,
    onReorderInFolder: props.onReorderInFolder,
    onDropOnMainPage: props.onDropOnMainPage,
    onPointerHoverMainPage: props.onPointerHoverMainPage,
    onClose: props.onClose,
    setCurrentFolderId: data.setCurrentFolderId,
    setIsEditingFolder: ui.setIsEditingFolder,
    selectedIds: ui.selectedIds,
    setLocalOrderedChildren: data.setLocalOrderedChildren,
    localOrderedRef: data.localOrderedRef,
  });
}

type FolderDirectoryDrag = ReturnType<typeof useFolderDirectoryDrag>;

function useFolderDirectorySweep(
  data: FolderDirectoryData,
  ui: FolderDirectoryUi,
  drag: FolderDirectoryDrag,
) {
  return useSweepSelection(
    data.localOrderedChildren,
    ui.selectedIds,
    ui.setSelectedIds,
    undefined,
    ui.isEditingFolder,
    drag.modalPanelRef,
  );
}

function useFolderDirectoryPropSync(
  folder: FolderResource | null,
  data: FolderDirectoryData,
  ui: FolderDirectoryUi,
  drag: FolderDirectoryDrag,
) {
  const prevFolderPropIdRef = useRef<string | undefined>(folder?.id);
  useEffect(() => {
    if (folder?.id && folder.id !== prevFolderPropIdRef.current) {
      prevFolderPropIdRef.current = folder.id;
      data.setCurrentFolderId(folder.id);
      ui.setIsEditingCategories(false);
      ui.setIsEditingFolder(false);
      drag.resetDragStates();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [folder?.id]);
}

function useFolderDirectoryModalState(props: FolderDirectoryModalProps) {
  const data = useFolderDirectoryData(
    props.folder,
    props.allResources,
    props.filterPredicate,
  );
  const search = useFolderDirectorySearch(
    props.allResources,
    data.currentFolder,
    props.filterPredicate,
    data.localOrderedChildren,
  );
  const ui = useFolderDirectoryUiState();
  const drag = useFolderDirectoryDrag(props, data, ui);
  useFolderDirectoryPropSync(props.folder, data, ui, drag);
  const sweep = useFolderDirectorySweep(data, ui, drag);
  return { data, search, ui, drag, sweep };
}

type FolderDirectoryModalState = ReturnType<
  typeof useFolderDirectoryModalState
>;

function createFolderDirectoryViewContext(params: {
  props: FolderDirectoryModalProps;
  core: FolderDirectoryModalState;
  currentFolder: FolderResource;
  isReadOnly: boolean;
  canInteract: boolean;
  navigateToFolder: (id: string) => void;
  breadcrumbs: { id: string; name: string }[];
  handleToggleSelect: (id: string) => void;
  handleItemClick: (resource: Resource) => void;
  handleCreateFolderSubmit: (e: React.FormEvent) => void;
}) {
  return {
    ...params.props,
    ...params.core.data,
    ...params.core.search,
    ...params.core.ui,
    ...params.core.drag,
    ...params.core.sweep,
    currentFolder: params.currentFolder,
    isReadOnly: params.isReadOnly,
    canInteract: params.canInteract,
    navigateToFolder: params.navigateToFolder,
    breadcrumbs: params.breadcrumbs,
    handleToggleSelect: params.handleToggleSelect,
    handleItemClick: params.handleItemClick,
    handleCreateFolderSubmit: params.handleCreateFolderSubmit,
  };
}

type FolderDirectoryViewContext = ReturnType<
  typeof createFolderDirectoryViewContext
>;

function toggleFolderSelected(
  id: string,
  canInteract: boolean,
  justFinishedSweepRef: React.MutableRefObject<boolean>,
  setSelectedIds: React.Dispatch<React.SetStateAction<Set<string>>>,
) {
  if (!canInteract || justFinishedSweepRef.current) return;
  setSelectedIds((prev) => toggleSelectedId(prev, id));
}

function submitCreateFolder(
  e: React.FormEvent,
  newFolderName: string,
  currentFolderId: string | null,
  onCreateSubfolder: (name: string, parentId: string) => void,
  setNewFolderName: (name: string) => void,
  setIsCreatingFolder: (creating: boolean) => void,
) {
  e.preventDefault();
  const trimmed = newFolderName.trim();
  if (trimmed && currentFolderId) {
    onCreateSubfolder(trimmed, currentFolderId);
  }
  setNewFolderName('');
  setIsCreatingFolder(false);
}

function handleFolderItemClick(
  resource: Resource,
  justDraggedRef: React.MutableRefObject<boolean>,
  navigateToFolder: (id: string) => void,
  onSelectResourceDetail: (resource: Resource) => void,
) {
  if (justDraggedRef.current) return;
  if (resource.type === 'folder') {
    navigateToFolder(resource.id);
    return;
  }
  if (!openResourceInNewTab(resource)) {
    onSelectResourceDetail(resource);
  }
}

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

function FolderDirectoryModalView({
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

export function FolderDirectoryModal(props: FolderDirectoryModalProps) {
  const core = useFolderDirectoryModalState(props);
  if (!props.folder || !core.data.currentFolder) return null;
  const currentFolder = core.data.currentFolder;
  const isReadOnly = props.isReadOnly ?? false;
  const canInteract = !isReadOnly && !core.search.isSearchActive;
  const navigateToFolder = (id: string) => {
    core.search.setSearchQuery('');
    core.data.setCurrentFolderId(id);
  };
  const context = createFolderDirectoryViewContext({
    props,
    core,
    currentFolder,
    isReadOnly,
    canInteract,
    navigateToFolder,
    breadcrumbs: getFolderBreadcrumbs(currentFolder, props.allResources),
    handleToggleSelect: (id) =>
      toggleFolderSelected(
        id,
        canInteract,
        core.sweep.justFinishedSweepRef,
        core.ui.setSelectedIds,
      ),
    handleItemClick: (resource) =>
      handleFolderItemClick(
        resource,
        core.drag.justDraggedRef,
        navigateToFolder,
        props.onSelectResourceDetail,
      ),
    handleCreateFolderSubmit: (e) =>
      submitCreateFolder(
        e,
        core.ui.newFolderName,
        core.data.currentFolderId,
        props.onCreateSubfolder,
        core.ui.setNewFolderName,
        core.ui.setIsCreatingFolder,
      ),
  });
  return <FolderDirectoryModalView context={context} />;
}

export default FolderDirectoryModal;

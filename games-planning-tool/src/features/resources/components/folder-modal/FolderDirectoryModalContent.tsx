// AI contribution: more than 50% AI-generated code
'use client';

import React from 'react';
import FolderOpenIcon from '@mui/icons-material/FolderOpen';
import { Resource } from '@/features/resources/types/resource';
import { getFolderChildren } from '@/lib/resources-data';
import { ResourceCardProps } from '@/features/resources/hooks/useResourceCardInteractions';
import ResourceCard from '../ResourceCard';
import SearchBar from '@/components/commons/SearchBar';

export interface FolderChildContext {
  allResources: Resource[];
  selectedIds: Set<string>;
  isEditingFolder: boolean;
  isSearchActive: boolean;
  canInteract: boolean;
  dropTargetFolderId: string | null;
  pointerDragIds: string[];
  externalDraggedId?: string | null;
  isReadOnly: boolean;
  handleToggleSelect: (id: string) => void;
  handleSweepPointerDown: (
    clientX: number,
    clientY: number,
    cardId: string,
  ) => void;
  handleCardPointerDown: (e: React.PointerEvent, id: string) => void;
  startPointerDrag: (e: React.PointerEvent, id: string) => void;
  handleItemClick: (resource: Resource) => void;
  onRenameResource?: (id: string, newName: string) => void;
  onEditCategories: (resource: Resource) => void;
}

function buildFolderChildCardProps(
  context: FolderChildContext,
  item: Resource,
): ResourceCardProps {
  const isSubfolder = item.type === 'folder';
  const isDraggingThis =
    context.pointerDragIds.includes(item.id) ||
    item.id === context.externalDraggedId;
  return {
    resource: item,
    isEditing: context.isEditingFolder && !context.isSearchActive,
    isSelected: context.selectedIds.has(item.id),
    canReorder: context.canInteract && context.selectedIds.size === 0,
    canDrag: false,
    isDraggingThisCard: isDraggingThis,
    showRemovalSymbol: false,
    isFolderDropTarget: context.dropTargetFolderId === item.id,
    itemCount: isSubfolder
      ? getFolderChildren(context.allResources, item.id).length
      : undefined,
    onToggleSelect: context.handleToggleSelect,
    onRoundButtonPointerDown: (e) => {
      if (context.canInteract) {
        context.handleSweepPointerDown(e.clientX, e.clientY, item.id);
      }
    },
    onRoundButtonClick: context.handleToggleSelect,
    onCardPointerDown: (e) => {
      if (context.canInteract) {
        context.handleCardPointerDown(e, item.id);
        context.startPointerDrag(e, item.id);
      }
    },
    onClick: context.handleItemClick,
    onRename: context.isReadOnly ? undefined : context.onRenameResource,
    onEditCategories: context.isReadOnly ? undefined : context.onEditCategories,
  };
}

function FolderChildItem({
  item,
  cardProps,
}: {
  item: Resource;
  cardProps: ResourceCardProps;
}) {
  return (
    <div
      data-folder-item-id={item.id}
      data-resource-type={item.type}
      className={`w-full shrink-0 transition-transform ${cardProps.isDraggingThisCard ? 'opacity-40 scale-95' : ''}`}
      style={{ width: '88px', maxWidth: '88px' }}
    >
      <ResourceCard {...cardProps} />
    </div>
  );
}

function FolderChildrenGrid({
  displayedChildren,
  context,
}: {
  displayedChildren: Resource[];
  context: FolderChildContext;
}) {
  return (
    <div
      className="grid gap-3 sm:gap-4 pt-2 pb-2 px-1 items-start"
      style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(88px, 1fr))' }}
    >
      {displayedChildren.map((item) => (
        <FolderChildItem
          key={item.id}
          item={item}
          cardProps={buildFolderChildCardProps(context, item)}
        />
      ))}
    </div>
  );
}

function FolderModalSearch({
  searchQuery,
  setSearchQuery,
  isSearchActive,
  includeNested,
  setIncludeNested,
}: {
  searchQuery: string;
  setSearchQuery: (value: string) => void;
  isSearchActive: boolean;
  includeNested: boolean;
  setIncludeNested: (value: boolean) => void;
}) {
  return (
    <div className="mb-4 flex flex-col gap-2">
      <div className="w-full sm:max-w-xs">
        <SearchBar
          value={searchQuery}
          onChange={setSearchQuery}
          placeholder="Search in this folder..."
          clearable
        />
      </div>
      {isSearchActive && (
        <label className="flex items-center gap-2 text-xs font-semibold text-neutral-700">
          <input
            type="checkbox"
            checked={includeNested}
            onChange={(e) => setIncludeNested(e.target.checked)}
            className="h-4 w-4 accent-neutral-900"
          />
          Include items in subfolders
        </label>
      )}
    </div>
  );
}

function FolderModalEmptyState({ isReadOnly }: { isReadOnly: boolean }) {
  return (
    <div className="text-center py-12 text-neutral-500 text-sm">
      <FolderOpenIcon
        sx={{ fontSize: 48 }}
        className="mx-auto opacity-30 mb-2 pointer-events-none text-neutral-400"
      />
      <p>This folder is empty.</p>
      <p className="text-xs text-neutral-400 mt-1">
        {isReadOnly
          ? 'There are no items in this folder.'
          : 'Add files or create subfolders using the actions above.'}
      </p>
    </div>
  );
}

function FolderModalNoResults() {
  return (
    <div className="text-center py-12 text-neutral-500 text-sm">
      No items match your search.
    </div>
  );
}

function FolderModalBody({
  localOrderedChildren,
  displayedChildren,
  isReadOnly,
  childContext,
}: {
  localOrderedChildren: Resource[];
  displayedChildren: Resource[];
  isReadOnly: boolean;
  childContext: FolderChildContext;
}) {
  return (
    <>
      {localOrderedChildren.length === 0 && (
        <FolderModalEmptyState isReadOnly={isReadOnly} />
      )}
      {localOrderedChildren.length > 0 && displayedChildren.length === 0 && (
        <FolderModalNoResults />
      )}
      {displayedChildren.length > 0 && (
        <FolderChildrenGrid
          displayedChildren={displayedChildren}
          context={childContext}
        />
      )}
    </>
  );
}

export function FolderModalContent({
  contentRef,
  searchQuery,
  setSearchQuery,
  isSearchActive,
  includeNested,
  setIncludeNested,
  isReadOnly,
  localOrderedChildren,
  displayedChildren,
  childContext,
}: {
  contentRef: React.RefObject<HTMLDivElement | null>;
  searchQuery: string;
  setSearchQuery: (value: string) => void;
  isSearchActive: boolean;
  includeNested: boolean;
  setIncludeNested: (value: boolean) => void;
  isReadOnly: boolean;
  localOrderedChildren: Resource[];
  displayedChildren: Resource[];
  childContext: FolderChildContext;
}) {
  return (
    <div
      ref={contentRef}
      style={{ backgroundColor: '#ffffff' }}
      className="p-4 sm:p-6 overflow-y-auto flex-1 bg-white"
    >
      <FolderModalSearch
        searchQuery={searchQuery}
        setSearchQuery={setSearchQuery}
        isSearchActive={isSearchActive}
        includeNested={includeNested}
        setIncludeNested={setIncludeNested}
      />
      <FolderModalBody
        localOrderedChildren={localOrderedChildren}
        displayedChildren={displayedChildren}
        isReadOnly={isReadOnly}
        childContext={childContext}
      />
    </div>
  );
}

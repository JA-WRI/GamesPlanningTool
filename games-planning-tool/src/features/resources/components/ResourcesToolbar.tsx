// Made with AI agents (Antigravity)
'use client';

import React from 'react';
import SearchBar from '@/components/commons/SearchBar';

export interface ResourcesToolbarProps {
  globalSearch: string;
  setGlobalSearch: (value: string) => void;
  includeNested: boolean;
  setIncludeNested: (value: boolean) => void;
  isEditing: boolean;
  setIsEditing: React.Dispatch<React.SetStateAction<boolean>>;
  selectedIds: Set<string>;
  setSelectedIds: React.Dispatch<React.SetStateAction<Set<string>>>;
  handleDeleteSelected: () => void;
  setIsAddModalOpen: (open: boolean) => void;
  setIsCreateFolderModalOpen: (open: boolean) => void;
  isReadOnly?: boolean;
}

function ResourcesSearchSection({
  globalSearch,
  setGlobalSearch,
  includeNested,
  setIncludeNested,
}: Pick<
  ResourcesToolbarProps,
  'globalSearch' | 'setGlobalSearch' | 'includeNested' | 'setIncludeNested'
>) {
  return (
    <div className="w-full sm:max-w-xs">
      <SearchBar
        value={globalSearch}
        onChange={setGlobalSearch}
        placeholder="Search by name, category..."
        clearable
      />
      {globalSearch.trim() && (
        <label className="mt-2 flex items-center gap-2 text-xs font-semibold text-neutral-700">
          <input
            type="checkbox"
            checked={includeNested}
            onChange={(e) => setIncludeNested(e.target.checked)}
            className="h-4 w-4 accent-neutral-900"
          />
          Include items in folders
        </label>
      )}
    </div>
  );
}

function DeleteSelectedButton({
  count,
  onClick,
}: {
  count: number;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className="px-3.5 py-1.5 text-sm font-semibold rounded-md bg-red-700 text-white hover:bg-red-800 transition-colors"
    >
      Delete ({count})
    </button>
  );
}

function ResourcesToolbarCreateButtons({
  setIsAddModalOpen,
  setIsCreateFolderModalOpen,
}: Pick<
  ResourcesToolbarProps,
  'setIsAddModalOpen' | 'setIsCreateFolderModalOpen'
>) {
  return (
    <>
      <button
        onClick={() => setIsAddModalOpen(true)}
        className="px-3.5 py-1.5 rounded-md text-sm font-semibold bg-slate-800 hover:bg-slate-700 text-white shadow-xs transition-colors"
      >
        Add Resource
      </button>
      <button
        onClick={() => setIsCreateFolderModalOpen(true)}
        className="px-3.5 py-1.5 rounded-md text-sm font-semibold bg-slate-800 hover:bg-slate-700 text-white shadow-xs transition-colors"
      >
        Create Folder
      </button>
    </>
  );
}

function ResourcesToolbarActions({
  isEditing,
  setIsEditing,
  selectedIds,
  setSelectedIds,
  handleDeleteSelected,
  setIsAddModalOpen,
  setIsCreateFolderModalOpen,
}: Pick<
  ResourcesToolbarProps,
  | 'isEditing'
  | 'setIsEditing'
  | 'selectedIds'
  | 'setSelectedIds'
  | 'handleDeleteSelected'
  | 'setIsAddModalOpen'
  | 'setIsCreateFolderModalOpen'
>) {
  const toggleEditing = () => {
    setIsEditing(!isEditing);
    setSelectedIds(new Set());
  };

  return (
    <>
      {isEditing && selectedIds.size > 0 && (
        <DeleteSelectedButton
          count={selectedIds.size}
          onClick={handleDeleteSelected}
        />
      )}
      <button
        onClick={toggleEditing}
        className={`px-4 py-1.5 rounded-md text-sm font-semibold transition-colors ${
          isEditing
            ? 'bg-neutral-900 text-white'
            : 'bg-neutral-200 text-neutral-800 hover:bg-neutral-300'
        }`}
      >
        {isEditing ? 'Done' : 'Edit'}
      </button>
      <ResourcesToolbarCreateButtons
        setIsAddModalOpen={setIsAddModalOpen}
        setIsCreateFolderModalOpen={setIsCreateFolderModalOpen}
      />
    </>
  );
}

export function ResourcesToolbar({
  globalSearch,
  setGlobalSearch,
  includeNested,
  setIncludeNested,
  isEditing,
  setIsEditing,
  selectedIds,
  setSelectedIds,
  handleDeleteSelected,
  setIsAddModalOpen,
  setIsCreateFolderModalOpen,
  isReadOnly = false,
}: ResourcesToolbarProps) {
  return (
    <div className="flex flex-col gap-5 mb-8">
      <div>
        <h1 className="text-3xl font-extrabold text-neutral-900 tracking-tight">
          Resources Dashboard
        </h1>
      </div>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <ResourcesSearchSection
          globalSearch={globalSearch}
          setGlobalSearch={setGlobalSearch}
          includeNested={includeNested}
          setIncludeNested={setIncludeNested}
        />
        <div className="flex flex-wrap items-center gap-3">
          {!isReadOnly && (
            <ResourcesToolbarActions
              isEditing={isEditing}
              setIsEditing={setIsEditing}
              selectedIds={selectedIds}
              setSelectedIds={setSelectedIds}
              handleDeleteSelected={handleDeleteSelected}
              setIsAddModalOpen={setIsAddModalOpen}
              setIsCreateFolderModalOpen={setIsCreateFolderModalOpen}
            />
          )}
        </div>
      </div>
    </div>
  );
}

export default ResourcesToolbar;

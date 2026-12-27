// Made with AI agents (Antigravity)
'use client';

import React from 'react';
import { CategoryEditor } from '../CategoryEditor';
import { FolderResource } from '@/features/resources/types/resource';

export interface FolderModalToolbarProps {
  isReadOnly?: boolean;
  currentFolder: FolderResource;
  nsoCategories?: string[];
  isEditingFolder: boolean;
  setIsEditingFolder: React.Dispatch<React.SetStateAction<boolean>>;
  selectedIds: Set<string>;
  setSelectedIds: React.Dispatch<React.SetStateAction<Set<string>>>;
  isEditingCategories: boolean;
  setIsEditingCategories: React.Dispatch<React.SetStateAction<boolean>>;
  isCreatingFolder: boolean;
  setIsCreatingFolder: React.Dispatch<React.SetStateAction<boolean>>;
  newFolderName: string;
  setNewFolderName: React.Dispatch<React.SetStateAction<string>>;
  onAddResourceToFolder: (folderId: string) => void;
  onDeleteResources?: (ids: string[]) => void;
  onCategoriesChange?: (folderId: string, categories: string[]) => void;
  handleCreateFolderSubmit: (e: React.FormEvent) => void;
}

function FolderToolbarCreationButtons({
  currentFolderId,
  isEditingCategories,
  setIsEditingCategories,
  setIsCreatingFolder,
  onAddResourceToFolder,
}: {
  currentFolderId: string;
  isEditingCategories: boolean;
  setIsEditingCategories: React.Dispatch<React.SetStateAction<boolean>>;
  setIsCreatingFolder: React.Dispatch<React.SetStateAction<boolean>>;
  onAddResourceToFolder: (folderId: string) => void;
}) {
  return (
    <div className="flex items-center gap-2">
      <button
        type="button"
        onClick={() => onAddResourceToFolder(currentFolderId)}
        className="px-3 py-1.5 text-xs font-semibold bg-white border border-neutral-300 text-neutral-700 hover:bg-neutral-100 rounded-md shadow-xs transition-colors cursor-pointer"
      >
        + Add Resource
      </button>
      <button
        type="button"
        onClick={() => setIsCreatingFolder(true)}
        className="px-3 py-1.5 text-xs font-semibold bg-white border border-neutral-300 text-neutral-700 hover:bg-neutral-100 rounded-md shadow-xs transition-colors cursor-pointer"
      >
        + Create Subfolder
      </button>
      <button
        type="button"
        onClick={() => setIsEditingCategories(!isEditingCategories)}
        className={`px-3 py-1.5 text-xs font-semibold rounded-md shadow-xs transition-colors cursor-pointer ${
          isEditingCategories
            ? 'bg-indigo-100 text-indigo-700 border border-indigo-200'
            : 'bg-white border border-neutral-300 text-neutral-700 hover:bg-neutral-100'
        }`}
      >
        Edit Categories
      </button>
    </div>
  );
}

function FolderDeleteSelectedButton({
  selectedIds,
  setSelectedIds,
  setIsEditingFolder,
  onDeleteResources,
}: {
  selectedIds: Set<string>;
  setSelectedIds: React.Dispatch<React.SetStateAction<Set<string>>>;
  setIsEditingFolder: React.Dispatch<React.SetStateAction<boolean>>;
  onDeleteResources: (ids: string[]) => void;
}) {
  return (
    <button
      type="button"
      onClick={() => {
        if (
          window.confirm(
            `Are you sure you want to delete ${selectedIds.size} selected item${
              selectedIds.size === 1 ? '' : 's'
            }?`,
          )
        ) {
          onDeleteResources(Array.from(selectedIds));
          setSelectedIds(new Set());
          setIsEditingFolder(false);
        }
      }}
      className="px-3 py-1.5 text-xs font-semibold rounded-md shadow-xs transition-colors flex items-center space-x-1 text-white bg-red-700 hover:bg-red-800 cursor-pointer"
    >
      Delete Selected ({selectedIds.size})
    </button>
  );
}

function FolderEditToggleButton({
  isEditingFolder,
  setIsEditingFolder,
  setSelectedIds,
}: {
  isEditingFolder: boolean;
  setIsEditingFolder: React.Dispatch<React.SetStateAction<boolean>>;
  setSelectedIds: React.Dispatch<React.SetStateAction<Set<string>>>;
}) {
  return (
    <button
      type="button"
      onClick={() => {
        setIsEditingFolder((prev) => !prev);
        setSelectedIds(new Set());
      }}
      className={`px-4 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer shadow-xs ${
        isEditingFolder
          ? 'bg-slate-800 hover:bg-slate-700 text-white'
          : 'bg-neutral-100 hover:bg-neutral-200 text-neutral-800 border border-neutral-300'
      }`}
    >
      {isEditingFolder ? 'Done' : 'Edit'}
    </button>
  );
}

function FolderCategoriesPanel({
  currentFolder,
  nsoCategories,
  onCategoriesChange,
}: {
  currentFolder: FolderResource;
  nsoCategories?: string[];
  onCategoriesChange?: (folderId: string, categories: string[]) => void;
}) {
  return (
    <div
      style={{ backgroundColor: '#FEFAF6' }}
      className="p-4 bg-[#FEFAF6] border-b border-gray-200 shrink-0"
    >
      <CategoryEditor
        selectedCategories={currentFolder.categories}
        nsoCategories={nsoCategories}
        onChange={(newCats) => onCategoriesChange?.(currentFolder.id, newCats)}
      />
    </div>
  );
}

function CreateSubfolderForm({
  newFolderName,
  setNewFolderName,
  handleCreateFolderSubmit,
  onCancel,
}: {
  newFolderName: string;
  setNewFolderName: React.Dispatch<React.SetStateAction<string>>;
  handleCreateFolderSubmit: (e: React.FormEvent) => void;
  onCancel: () => void;
}) {
  return (
    <form
      onSubmit={handleCreateFolderSubmit}
      className="p-3 bg-amber-50/70 border-b border-amber-200 flex items-center space-x-2 shrink-0"
    >
      <input
        type="text"
        autoFocus
        placeholder="Subfolder name..."
        value={newFolderName}
        onChange={(e) => setNewFolderName(e.target.value)}
        className="text-xs bg-white border border-amber-300 rounded px-3 py-1.5 text-neutral-800 flex-1 focus:outline-hidden focus:ring-2 focus:ring-burgundy/20 focus:border-burgundy"
      />
      <button
        type="submit"
        className="px-3 py-1.5 text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-white rounded cursor-pointer shadow-xs"
      >
        Create
      </button>
      <button
        type="button"
        onClick={onCancel}
        className="px-3 py-1.5 text-xs font-medium text-neutral-600 hover:text-neutral-900 cursor-pointer"
      >
        Cancel
      </button>
    </form>
  );
}

function FolderModalTopBar(props: FolderModalToolbarProps) {
  return (
    <div
      style={{ backgroundColor: '#FEFAF6' }}
      className="border-b border-neutral-200 bg-[#FEFAF6] px-4 py-3 flex items-center justify-between shrink-0 flex-wrap gap-2"
    >
      <FolderToolbarCreationButtons
        currentFolderId={props.currentFolder.id}
        isEditingCategories={props.isEditingCategories}
        setIsEditingCategories={props.setIsEditingCategories}
        setIsCreatingFolder={props.setIsCreatingFolder}
        onAddResourceToFolder={props.onAddResourceToFolder}
      />
      <div className="flex items-center space-x-2 ml-auto">
        {props.isEditingFolder &&
          props.selectedIds.size > 0 &&
          props.onDeleteResources && (
            <FolderDeleteSelectedButton
              selectedIds={props.selectedIds}
              setSelectedIds={props.setSelectedIds}
              setIsEditingFolder={props.setIsEditingFolder}
              onDeleteResources={props.onDeleteResources}
            />
          )}
        <FolderEditToggleButton
          isEditingFolder={props.isEditingFolder}
          setIsEditingFolder={props.setIsEditingFolder}
          setSelectedIds={props.setSelectedIds}
        />
      </div>
    </div>
  );
}

export function FolderModalToolbar(props: FolderModalToolbarProps) {
  if (props.isReadOnly) return null;

  return (
    <>
      <FolderModalTopBar {...props} />
      {props.isEditingCategories && (
        <FolderCategoriesPanel
          currentFolder={props.currentFolder}
          nsoCategories={props.nsoCategories}
          onCategoriesChange={props.onCategoriesChange}
        />
      )}
      {props.isCreatingFolder && (
        <CreateSubfolderForm
          newFolderName={props.newFolderName}
          setNewFolderName={props.setNewFolderName}
          handleCreateFolderSubmit={props.handleCreateFolderSubmit}
          onCancel={() => {
            props.setIsCreatingFolder(false);
            props.setNewFolderName('');
          }}
        />
      )}
    </>
  );
}

export default FolderModalToolbar;

// Made with AI agents (Antigravity)
'use client';

import React from 'react';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import CloseIcon from '@mui/icons-material/Close';
import { FolderResource } from '@/features/resources/types/resource';

export interface FolderModalHeaderProps {
  currentFolder: FolderResource;
  breadcrumbs: { id: string; name: string }[];
  editingNameId: string | null;
  editNameValue: string;
  setEditNameValue: (val: string) => void;
  setEditingNameId: (id: string | null) => void;
  committedRef: React.MutableRefObject<boolean>;
  onRenameResource?: (id: string, newName: string) => void;
  onClose: () => void;
  onNavigateFolder: (id: string) => void;
  isReadOnly?: boolean;
}

function FolderBackButton({
  parentId,
  onNavigateFolder,
}: {
  parentId?: string | null;
  onNavigateFolder: (id: string) => void;
}) {
  return (
    <button
      type="button"
      data-folder-nav="back"
      className={`p-1.5 mr-3 rounded-full text-gray-500 transition-all ${
        parentId
          ? 'hover:bg-gray-100 hover:text-gray-900 cursor-pointer'
          : 'opacity-40 cursor-not-allowed'
      }`}
      onClick={() => {
        if (parentId) onNavigateFolder(parentId);
      }}
      disabled={!parentId}
      title="Go back (drag items here to move up)"
    >
      <ArrowBackIcon sx={{ fontSize: 24 }} className="opacity-75" />
    </button>
  );
}

function commitFolderRename(
  currentFolder: FolderResource,
  editNameValue: string,
  onRenameResource: ((id: string, newName: string) => void) | undefined,
  setEditingNameId: (id: string | null) => void,
) {
  const trimmed = editNameValue.trim();
  if (trimmed && trimmed !== currentFolder.name) {
    onRenameResource?.(currentFolder.id, trimmed);
  }
  setEditingNameId(null);
}

function handleFolderRenameKeyDown(
  e: React.KeyboardEvent<HTMLInputElement>,
  committedRef: React.MutableRefObject<boolean>,
  commitRename: () => void,
  setEditingNameId: (id: string | null) => void,
) {
  e.stopPropagation();
  if (e.key === 'Enter') {
    committedRef.current = true;
    commitRename();
  }
  if (e.key === 'Escape') {
    committedRef.current = true;
    setEditingNameId(null);
  }
}

function FolderRenameInput({
  currentFolder,
  editNameValue,
  setEditNameValue,
  setEditingNameId,
  committedRef,
  onRenameResource,
}: Pick<
  FolderModalHeaderProps,
  | 'currentFolder'
  | 'editNameValue'
  | 'setEditNameValue'
  | 'setEditingNameId'
  | 'committedRef'
  | 'onRenameResource'
>) {
  const commitRename = () =>
    commitFolderRename(
      currentFolder,
      editNameValue,
      onRenameResource,
      setEditingNameId,
    );

  return (
    <input
      autoFocus
      type="text"
      value={editNameValue}
      onChange={(e) => setEditNameValue(e.target.value)}
      onBlur={() => {
        if (committedRef.current) {
          committedRef.current = false;
          return;
        }
        commitRename();
      }}
      onKeyDown={(e) =>
        handleFolderRenameKeyDown(
          e,
          committedRef,
          commitRename,
          setEditingNameId,
        )
      }
      className="text-lg sm:text-xl font-bold bg-transparent text-gray-900 outline-none w-full border-b-2 border-burgundy"
    />
  );
}

function FolderTitle({
  currentFolder,
  isReadOnly,
  onStartRename,
}: {
  currentFolder: FolderResource;
  isReadOnly: boolean;
  onStartRename: () => void;
}) {
  return (
    <h2
      id="folder-directory-title"
      className={`text-lg sm:text-xl font-bold text-gray-900 truncate ${
        !isReadOnly
          ? 'cursor-pointer hover:underline decoration-gray-400 underline-offset-4'
          : ''
      }`}
      onClick={(e) => {
        if (isReadOnly) return;
        e.stopPropagation();
        onStartRename();
      }}
      title={isReadOnly ? currentFolder.name : 'Click to rename'}
    >
      {currentFolder.name}
    </h2>
  );
}

function FolderBreadcrumbs({
  breadcrumbs,
  onNavigateFolder,
}: {
  breadcrumbs: { id: string; name: string }[];
  onNavigateFolder: (id: string) => void;
}) {
  if (breadcrumbs.length <= 1) return null;

  return (
    <div className="flex items-center space-x-1.5 text-xs text-gray-500 overflow-x-auto whitespace-nowrap mt-0.5">
      {breadcrumbs.slice(0, -1).map((b, idx) => (
        <React.Fragment key={b.id}>
          {idx > 0 && <span className="text-gray-400">/</span>}
          <button
            type="button"
            data-breadcrumb-id={b.id}
            onClick={() => onNavigateFolder(b.id)}
            className="hover:underline cursor-pointer transition-all text-gray-600 hover:text-gray-900 max-w-30 truncate"
            title={b.name}
          >
            {b.name}
          </button>
        </React.Fragment>
      ))}
    </div>
  );
}

function FolderModalCloseButton({ onClose }: { onClose: () => void }) {
  return (
    <button
      type="button"
      onClick={onClose}
      className="text-gray-400 hover:text-gray-700 hover:bg-gray-100 rounded-full p-1.5 transition-colors cursor-pointer shrink-0 ml-auto flex items-center justify-center"
      aria-label="Close folder dialog"
    >
      <CloseIcon sx={{ fontSize: 20 }} className="opacity-60" />
    </button>
  );
}

function FolderModalTitleSection(
  props: FolderModalHeaderProps & { isEditingName: boolean },
) {
  const { currentFolder, isEditingName, committedRef } = props;
  const isReadOnly = props.isReadOnly ?? false;

  return (
    <div className="flex items-center min-w-0 flex-1 pr-4">
      <FolderBackButton
        parentId={currentFolder.parentId}
        onNavigateFolder={props.onNavigateFolder}
      />
      <div className="min-w-0 flex-1">
        {isEditingName ? (
          <FolderRenameInput
            currentFolder={currentFolder}
            editNameValue={props.editNameValue}
            setEditNameValue={props.setEditNameValue}
            setEditingNameId={props.setEditingNameId}
            committedRef={props.committedRef}
            onRenameResource={props.onRenameResource}
          />
        ) : (
          <FolderTitle
            currentFolder={currentFolder}
            isReadOnly={isReadOnly}
            onStartRename={() => {
              committedRef.current = false;
              props.setEditNameValue(currentFolder.name);
              props.setEditingNameId(currentFolder.id);
            }}
          />
        )}
        <FolderBreadcrumbs
          breadcrumbs={props.breadcrumbs}
          onNavigateFolder={props.onNavigateFolder}
        />
      </div>
    </div>
  );
}

export function FolderModalHeader(props: FolderModalHeaderProps) {
  const isEditingName = props.editingNameId === props.currentFolder.id;

  return (
    <div
      style={{ backgroundColor: '#FEFAF6' }}
      className="relative bg-[#FEFAF6] border-b border-neutral-200 px-4 py-4 sm:px-6 sm:py-5 flex items-center justify-between shrink-0"
    >
      <FolderModalTitleSection {...props} isEditingName={isEditingName} />
      <FolderModalCloseButton onClose={props.onClose} />
    </div>
  );
}

export default FolderModalHeader;

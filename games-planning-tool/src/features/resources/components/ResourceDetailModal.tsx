// 50% or more AI-generated
'use client';

import React, { useState, useCallback, useEffect, useRef } from 'react';
import CloseIcon from '@mui/icons-material/Close';
import LinkIcon from '@mui/icons-material/Link';
import FileDownloadIcon from '@mui/icons-material/FileDownload';
import { Resource } from '@/features/resources/types/resource';
import { CategoryEditor } from './CategoryEditor';

interface ResourceDetailModalProps {
  resource: Resource | null;
  nsoCategories?: string[];
  onClose: () => void;
  onRename?: (id: string, newName: string) => void;
  onCategoriesChange?: (id: string, newCategories: string[]) => void;
}

function ResourceDetailNameInput({
  editNameValue,
  setEditNameValue,
  commitNameEdit,
  setIsEditingName,
}: {
  editNameValue: string;
  setEditNameValue: (value: string) => void;
  commitNameEdit: () => void;
  setIsEditingName: React.Dispatch<React.SetStateAction<boolean>>;
}) {
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (inputRef.current) {
      inputRef.current.focus();
      inputRef.current.select();
    }
  }, []);

  return (
    <input
      ref={inputRef}
      type="text"
      value={editNameValue}
      onChange={(e) => setEditNameValue(e.target.value)}
      onBlur={commitNameEdit}
      onKeyDown={(e) => {
        if (e.key === 'Enter') commitNameEdit();
        if (e.key === 'Escape') setIsEditingName(false);
      }}
      className="text-2xl font-bold text-white bg-transparent text-center outline-none drop-shadow-md w-full max-w-xs"
      style={{
        background: 'transparent',
        border: 'none',
        borderBottom: '2px solid rgba(255,255,255,0.5)',
        borderRadius: 0,
        padding: 0,
      }}
    />
  );
}

function ResourceDetailName({
  resource,
  isEditingName,
  editNameValue,
  setEditNameValue,
  commitNameEdit,
  setIsEditingName,
}: {
  resource: Resource;
  isEditingName: boolean;
  editNameValue: string;
  setEditNameValue: (value: string) => void;
  commitNameEdit: () => void;
  setIsEditingName: React.Dispatch<React.SetStateAction<boolean>>;
}) {
  if (isEditingName) {
    return (
      <ResourceDetailNameInput
        editNameValue={editNameValue}
        setEditNameValue={setEditNameValue}
        commitNameEdit={commitNameEdit}
        setIsEditingName={setIsEditingName}
      />
    );
  }

  return (
    <h2
      id="detail-title"
      className="text-2xl font-bold text-white drop-shadow-md cursor-pointer hover:underline decoration-white/50 underline-offset-4"
      onClick={(e) => {
        e.stopPropagation();
        setEditNameValue(resource.name);
        setIsEditingName(true);
      }}
      title="Click to rename"
    >
      {resource.name}
    </h2>
  );
}

function ResourceDetailPreviewHeader({
  resource,
  isEditingName,
  editNameValue,
  setEditNameValue,
  commitNameEdit,
  setIsEditingName,
  onClose,
}: {
  resource: Resource;
  isEditingName: boolean;
  editNameValue: string;
  setEditNameValue: (value: string) => void;
  commitNameEdit: () => void;
  setIsEditingName: React.Dispatch<React.SetStateAction<boolean>>;
  onClose: () => void;
}) {
  return (
    <div className="relative h-48 w-full overflow-hidden bg-neutral-900 shrink-0">
      {resource.previewUrl && (
        /* eslint-disable-next-line @next/next/no-img-element -- Dynamic external preview URL */
        <img
          src={resource.previewUrl}
          alt={resource.name}
          className={`w-full h-full ${resource.type === 'link' ? 'object-contain p-12 bg-white' : 'object-cover'}`}
        />
      )}
      <div className="absolute inset-0 bg-slate-900/75 flex items-center justify-center p-6 text-center">
        <ResourceDetailName
          resource={resource}
          isEditingName={isEditingName}
          editNameValue={editNameValue}
          setEditNameValue={setEditNameValue}
          commitNameEdit={commitNameEdit}
          setIsEditingName={setIsEditingName}
        />
      </div>
      <button
        type="button"
        onClick={onClose}
        aria-label="Close dialog"
        className="absolute top-3 right-3 text-white/80 hover:text-white bg-black/40 hover:bg-black/60 rounded-full p-1.5 transition-colors flex items-center justify-center"
      >
        <CloseIcon
          sx={{ fontSize: 20 }}
          className="text-white pointer-events-none"
        />
      </button>
    </div>
  );
}

function ResourceCategoriesList({
  resource,
  isLink,
}: {
  resource: Resource;
  isLink: boolean;
}) {
  return (
    <div className="flex flex-wrap gap-2 items-center">
      <span className="inline-flex items-center px-2.5 py-1 rounded-md text-xs font-bold uppercase tracking-wider bg-neutral-100 text-neutral-800 border border-neutral-300">
        {isLink ? 'External Link' : 'Document File'}
      </span>
      {resource.categories.map((cat) => (
        <span
          key={cat}
          className="px-2.5 py-1 rounded-md text-xs font-medium bg-burgundy/10 text-burgundy border border-burgundy/20"
        >
          {cat}
        </span>
      ))}
      {resource.categories.length === 0 && (
        <span className="text-sm text-neutral-400 italic">No categories</span>
      )}
    </div>
  );
}

function ResourceDetailCategories({
  resource,
  isLink,
  isEditingCategories,
  setIsEditingCategories,
  onCategoriesChange,
  nsoCategories,
}: {
  resource: Resource;
  isLink: boolean;
  isEditingCategories: boolean;
  setIsEditingCategories: React.Dispatch<React.SetStateAction<boolean>>;
  onCategoriesChange?: (id: string, newCategories: string[]) => void;
  nsoCategories: string[];
}) {
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <span className="text-xs font-bold text-neutral-500 uppercase tracking-wider">
          Categories
        </span>
        {onCategoriesChange && (
          <button
            type="button"
            onClick={() => setIsEditingCategories(!isEditingCategories)}
            className="text-xs font-semibold text-burgundy hover:underline"
          >
            {isEditingCategories ? 'Done' : 'Edit Categories'}
          </button>
        )}
      </div>
      {isEditingCategories ? (
        <div className="p-4 bg-neutral-50 border border-neutral-200 rounded-xl">
          <CategoryEditor
            selectedCategories={resource.categories}
            onChange={(newCats) => onCategoriesChange?.(resource.id, newCats)}
            nsoCategories={nsoCategories}
          />
        </div>
      ) : (
        <ResourceCategoriesList resource={resource} isLink={isLink} />
      )}
    </div>
  );
}

function ResourceDetailFileInfo({
  file,
}: {
  file: { name: string; size?: number; type?: string } | undefined;
}) {
  return (
    <div className="p-4 bg-neutral-50 rounded-xl border border-neutral-200 space-y-2">
      <span className="text-xs font-bold text-neutral-500 uppercase tracking-wider">
        File Details
      </span>
      <div className="text-sm text-neutral-800 font-medium space-y-1">
        <div>
          File name:{' '}
          <span className="font-mono text-neutral-600">
            {file?.name || 'document'}
          </span>
        </div>
        {file?.size !== undefined && (
          <div>
            Size:{' '}
            <span className="text-neutral-600">
              {(file.size / (1024 * 1024)).toFixed(2)} MB
            </span>
          </div>
        )}
        {file?.type && (
          <div>
            Format: <span className="text-neutral-600">{file.type}</span>
          </div>
        )}
      </div>
    </div>
  );
}

function ResourceDetailInfo({ resource }: { resource: Resource }) {
  if (resource.type === 'link') {
    return (
      <div className="p-4 bg-neutral-50 rounded-xl border border-neutral-200 space-y-2">
        <span className="text-xs font-bold text-neutral-500 uppercase tracking-wider">
          Destination URL
        </span>
        <p className="text-sm font-mono text-neutral-800 break-all">
          {resource.URL}
        </p>
      </div>
    );
  }

  return (
    <ResourceDetailFileInfo
      file={resource.type === 'file' ? resource.file : undefined}
    />
  );
}

function ResourceDetailFooter({
  resource,
  onClose,
}: {
  resource: Resource;
  onClose: () => void;
}) {
  return (
    <div className="px-6 py-4 bg-[#FEFAF6] border-t border-neutral-200 flex items-center justify-end space-x-3 -mx-6 -mb-6">
      <button
        type="button"
        onClick={onClose}
        className="px-4 py-2 text-sm font-semibold text-neutral-700 hover:bg-neutral-200/70 rounded-xl transition-colors cursor-pointer"
      >
        Close
      </button>
      {resource.type === 'link' ? (
        <a
          href={resource.URL}
          target="_blank"
          rel="noopener noreferrer"
          className="px-5 py-2 text-sm font-bold text-white bg-slate-800 hover:bg-slate-700 rounded-xl shadow-md transition-all flex items-center space-x-2"
        >
          <span>Open Link</span>
          <LinkIcon sx={{ fontSize: 16 }} className="text-white" />
        </a>
      ) : (
        <a
          href={resource.type === 'file' ? resource.fileUrl || '#' : '#'}
          download={
            (resource.type === 'file' ? resource.file?.name : undefined) ||
            'resource'
          }
          className="px-5 py-2 text-sm font-bold text-white bg-slate-800 hover:bg-slate-700 rounded-xl shadow-md transition-all flex items-center space-x-2"
        >
          <span>Download File</span>
          <FileDownloadIcon sx={{ fontSize: 16 }} className="text-white" />
        </a>
      )}
    </div>
  );
}

function useResourceDetailName(
  resource: Resource | null,
  onRename?: (id: string, newName: string) => void,
) {
  const [isEditingName, setIsEditingName] = useState(false);
  const [editNameValue, setEditNameValue] = useState('');
  const commitNameEdit = useCallback(() => {
    const trimmed = editNameValue.trim();
    if (resource && trimmed && trimmed !== resource.name) {
      onRename?.(resource.id, trimmed);
    }
    setIsEditingName(false);
  }, [editNameValue, resource, onRename]);
  return {
    isEditingName,
    editNameValue,
    setEditNameValue,
    commitNameEdit,
    setIsEditingName,
  };
}

export function ResourceDetailModal(props: ResourceDetailModalProps) {
  const name = useResourceDetailName(props.resource, props.onRename);
  const [isEditingCategories, setIsEditingCategories] = useState(false);
  if (!props.resource) return null;
  const resource = props.resource;
  const isLink = resource.type === 'link';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="detail-title"
      className="fixed inset-0 z-60 flex items-center justify-center p-4"
    >
      <button
        type="button"
        tabIndex={-1}
        aria-label="Close dialog"
        className="fixed inset-0 bg-black/60 backdrop-blur-xs animate-in fade-in cursor-default border-none"
        onClick={props.onClose}
      />
      <div className="relative w-full max-w-lg max-h-[90vh] overflow-y-auto bg-white rounded-2xl shadow-2xl border border-neutral-200 z-10">
        <ResourceDetailPreviewHeader
          resource={resource}
          isEditingName={name.isEditingName}
          editNameValue={name.editNameValue}
          setEditNameValue={name.setEditNameValue}
          commitNameEdit={name.commitNameEdit}
          setIsEditingName={name.setIsEditingName}
          onClose={props.onClose}
        />
        <div className="p-6 space-y-6">
          <ResourceDetailCategories
            resource={resource}
            isLink={isLink}
            isEditingCategories={isEditingCategories}
            setIsEditingCategories={setIsEditingCategories}
            onCategoriesChange={props.onCategoriesChange}
            nsoCategories={props.nsoCategories ?? []}
          />
          <ResourceDetailInfo resource={resource} />
          <ResourceDetailFooter resource={resource} onClose={props.onClose} />
        </div>
      </div>
    </div>
  );
}

export default ResourceDetailModal;

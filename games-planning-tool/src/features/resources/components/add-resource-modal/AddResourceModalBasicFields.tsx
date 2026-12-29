// AI contribution: more than 50% AI-generated code
'use client';

import React from 'react';
import AddIcon from '@mui/icons-material/Add';
import CloseIcon from '@mui/icons-material/Close';
import ErrorOutlineIcon from '@mui/icons-material/ErrorOutlined';
import LinkIcon from '@mui/icons-material/Link';
import UploadFileIcon from '@mui/icons-material/UploadFile';

export function AddResourceModalHeader({ onClose }: { onClose: () => void }) {
  return (
    <div className="bg-[#FEFAF6] border-b border-neutral-200 px-6 py-4 text-gray-900 flex items-center justify-between">
      <div className="flex items-center space-x-2">
        <AddIcon
          sx={{ fontSize: 20 }}
          className="pointer-events-none opacity-80"
        />
        <h2 id="modal-title" className="text-lg font-bold text-gray-900">
          Add New Resource
        </h2>
      </div>
      <button
        type="button"
        onClick={onClose}
        className="text-gray-400 hover:text-gray-700 rounded-lg p-1 hover:bg-gray-100 transition-colors cursor-pointer flex items-center justify-center"
      >
        <CloseIcon
          sx={{ fontSize: 20 }}
          className="pointer-events-none opacity-60"
        />
      </button>
    </div>
  );
}

export function AddResourceErrorBanner({ message }: { message: string }) {
  return (
    <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-xs font-semibold text-red-700 flex items-center space-x-2">
      <ErrorOutlineIcon
        sx={{ fontSize: 16 }}
        className="shrink-0 text-red-600 pointer-events-none"
      />
      <span>{message}</span>
    </div>
  );
}

export function AddResourceNameField({
  resourceName,
  setResourceName,
}: {
  resourceName: string;
  setResourceName: (name: string) => void;
}) {
  return (
    <div>
      <label
        htmlFor="resource-name"
        className="block text-xs font-bold text-neutral-800 uppercase tracking-wider mb-1.5"
      >
        Resource Name <span className="text-red-600">*</span>
      </label>
      <input
        id="resource-name"
        type="text"
        required
        value={resourceName}
        onChange={(e) => setResourceName(e.target.value)}
        placeholder="e.g. LA 2028 Team Roster Guide"
        className="w-full px-4 py-2.5 text-sm bg-neutral-50 border border-neutral-300 rounded-xl focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-burgundy/20 focus:border-burgundy transition-all"
      />
    </div>
  );
}

function AddResourceTypeButton({
  type,
  selectedType,
  onSelect,
  icon,
  label,
}: {
  type: 'link' | 'file';
  selectedType: 'link' | 'file';
  onSelect: (type: 'link' | 'file') => void;
  icon: React.ReactNode;
  label: string;
}) {
  return (
    <button
      type="button"
      onClick={() => onSelect(type)}
      className={`flex items-center justify-center space-x-2 py-2.5 px-4 rounded-xl border text-sm font-semibold transition-all cursor-pointer ${
        selectedType === type
          ? 'bg-burgundy/10 border-burgundy text-burgundy shadow-xs'
          : 'bg-neutral-50 border-neutral-200 text-neutral-600 hover:bg-neutral-100'
      }`}
    >
      {icon}
      <span>{label}</span>
    </button>
  );
}

export function AddResourceTypeSelector({
  resourceType,
  setResourceType,
}: {
  resourceType: 'link' | 'file';
  setResourceType: (type: 'link' | 'file') => void;
}) {
  return (
    <div>
      <span className="block text-xs font-bold text-neutral-800 uppercase tracking-wider mb-2">
        Input Type <span className="text-red-600">*</span>
      </span>
      <div className="grid grid-cols-2 gap-3">
        <AddResourceTypeButton
          type="link"
          selectedType={resourceType}
          onSelect={setResourceType}
          icon={
            <LinkIcon sx={{ fontSize: 18 }} className="pointer-events-none" />
          }
          label="Website Link"
        />
        <AddResourceTypeButton
          type="file"
          selectedType={resourceType}
          onSelect={setResourceType}
          icon={
            <UploadFileIcon
              sx={{ fontSize: 18 }}
              className="pointer-events-none"
            />
          }
          label="Upload File"
        />
      </div>
    </div>
  );
}

export function AddResourceLinkInput({
  urlInput,
  setUrlInput,
}: {
  urlInput: string;
  setUrlInput: (url: string) => void;
}) {
  return (
    <div key="link">
      <label
        htmlFor="resource-url"
        className="block text-xs font-bold text-neutral-800 uppercase tracking-wider mb-1.5"
      >
        Website URL <span className="text-red-600">*</span>
      </label>
      <input
        id="resource-url"
        type="text"
        value={urlInput}
        onChange={(e) => setUrlInput(e.target.value)}
        placeholder="https://olympic.ca/handbook"
        className="w-full px-4 py-2.5 text-sm bg-neutral-50 border border-neutral-300 rounded-xl focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-burgundy/20 focus:border-burgundy transition-all"
      />
    </div>
  );
}

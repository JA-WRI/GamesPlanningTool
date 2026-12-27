// 50% or more AI-generated
'use client';

import React, { useState, useRef } from 'react';
import AddIcon from '@mui/icons-material/Add';
import CloseIcon from '@mui/icons-material/Close';
import ErrorOutlineIcon from '@mui/icons-material/ErrorOutlined';
import LinkIcon from '@mui/icons-material/Link';
import UploadFileIcon from '@mui/icons-material/UploadFile';
import CloudUploadIcon from '@mui/icons-material/CloudUpload';
import CheckIcon from '@mui/icons-material/Check';
import LinearProgress from '@mui/material/LinearProgress';
import {
  NewResourceInput,
  DEFAULT_CATEGORY,
  MAX_RESOURCE_FILE_SIZE,
  MAX_RESOURCE_FILE_SIZE_MESSAGE,
} from '@/features/resources/types/resource';
import {
  filterNsosBySearch,
  toggleCategorySelection,
} from '@/features/resources/utilities/resourceHelpers';

interface AddResourceModalProps {
  isOpen: boolean;
  preselectedCategory?: string;
  preselectedFolderId?: string;
  nsoCategories?: string[];
  onClose: () => void;
  onAddResource: (input: NewResourceInput) => Promise<void>;
}

type AddResourceFormProps = Omit<AddResourceModalProps, 'isOpen'>;

type PreparedResourceInput =
  { input: NewResourceInput; error: null } | { input: null; error: string };

function buildLinkInput(
  name: string,
  urlInput: string,
  categories: string[],
  parentId?: string,
): PreparedResourceInput {
  if (!urlInput.trim()) {
    return {
      input: null,
      error: 'Please provide a valid URL for the resource.',
    };
  }
  let formattedUrl = urlInput.trim();
  if (!/^https?:\/\//i.test(formattedUrl)) {
    formattedUrl = `https://${formattedUrl}`;
  }
  return {
    input: {
      type: 'link',
      name,
      url: formattedUrl,
      categories,
      parentId,
    },
    error: null,
  };
}

function buildFileInput(
  name: string,
  file: File | null,
  categories: string[],
  parentId?: string,
): PreparedResourceInput {
  if (!file) {
    return { input: null, error: 'Please select or drop a file to upload.' };
  }
  if (file.size > MAX_RESOURCE_FILE_SIZE) {
    return { input: null, error: MAX_RESOURCE_FILE_SIZE_MESSAGE };
  }
  return {
    input: {
      type: 'file',
      name,
      file,
      categories,
      parentId,
    },
    error: null,
  };
}

function prepareResourceInput({
  resourceName,
  resourceType,
  urlInput,
  selectedFile,
  selectedCategories,
  preselectedFolderId,
}: {
  resourceName: string;
  resourceType: 'link' | 'file';
  urlInput: string;
  selectedFile: File | null;
  selectedCategories: string[];
  preselectedFolderId?: string;
}): PreparedResourceInput {
  const trimmedName = resourceName.trim();
  if (!trimmedName) {
    return { input: null, error: 'Please enter a name for the resource.' };
  }
  const finalCategories =
    selectedCategories.length > 0 ? selectedCategories : [DEFAULT_CATEGORY];
  return resourceType === 'link'
    ? buildLinkInput(
        trimmedName,
        urlInput,
        finalCategories,
        preselectedFolderId,
      )
    : buildFileInput(
        trimmedName,
        selectedFile,
        finalCategories,
        preselectedFolderId,
      );
}

async function submitPreparedResource({
  input,
  onAddResource,
  onClose,
  setErrorMessage,
  setIsSubmitting,
}: {
  input: NewResourceInput;
  onAddResource: (input: NewResourceInput) => Promise<void>;
  onClose: () => void;
  setErrorMessage: (message: string) => void;
  setIsSubmitting: (submitting: boolean) => void;
}) {
  setIsSubmitting(true);
  try {
    await onAddResource(input);
    onClose();
  } catch (error) {
    setErrorMessage(
      error instanceof Error ? error.message : 'Unable to add the resource.',
    );
  } finally {
    setIsSubmitting(false);
  }
}

function useAddResourceFileSelection(
  resourceName: string,
  setResourceName: (name: string) => void,
) {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isDraggingFile, setIsDraggingFile] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (file: File) => {
    setSelectedFile(file);
    if (!resourceName.trim()) {
      const baseName = file.name.replace(/\.[^/.]+$/, '').replace(/[_-]/g, ' ');
      setResourceName(baseName.charAt(0).toUpperCase() + baseName.slice(1));
    }
  };

  return {
    selectedFile,
    isDraggingFile,
    setIsDraggingFile,
    fileInputRef,
    handleFileChange,
  };
}

function useAddResourceForm(props: AddResourceFormProps) {
  const [resourceName, setResourceName] = useState('');
  const [resourceType, setResourceType] = useState<'link' | 'file'>('link');
  const [urlInput, setUrlInput] = useState('');
  const [selectedCategories, setSelectedCategories] = useState<string[]>(
    props.preselectedCategory ? [props.preselectedCategory] : [],
  );
  const [errorMessage, setErrorMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const file = useAddResourceFileSelection(resourceName, setResourceName);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');
    const prepared = prepareResourceInput({
      resourceName,
      resourceType,
      urlInput,
      selectedFile: file.selectedFile,
      selectedCategories,
      preselectedFolderId: props.preselectedFolderId,
    });
    if (!prepared.input) {
      setErrorMessage(prepared.error);
      return;
    }
    await submitPreparedResource({
      input: prepared.input,
      onAddResource: props.onAddResource,
      onClose: props.onClose,
      setErrorMessage,
      setIsSubmitting,
    });
  };

  return {
    resourceName,
    setResourceName,
    resourceType,
    setResourceType,
    urlInput,
    setUrlInput,
    selectedCategories,
    errorMessage,
    isSubmitting,
    handleSubmit,
    toggleCategory: (category: string) =>
      setSelectedCategories((prev) => toggleCategorySelection(prev, category)),
    ...file,
  };
}

function AddResourceModalHeader({ onClose }: { onClose: () => void }) {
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

function AddResourceErrorBanner({ message }: { message: string }) {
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

function AddResourceNameField({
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

function AddResourceTypeSelector({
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

function AddResourceLinkInput({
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

function SelectedFileSummary({ file }: { file: File }) {
  return (
    <div className="space-y-1">
      <span className="text-sm font-semibold text-neutral-800 block truncate">
        {file.name}
      </span>
      <span className="text-xs text-neutral-500 block">
        {(file.size / 1024).toFixed(1)} KB — Click or drag to replace
      </span>
    </div>
  );
}

function EmptyFileUploadPrompt() {
  return (
    <div className="space-y-1">
      <div className="w-10 h-10 rounded-full bg-neutral-100 flex items-center justify-center mx-auto mb-2 text-neutral-500">
        <CloudUploadIcon
          sx={{ fontSize: 24 }}
          className="pointer-events-none"
        />
      </div>
      <p className="text-sm font-semibold text-neutral-700">
        Click to upload or drag and drop
      </p>
      <p className="text-xs text-neutral-400 mt-1">
        PDF, Excel, Word, PowerPoint, or Image
      </p>
    </div>
  );
}

function AddResourceUploadProgress({
  selectedFile,
}: {
  selectedFile: File | null;
}) {
  return (
    <div role="status" aria-live="polite" className="mt-3 space-y-2">
      <p className="truncate text-xs font-semibold text-neutral-600">
        Uploading {selectedFile?.name}...
      </p>
      <div className="h-1.5 w-full overflow-hidden rounded-full bg-neutral-200">
        <LinearProgress
          sx={{
            height: '100%',
            backgroundColor: 'transparent',
            '& .MuiLinearProgress-bar': {
              backgroundColor: 'var(--color-burgundy)',
            },
          }}
        />
      </div>
    </div>
  );
}

function AddResourceFileDropArea({
  selectedFile,
  isDraggingFile,
  setIsDraggingFile,
  onFileChange,
  onClick,
}: {
  selectedFile: File | null;
  isDraggingFile: boolean;
  setIsDraggingFile: (dragging: boolean) => void;
  onFileChange: (file: File) => void;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onDragOver={(e) => {
        e.preventDefault();
        setIsDraggingFile(true);
      }}
      onDragLeave={() => setIsDraggingFile(false)}
      onDrop={(e) => {
        e.preventDefault();
        setIsDraggingFile(false);
        if (e.dataTransfer.files && e.dataTransfer.files[0]) {
          onFileChange(e.dataTransfer.files[0]);
        }
      }}
      onClick={onClick}
      className={`w-full border-2 border-dashed rounded-xl p-6 text-center cursor-pointer transition-all block ${
        isDraggingFile
          ? 'border-burgundy bg-burgundy/5'
          : 'border-neutral-300 hover:border-neutral-400 bg-neutral-50/50'
      }`}
    >
      {selectedFile ? (
        <SelectedFileSummary file={selectedFile} />
      ) : (
        <EmptyFileUploadPrompt />
      )}
    </button>
  );
}

function AddResourceFileInput({
  fileInputRef,
  selectedFile,
  isDraggingFile,
  setIsDraggingFile,
  isSubmitting,
  handleFileChange,
}: {
  fileInputRef: React.RefObject<HTMLInputElement | null>;
  selectedFile: File | null;
  isDraggingFile: boolean;
  setIsDraggingFile: (dragging: boolean) => void;
  isSubmitting: boolean;
  handleFileChange: (file: File) => void;
}) {
  return (
    <div key="file">
      <span className="block text-xs font-bold text-neutral-800 uppercase tracking-wider mb-1.5">
        File Input <span className="text-red-600">*</span>
      </span>
      <input
        ref={fileInputRef}
        type="file"
        className="hidden"
        onChange={(e) => {
          if (e.target.files && e.target.files[0]) {
            handleFileChange(e.target.files[0]);
          }
        }}
      />
      <AddResourceFileDropArea
        selectedFile={selectedFile}
        isDraggingFile={isDraggingFile}
        setIsDraggingFile={setIsDraggingFile}
        onFileChange={handleFileChange}
        onClick={() => fileInputRef.current?.click()}
      />
      {isSubmitting && (
        <AddResourceUploadProgress selectedFile={selectedFile} />
      )}
    </div>
  );
}

function AddResourceCategoryToggle({
  label,
  selected,
  onToggle,
}: {
  label: string;
  selected: boolean;
  onToggle: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onToggle}
      className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-all cursor-pointer flex items-center space-x-1.5 ${
        selected
          ? 'bg-burgundy border-burgundy text-white shadow-xs'
          : 'bg-white border-neutral-300 text-neutral-700 hover:border-neutral-400'
      }`}
    >
      {selected && (
        <CheckIcon
          sx={{ fontSize: 14 }}
          className="text-white pointer-events-none"
        />
      )}
      <span>{label}</span>
    </button>
  );
}

function AddResourceNsoToggle({
  nso,
  selected,
  onToggle,
}: {
  nso: string;
  selected: boolean;
  onToggle: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onToggle}
      className={`px-2.5 py-1 rounded-md text-[11px] font-medium border transition-colors cursor-pointer ${
        selected
          ? 'bg-burgundy border-burgundy text-white'
          : 'bg-white border-neutral-300 text-neutral-700 hover:bg-neutral-100'
      }`}
    >
      {nso}
    </button>
  );
}

function AddResourceNsoCategories({
  selectedCategories,
  nsoCategories,
  onToggle,
}: {
  selectedCategories: string[];
  nsoCategories: string[];
  onToggle: (category: string) => void;
}) {
  const [nsoSearchFilter, setNsoSearchFilter] = useState('');
  const filteredNsos = filterNsosBySearch(nsoCategories, nsoSearchFilter);

  return (
    <div className="border border-neutral-200 rounded-xl p-3 bg-neutral-50">
      <div className="flex items-center justify-between mb-2">
        <span className="text-xs font-bold text-neutral-700">
          National Sport Organizations (NSOs)
        </span>
        <input
          type="text"
          placeholder="Filter NSOs..."
          value={nsoSearchFilter}
          onChange={(e) => setNsoSearchFilter(e.target.value)}
          className="px-2.5 py-1 text-xs bg-white border border-neutral-300 rounded-md focus:outline-hidden focus:border-burgundy"
        />
      </div>
      <div className="max-h-36 overflow-y-auto pr-1 flex flex-wrap gap-1.5 no-scrollbar">
        {filteredNsos.map((nso) => (
          <AddResourceNsoToggle
            key={nso}
            nso={nso}
            selected={selectedCategories.includes(nso)}
            onToggle={() => onToggle(nso)}
          />
        ))}
      </div>
    </div>
  );
}

function AddResourceCategoriesSection({
  selectedCategories,
  nsoCategories,
  onToggle,
}: {
  selectedCategories: string[];
  nsoCategories: string[];
  onToggle: (category: string) => void;
}) {
  return (
    <div>
      <div className="flex items-center justify-between mb-1.5">
        <span className="block text-xs font-bold text-neutral-800 uppercase tracking-wider">
          Categories
        </span>
        <span className="text-[11px] text-neutral-500 italic">
          {selectedCategories.length === 0
            ? 'None selected ("General" will be assigned automatically)'
            : `${selectedCategories.length} selected`}
        </span>
      </div>
      <div className="flex flex-wrap gap-2 mb-3">
        {['Winter Games', 'Summer Games'].map((cat) => (
          <AddResourceCategoryToggle
            key={cat}
            label={cat}
            selected={selectedCategories.includes(cat)}
            onToggle={() => onToggle(cat)}
          />
        ))}
      </div>
      <AddResourceNsoCategories
        selectedCategories={selectedCategories}
        nsoCategories={nsoCategories}
        onToggle={onToggle}
      />
    </div>
  );
}

function AddResourceModalFooter({
  resourceType,
  isSubmitting,
  onClose,
}: {
  resourceType: 'link' | 'file';
  isSubmitting: boolean;
  onClose: () => void;
}) {
  return (
    <div className="px-6 py-4 bg-[#FEFAF6] border-t border-neutral-200 flex items-center justify-end space-x-3 -mx-6 -mb-6">
      <button
        type="button"
        onClick={onClose}
        className="px-4 py-2 text-sm font-semibold text-neutral-700 hover:bg-neutral-100 rounded-xl transition-colors cursor-pointer"
      >
        Cancel
      </button>
      <button
        type="submit"
        disabled={isSubmitting}
        className="px-5 py-2 text-sm font-bold text-white bg-slate-800 hover:bg-slate-700 rounded-xl shadow-xs transition-all cursor-pointer flex items-center space-x-2 disabled:cursor-not-allowed disabled:opacity-60"
      >
        <span>
          {isSubmitting
            ? resourceType === 'file'
              ? 'Uploading...'
              : 'Adding...'
            : 'Add Resource'}
        </span>
      </button>
    </div>
  );
}

function AddResourceForm(props: AddResourceFormProps) {
  const form = useAddResourceForm(props);

  return (
    <div className="relative w-full max-w-xl bg-white rounded-2xl shadow-2xl border border-neutral-200 overflow-hidden my-8">
      <AddResourceModalHeader onClose={props.onClose} />
      <form onSubmit={form.handleSubmit} className="p-6 space-y-5 bg-white">
        {form.errorMessage && (
          <AddResourceErrorBanner message={form.errorMessage} />
        )}
        <AddResourceNameField
          resourceName={form.resourceName}
          setResourceName={form.setResourceName}
        />
        <AddResourceTypeSelector
          resourceType={form.resourceType}
          setResourceType={form.setResourceType}
        />
        {form.resourceType === 'link' ? (
          <AddResourceLinkInput
            urlInput={form.urlInput}
            setUrlInput={form.setUrlInput}
          />
        ) : (
          <AddResourceFileInput
            fileInputRef={form.fileInputRef}
            selectedFile={form.selectedFile}
            isDraggingFile={form.isDraggingFile}
            setIsDraggingFile={form.setIsDraggingFile}
            isSubmitting={form.isSubmitting}
            handleFileChange={form.handleFileChange}
          />
        )}
        <AddResourceCategoriesSection
          selectedCategories={form.selectedCategories}
          nsoCategories={props.nsoCategories ?? []}
          onToggle={form.toggleCategory}
        />
        <AddResourceModalFooter
          resourceType={form.resourceType}
          isSubmitting={form.isSubmitting}
          onClose={props.onClose}
        />
      </form>
    </div>
  );
}

export function AddResourceModal({
  isOpen,
  preselectedCategory,
  preselectedFolderId,
  nsoCategories,
  onClose,
  onAddResource,
}: AddResourceModalProps) {
  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-title"
      className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in overflow-y-auto"
    >
      <AddResourceForm
        preselectedCategory={preselectedCategory}
        preselectedFolderId={preselectedFolderId}
        nsoCategories={nsoCategories}
        onClose={onClose}
        onAddResource={onAddResource}
      />
    </div>
  );
}

export default AddResourceModal;

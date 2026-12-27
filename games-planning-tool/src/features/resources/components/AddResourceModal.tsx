// 50% or more AI-generated
'use client';

import React, { useState, useRef } from 'react';
import {
  NewResourceInput,
  DEFAULT_CATEGORY,
  MAX_RESOURCE_FILE_SIZE,
  MAX_RESOURCE_FILE_SIZE_MESSAGE,
} from '@/features/resources/types/resource';
import { toggleCategorySelection } from '@/features/resources/utilities/resourceHelpers';
import {
  AddResourceErrorBanner,
  AddResourceLinkInput,
  AddResourceModalHeader,
  AddResourceNameField,
  AddResourceTypeSelector,
} from './add-resource-modal/AddResourceModalBasicFields';
import { AddResourceFileInput } from './add-resource-modal/AddResourceModalFileFields';
import { AddResourceCategoriesSection } from './add-resource-modal/AddResourceModalCategoryFields';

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

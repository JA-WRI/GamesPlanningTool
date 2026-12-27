// AI contribution: more than 50% AI-generated code
'use client';

import React from 'react';
import CloudUploadIcon from '@mui/icons-material/CloudUpload';
import LinearProgress from '@mui/material/LinearProgress';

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

export function AddResourceFileInput({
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

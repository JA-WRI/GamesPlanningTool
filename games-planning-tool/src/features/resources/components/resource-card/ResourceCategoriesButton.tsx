// AI contribution: more than 50% AI-generated code
'use client';

import React from 'react';
import LocalOfferOutlinedIcon from '@mui/icons-material/LocalOfferOutlined';
import { Resource } from '@/features/resources/types/resource';

export function ResourceCategoriesButton({
  resource,
  onEditCategories,
}: {
  resource: Resource;
  onEditCategories: (resource: Resource) => void;
}) {
  return (
    <div className="mt-1 flex justify-center w-full pointer-events-auto">
      <button
        type="button"
        data-testid={`categories-btn-${resource.id}`}
        onClick={(e) => {
          e.stopPropagation();
          e.preventDefault();
          onEditCategories(resource);
        }}
        className="opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 focus:opacity-100 transition-all duration-150 inline-flex items-center gap-1 px-2.5 py-0.5 text-[10px] font-semibold rounded-full bg-slate-900/95 text-white border border-slate-600/70 shadow-xs hover:bg-slate-800 hover:border-slate-500 hover:scale-105 active:scale-95 whitespace-nowrap cursor-pointer pointer-events-auto"
        title="Edit categories"
        aria-label="Edit categories"
      >
        <LocalOfferOutlinedIcon
          sx={{ fontSize: 11 }}
          className="text-slate-300"
          aria-hidden="true"
        />
        <span>Categories</span>
      </button>
    </div>
  );
}

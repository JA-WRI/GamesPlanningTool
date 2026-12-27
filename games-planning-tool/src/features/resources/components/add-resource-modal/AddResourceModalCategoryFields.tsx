// AI contribution: more than 50% AI-generated code
'use client';

import React, { useState } from 'react';
import CheckIcon from '@mui/icons-material/Check';
import { filterNsosBySearch } from '@/features/resources/utilities/resourceHelpers';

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

export function AddResourceCategoriesSection({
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

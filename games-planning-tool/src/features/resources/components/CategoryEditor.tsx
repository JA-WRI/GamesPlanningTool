// Made with AI agents (Antigravity)
import React, { useState } from 'react';
import { PRIMARY_CATEGORIES } from '@/features/resources/types/resource';
import {
  filterNsosBySearch,
  toggleCategorySelection,
} from '@/features/resources/utilities/resourceHelpers';

interface CategoryEditorProps {
  selectedCategories: string[];
  onChange: (newCategories: string[]) => void;
  nsoCategories?: string[];
}

function CategoryCheckbox({
  category,
  selected,
  onToggle,
}: {
  category: string;
  selected: boolean;
  onToggle: (category: string) => void;
}) {
  return (
    <label
      className={`cursor-pointer px-3 py-1.5 rounded-full text-xs font-medium transition-colors border ${
        selected
          ? 'bg-burgundy text-white border-burgundy'
          : 'bg-white text-gray-600 border-gray-300 hover:border-burgundy'
      }`}
    >
      <input
        type="checkbox"
        className="hidden"
        checked={selected}
        onChange={() => onToggle(category)}
      />
      {category}
    </label>
  );
}

function PrimaryCategoriesSection({
  selectedCategories,
  onToggle,
}: {
  selectedCategories: string[];
  onToggle: (category: string) => void;
}) {
  return (
    <div>
      <h4 className="text-sm font-semibold text-gray-700 mb-2">
        Primary Categories
      </h4>
      <div className="flex flex-wrap gap-2">
        {PRIMARY_CATEGORIES.map((cat) => (
          <CategoryCheckbox
            key={cat}
            category={cat}
            selected={selectedCategories.includes(cat)}
            onToggle={onToggle}
          />
        ))}
      </div>
    </div>
  );
}

function NsoCategoriesSection({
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
    <div>
      <div className="flex items-center justify-between mb-2">
        <h4 className="text-sm font-semibold text-gray-700">
          NSO Associations
        </h4>
        <input
          type="text"
          placeholder="Search NSOs..."
          value={nsoSearchFilter}
          onChange={(e) => setNsoSearchFilter(e.target.value)}
          className="text-xs px-2 py-1 border border-gray-300 rounded focus:ring-1 focus:ring-burgundy focus:border-burgundy outline-none w-32"
        />
      </div>
      <div className="flex flex-wrap gap-2 max-h-32 overflow-y-auto p-1 border border-gray-100 rounded">
        {filteredNsos.map((nso) => (
          <NsoCategoryOption
            key={nso}
            nso={nso}
            selected={selectedCategories.includes(nso)}
            onToggle={onToggle}
          />
        ))}
        {filteredNsos.length === 0 && (
          <p className="text-xs text-gray-400 p-1">No matching NSOs found.</p>
        )}
      </div>
    </div>
  );
}

function NsoCategoryOption({
  nso,
  selected,
  onToggle,
}: {
  nso: string;
  selected: boolean;
  onToggle: (category: string) => void;
}) {
  return (
    <label
      className={`cursor-pointer px-3 py-1 rounded-full text-xs font-medium transition-colors border ${
        selected
          ? 'bg-burgundy text-white border-burgundy'
          : 'bg-white text-gray-600 border-gray-300 hover:border-burgundy'
      }`}
    >
      <input
        type="checkbox"
        className="hidden"
        checked={selected}
        onChange={() => onToggle(nso)}
      />
      {nso}
    </label>
  );
}

export function CategoryEditor({
  selectedCategories,
  onChange,
  nsoCategories = [],
}: CategoryEditorProps) {
  const handleToggle = (category: string) => {
    onChange(toggleCategorySelection(selectedCategories, category));
  };

  return (
    <div className="space-y-4">
      <PrimaryCategoriesSection
        selectedCategories={selectedCategories}
        onToggle={handleToggle}
      />
      <NsoCategoriesSection
        selectedCategories={selectedCategories}
        nsoCategories={nsoCategories}
        onToggle={handleToggle}
      />
    </div>
  );
}

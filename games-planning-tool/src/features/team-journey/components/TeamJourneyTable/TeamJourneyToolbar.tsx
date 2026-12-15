// AI contribution: less than 50%
import type { ReactNode } from 'react';
import SearchBar from '@/components/commons/SearchBar';

interface TeamJourneyToolbarProps {
  searchQuery: string;
  saveError: string | null;
  onSearchChange: (value: string) => void;
  actions?: ReactNode;
}

export default function TeamJourneyToolbar({
  searchQuery,
  saveError,
  onSearchChange,
  actions,
}: TeamJourneyToolbarProps) {
  return (
    <div className="space-y-3">
      <div className="flex items-center gap-3">
        <div className="min-w-0 flex-1">
          <SearchBar
            value={searchQuery}
            onChange={onSearchChange}
            placeholder="Search staff and athletes..."
            clearable
          />
        </div>
        {actions}
      </div>
      {saveError && <p className="text-red-600">{saveError}</p>}
    </div>
  );
}

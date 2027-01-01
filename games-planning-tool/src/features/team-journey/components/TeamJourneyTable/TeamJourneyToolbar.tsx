// AI contribution: less than 50%
import type { ReactNode } from 'react';
import SearchBar from '@/components/commons/SearchBar';

interface TeamJourneyToolbarProps {
  searchQuery: string;
  saveError: string | null;
  onSearchChange: (value: string) => void;
  columnsMenu?: ReactNode;
  toolbarActions?: ReactNode;
}

export default function TeamJourneyToolbar({
  searchQuery,
  saveError,
  onSearchChange,
  columnsMenu,
  toolbarActions,
}: TeamJourneyToolbarProps) {
  return (
    <div className="space-y-3">
      <div className="flex items-center gap-3">
        <div className="flex min-w-0 flex-1 items-center gap-3">
          <div className="w-full max-w-sm">
            <SearchBar
              value={searchQuery}
              onChange={onSearchChange}
              placeholder="Search staff and athletes..."
              clearable
            />
          </div>
          {columnsMenu}
        </div>
        {toolbarActions && (
          <div className="flex shrink-0 items-center gap-2">
            {toolbarActions}
          </div>
        )}
      </div>
      {saveError && <p className="text-red-600">{saveError}</p>}
    </div>
  );
}

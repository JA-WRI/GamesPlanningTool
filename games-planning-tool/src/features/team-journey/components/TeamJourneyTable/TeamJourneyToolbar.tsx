// AI contribution: less than 50%
import SearchBar from '@/components/commons/SearchBar';

interface TeamJourneyToolbarProps {
  searchQuery: string;
  saveError: string | null;
  onSearchChange: (value: string) => void;
}

export default function TeamJourneyToolbar({
  searchQuery,
  saveError,
  onSearchChange,
}: TeamJourneyToolbarProps) {
  return (
    <div className="space-y-3">
      <SearchBar
        value={searchQuery}
        onChange={onSearchChange}
        placeholder="Search staff and athletes..."
        clearable
      />

      {saveError && <p className="text-red-600">{saveError}</p>}
    </div>
  );
}

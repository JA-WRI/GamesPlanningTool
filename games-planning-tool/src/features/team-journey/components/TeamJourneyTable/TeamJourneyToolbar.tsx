// AI contribution: less than 50%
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
      <input
        type="search"
        placeholder="Search by first or last name..."
        value={searchQuery}
        onChange={(event) => onSearchChange(event.target.value)}
        className="w-full rounded-md border p-2"
      />

      {saveError && <p className="text-red-600">{saveError}</p>}
    </div>
  );
}

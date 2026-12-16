// AI contribution: less than 50% AI-generated
import GridHeaderPage from '@/components/commons/GridHeader';
import TeamJourneyToolbar from './TeamJourneyToolbar';
import type { useTeamJourneyGrid } from './useTeamJourneyGrid';

interface Props {
  grid: ReturnType<typeof useTeamJourneyGrid>;
  isPreview: boolean;
  setIsPreview: (value: boolean) => void;
  onEdit: () => void;
  onCancel: () => void;
  searchQuery: string;
  onSearchChange: (value: string) => void;
}

export default function TeamJourneyHeader({
  grid,
  isPreview,
  setIsPreview,
  onEdit,
  onCancel,
  searchQuery,
  onSearchChange,
}: Props) {
  return (
    <>
      <GridHeaderPage
        title="Team Journey"
        description="Manage your staff and athletes' Games details."
        isEditing={grid.isEditing}
        isPreview={isPreview}
        isSaving={grid.isSaving}
        onEditToggle={onEdit}
        onPreviewToggle={setIsPreview}
        onCancel={onCancel}
        onSave={grid.handleSave}
      />
      <TeamJourneyToolbar
        searchQuery={searchQuery}
        saveError={grid.saveError}
        onSearchChange={onSearchChange}
      />
    </>
  );
}

// AI contribution: more than 50% AI-generated
import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import TeamJourneyHeader from '@/features/team-journey/components/TeamJourneyTable/TeamJourneyHeader';
import GridHeaderPage from '@/components/commons/GridHeader';
import TeamJourneyToolbar from '@/features/team-journey/components/TeamJourneyTable/TeamJourneyToolbar';

vi.mock('@/components/commons/GridHeader', () => ({
  default: vi.fn(
    ({
      title,
      description,
      isEditing,
      isPreview,
      isSaving,
      onEditToggle,
      onPreviewToggle,
      onCancel,
      onSave,
    }) => (
      <div data-testid="grid-header">
        <h1>{title}</h1>
        <p>{description}</p>
        <span>{String(isEditing)}</span>
        <span>{String(isPreview)}</span>
        <span>{String(isSaving)}</span>
        <button onClick={onEditToggle}>Edit</button>
        <button onClick={() => onPreviewToggle(true)}>Preview</button>
        <button onClick={onCancel}>Cancel</button>
        <button onClick={onSave}>Save</button>
      </div>
    ),
  ),
}));

vi.mock(
  '@/features/team-journey/components/TeamJourneyTable/TeamJourneyToolbar',
  () => ({
    default: vi.fn(({ searchQuery, saveError, onSearchChange }) => (
      <div data-testid="team-journey-toolbar">
        <span>{searchQuery}</span>
        <span>{saveError}</span>
        <button onClick={() => onSearchChange('Alex')}>Search</button>
      </div>
    )),
  }),
);

const mockHandleSave = vi.fn();

const mockGrid = {
  isEditing: true,
  isSaving: false,
  saveError: null,
  handleSave: mockHandleSave,
} as unknown as ReturnType<
  typeof import('@/features/team-journey/components/TeamJourneyTable/useTeamJourneyGrid').useTeamJourneyGrid
>;

describe('TeamJourneyHeader', () => {
  const onEdit = vi.fn();
  const onCancel = vi.fn();
  const setIsPreview = vi.fn();
  const onSearchChange = vi.fn();

  const defaultProps = {
    grid: mockGrid,
    isPreview: false,
    setIsPreview,
    onEdit,
    onCancel,
    searchQuery: '',
    onSearchChange,
  };

  it('renders the page title and description', () => {
    render(<TeamJourneyHeader {...defaultProps} />);

    expect(screen.getByText('Team Journey')).toBeInTheDocument();
    expect(
      screen.getByText("Manage your staff and athletes' Games details."),
    ).toBeInTheDocument();
  });

  it('passes the grid state to GridHeaderPage', () => {
    render(<TeamJourneyHeader {...defaultProps} />);

    expect(vi.mocked(GridHeaderPage)).toHaveBeenCalledWith(
      expect.objectContaining({
        isEditing: true,
        isPreview: false,
        isSaving: false,
        onSave: mockHandleSave,
      }),
      undefined,
    );
  });

  it('passes the correct callbacks to GridHeaderPage', () => {
    render(<TeamJourneyHeader {...defaultProps} />);

    expect(vi.mocked(GridHeaderPage)).toHaveBeenCalledWith(
      expect.objectContaining({
        onEditToggle: onEdit,
        onPreviewToggle: setIsPreview,
        onCancel,
      }),
      undefined,
    );
  });

  it('passes the search query and save error to TeamJourneyToolbar', () => {
    render(<TeamJourneyHeader {...defaultProps} />);

    expect(vi.mocked(TeamJourneyToolbar)).toHaveBeenCalledWith(
      expect.objectContaining({
        searchQuery: '',
        saveError: null,
        onSearchChange,
      }),
      undefined,
    );
  });

  it('calls the preview callback when Preview is clicked', async () => {
    const user = userEvent.setup();

    render(<TeamJourneyHeader {...defaultProps} />);

    await user.click(screen.getByRole('button', { name: 'Preview' }));

    expect(setIsPreview).toHaveBeenCalledWith(true);
  });

  it('calls the edit, cancel, save and search callbacks', async () => {
    const user = userEvent.setup();

    render(<TeamJourneyHeader {...defaultProps} />);

    await user.click(screen.getByRole('button', { name: 'Edit' }));
    await user.click(screen.getByRole('button', { name: 'Cancel' }));
    await user.click(screen.getByRole('button', { name: 'Save' }));
    await user.click(screen.getByRole('button', { name: 'Search' }));

    expect(onEdit).toHaveBeenCalled();
    expect(onCancel).toHaveBeenCalled();
    expect(mockHandleSave).toHaveBeenCalled();
    expect(onSearchChange).toHaveBeenCalledWith('Alex');
  });
});

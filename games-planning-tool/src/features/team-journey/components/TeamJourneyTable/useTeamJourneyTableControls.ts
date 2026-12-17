// AI contribution: 50% or more AI-generated.
'use client';

import { useState } from 'react';
import type { useTeamJourneyGrid } from './useTeamJourneyGrid';

const DEFAULT_PINNED_FIELDS = ['firstName', 'lastName'];

export function useTeamJourneyTableControls(
  grid: ReturnType<typeof useTeamJourneyGrid>,
) {
  const [searchQuery, setSearchQuery] = useState('');
  const [isPreview, setIsPreview] = useState(false);
  const [pinnedFields, setPinnedFields] = useState(DEFAULT_PINNED_FIELDS);
  const togglePinned = (field: string) =>
    setPinnedFields((current) =>
      current.includes(field)
        ? current.filter((item) => item !== field)
        : [...current, field],
    );
  const handleEdit = () => {
    grid.setIsEditing(true);
    setIsPreview(false);
  };
  const handleCancel = () => {
    grid.handleCancel();
    setIsPreview(false);
  };
  return {
    searchQuery,
    setSearchQuery,
    isPreview,
    setIsPreview,
    pinnedFields,
    togglePinned,
    handleEdit,
    handleCancel,
  };
}

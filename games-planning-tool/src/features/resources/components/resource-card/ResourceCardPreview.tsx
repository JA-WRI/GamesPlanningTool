// AI contribution: more than 50% AI-generated code
'use client';

import React, { useState } from 'react';
import LinkIcon from '@mui/icons-material/Link';
import { Resource } from '@/features/resources/types/resource';
import {
  getFileTypeIcon,
  getResourceFaviconUrl,
} from '@/features/resources/utilities/resourceHelpers';
import { FolderCardView } from '../FolderCardView';

function ResourceLinkPreview({
  faviconUrl,
  faviconError,
  onFaviconError,
}: {
  faviconUrl: string;
  faviconError: boolean;
  onFaviconError: () => void;
}) {
  if (faviconUrl && !faviconError) {
    return (
      /* eslint-disable-next-line @next/next/no-img-element -- Dynamic external favicon with fallback handler */
      <img
        src={faviconUrl}
        alt=""
        draggable={false}
        className="w-11 h-11 sm:w-12 sm:h-12 object-contain pointer-events-none select-none drop-shadow-2xs"
        onError={onFaviconError}
      />
    );
  }

  return (
    <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-xl bg-blue-50 border border-blue-200/60 flex items-center justify-center text-blue-600 shadow-2xs">
      <LinkIcon sx={{ fontSize: 24 }} />
    </div>
  );
}

function ResourceFilePreview({ resource }: { resource: Resource }) {
  return (
    /* eslint-disable-next-line @next/next/no-img-element -- Dynamic file type icon with error fallback */
    <img
      src={getFileTypeIcon(resource)}
      alt=""
      draggable={false}
      className="w-11 h-13 sm:w-12 sm:h-14 object-contain pointer-events-none select-none drop-shadow-2xs"
      onError={(e) => {
        (e.target as HTMLElement).style.display = 'none';
      }}
    />
  );
}

export function ResourceCardPreview({
  resource,
  itemCount,
}: {
  resource: Resource;
  itemCount?: number;
}) {
  const [faviconError, setFaviconError] = useState(false);

  if (resource.type === 'folder') {
    return <FolderCardView resource={resource} itemCount={itemCount} />;
  }
  if (resource.type === 'link') {
    return (
      <ResourceLinkPreview
        faviconUrl={getResourceFaviconUrl(resource)}
        faviconError={faviconError}
        onFaviconError={() => setFaviconError(true)}
      />
    );
  }
  return <ResourceFilePreview resource={resource} />;
}

// AI contribution: more than 50% AI-generated code
'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Resource, FolderResource } from '@/features/resources/types/resource';
import { getFolderChildren } from '@/lib/resources-data';
import { ResourceCard } from '@/features/resources/components/ResourceCard';
import { FolderDirectoryModal } from '@/features/resources/components/FolderDirectoryModal';
import { ResourceDetailModal } from '@/features/resources/components/ResourceDetailModal';
import { openResourceInNewTab } from '@/features/resources/utilities/resourceHelpers';

interface DashboardResourceRowProps {
  nsoId?: string;
  viewerRole?: string;
  resources: Resource[];
}

function DashboardResourceHeader({
  showManageLink,
}: {
  showManageLink: boolean;
}) {
  return (
    <div className="flex justify-between items-center mb-4">
      <h2 className="text-xl font-bold">Resources</h2>
      {showManageLink && (
        <Link
          href="/admin/resource-management"
          className="px-4 py-1.5 text-sm font-semibold rounded-md shadow-xs transition-colors bg-white text-slate-800 border border-slate-300 hover:bg-slate-50 cursor-pointer"
        >
          Manage Resources
        </Link>
      )}
    </div>
  );
}

function DashboardResourceItem({
  resource,
  itemCount,
  onResourceClick,
}: {
  resource: Resource;
  itemCount?: number;
  onResourceClick: (resource: Resource) => void;
}) {
  return (
    <div className="shrink-0" style={{ width: '92px' }}>
      <ResourceCard
        resource={resource}
        isEditing={false}
        isSelected={false}
        canReorder={false}
        isDraggingThisCard={false}
        itemCount={itemCount}
        onToggleSelect={() => {}}
        onRoundButtonPointerDown={() => {}}
        onRoundButtonClick={() => {}}
        onCardPointerDown={() => {}}
        onClick={onResourceClick}
      />
    </div>
  );
}

function DashboardResourceList({
  resources,
  filteredResources,
  onResourceClick,
}: {
  resources: Resource[];
  filteredResources: Resource[];
  onResourceClick: (resource: Resource) => void;
}) {
  return (
    <div className="flex overflow-x-auto items-start gap-4 pb-4 custom-scrollbar w-full">
      {filteredResources.map((r) => (
        <DashboardResourceItem
          key={r.id}
          resource={r}
          itemCount={
            r.type === 'folder'
              ? getFolderChildren(resources, r.id).length
              : undefined
          }
          onResourceClick={onResourceClick}
        />
      ))}
      {filteredResources.length === 0 && (
        <p className="text-neutral-500 text-sm">
          No resources available for this dashboard.
        </p>
      )}
    </div>
  );
}

function useDashboardResourceRow(props: DashboardResourceRowProps) {
  const [activeDirectoryFolder, setActiveDirectoryFolder] =
    useState<FolderResource | null>(null);
  const [detailResource, setDetailResource] = useState<Resource | null>(null);
  const filteredResources = props.resources.filter((r) => !r.parentId);
  const handleResourceClick = (resource: Resource) => {
    if (resource.type === 'folder') setActiveDirectoryFolder(resource);
    else openResourceInNewTab(resource);
  };
  return {
    activeDirectoryFolder,
    setActiveDirectoryFolder,
    detailResource,
    setDetailResource,
    filteredResources,
    handleResourceClick,
  };
}

export function DashboardResourceRow(props: DashboardResourceRowProps) {
  const row = useDashboardResourceRow(props);

  return (
    <div className="flex flex-col relative w-full">
      <DashboardResourceHeader
        showManageLink={!props.nsoId && props.viewerRole !== 'nso'}
      />
      <DashboardResourceList
        resources={props.resources}
        filteredResources={row.filteredResources}
        onResourceClick={row.handleResourceClick}
      />
      {row.detailResource && (
        <ResourceDetailModal
          resource={row.detailResource}
          onClose={() => row.setDetailResource(null)}
        />
      )}
      {row.activeDirectoryFolder && (
        <FolderDirectoryModal
          folder={row.activeDirectoryFolder}
          allResources={props.resources}
          onClose={() => row.setActiveDirectoryFolder(null)}
          onSelectResourceDetail={row.setDetailResource}
          onCreateSubfolder={() => {}}
          onAddResourceToFolder={() => {}}
          onMoveResourceToFolder={() => {}}
          onReorderInFolder={() => {}}
          onDropOnMainPage={() => {}}
          isReadOnly={true}
        />
      )}
    </div>
  );
}

export default DashboardResourceRow;

// Made with AI agents (Antigravity)
'use client';

import React from 'react';
import { Resource } from '@/features/resources/types/resource';
import {
  ResourceCardProps,
  ResourceCardState,
  useResourceCard,
} from '@/features/resources/hooks/useResourceCardInteractions';
import { ResourceCategoriesButton } from './resource-card/ResourceCategoriesButton';
import { ResourceCardIconArea } from './resource-card/ResourceCardIconArea';
import { ResourceCardNameArea } from './resource-card/ResourceCardNameArea';
export { getFileTypeIcon } from '@/features/resources/utilities/resourceHelpers';

function getResourceCardClassName(
  isDraggingThisCard: boolean,
  isEditing: boolean,
  canReorder: boolean,
) {
  return `group relative flex flex-col items-center select-none w-full transition-all duration-150 ${
    isDraggingThisCard ? 'opacity-40 scale-95' : 'hover:-translate-y-0.5'
  } ${
    isEditing
      ? canReorder
        ? 'cursor-grab active:cursor-grabbing'
        : 'cursor-pointer'
      : 'cursor-pointer'
  }`;
}

function getResourceCardTitle(
  resource: Resource,
  isFolderDropTarget?: boolean,
  showRemovalSymbol?: boolean,
) {
  if (isFolderDropTarget) return `Drop into folder "${resource.name}"`;
  if (showRemovalSymbol) return `Remove "${resource.name}"`;
  return resource.name;
}

function ResourceCardRoot({ card }: { card: ResourceCardState }) {
  const className = getResourceCardClassName(
    card.isDraggingThisCard,
    card.isEditing,
    card.canReorder,
  );
  const title = getResourceCardTitle(
    card.resource,
    card.isFolderDropTarget,
    card.showRemovalSymbol,
  );

  return (
    <div
      data-resource-id={card.resource.id}
      data-resource-type={card.resource.type}
      role="button"
      tabIndex={0}
      aria-label={card.resource.name}
      onKeyDown={card.handleKeyDown}
      draggable={card.isCardDraggable}
      onDragStart={card.handleDragStartInternal}
      onDragOver={(e) => card.onDragOver?.(e, card.resource.id)}
      onDragEnd={card.handleDragEndInternal}
      onDrop={(e) => card.onDrop?.(e, card.resource.id)}
      onPointerDown={card.handlePointerDown}
      onClick={card.handleClick}
      className={className}
      title={title}
    >
      <ResourceCardIconArea card={card} />
      <ResourceCardNameArea card={card} />
      {card.onEditCategories && !card.isEditing && (
        <ResourceCategoriesButton
          resource={card.resource}
          onEditCategories={card.onEditCategories}
        />
      )}
    </div>
  );
}

export function ResourceCard(props: ResourceCardProps) {
  const card = useResourceCard(props);
  return <ResourceCardRoot card={card} />;
}

export default ResourceCard;

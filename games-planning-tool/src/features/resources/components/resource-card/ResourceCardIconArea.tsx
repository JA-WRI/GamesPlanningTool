// AI contribution: more than 50% AI-generated code
'use client';

import React from 'react';
import CheckIcon from '@mui/icons-material/Check';
import DragIndicatorIcon from '@mui/icons-material/DragIndicator';
import { ResourceCardState } from '@/features/resources/hooks/useResourceCardInteractions';
import { ResourceCardPreview } from './ResourceCardPreview';

function startRoundPointerTracking(
  e: React.PointerEvent,
  setIsRoundPointerDown: (down: boolean) => void,
  onRoundButtonPointerDown: (e: React.PointerEvent, id: string) => void,
  resourceId: string,
) {
  e.stopPropagation();
  setIsRoundPointerDown(true);
  const onUp = () => {
    setIsRoundPointerDown(false);
    window.removeEventListener('pointerup', onUp);
    window.removeEventListener('pointercancel', onUp);
  };
  window.addEventListener('pointerup', onUp);
  window.addEventListener('pointercancel', onUp);
  onRoundButtonPointerDown(e, resourceId);
}

function ResourceSelectionButton({ card }: { card: ResourceCardState }) {
  return (
    <button
      type="button"
      onPointerDown={(e) =>
        startRoundPointerTracking(
          e,
          card.setIsRoundPointerDown,
          card.onRoundButtonPointerDown,
          card.resource.id,
        )
      }
      onClick={(e) => {
        e.stopPropagation();
        card.onRoundButtonClick(card.resource.id);
      }}
      className="absolute top-1.5 right-1.5 z-30 p-0.5 cursor-pointer focus:outline-hidden"
      aria-label={card.isSelected ? 'Deselect resource' : 'Select resource'}
    >
      <div
        className={`w-5 h-5 rounded-full flex items-center justify-center transition-all duration-150 ${
          card.isSelected
            ? 'bg-white text-burgundy shadow-sm ring-1 ring-neutral-300 scale-105'
            : 'border-2 border-neutral-400 bg-white/90 hover:bg-white hover:border-neutral-600'
        }`}
      >
        {card.isSelected && (
          <CheckIcon
            sx={{ fontSize: 14 }}
            className="text-burgundy pointer-events-none"
          />
        )}
      </div>
    </button>
  );
}

function ResourceDragGrip() {
  return (
    <div className="absolute bottom-1 right-1 z-20 opacity-40 group-hover:opacity-90 transition-opacity pointer-events-none flex items-center justify-center">
      <DragIndicatorIcon
        sx={{ fontSize: 14 }}
        className="opacity-60 text-neutral-600 pointer-events-none"
      />
    </div>
  );
}

export function ResourceCardIconArea({ card }: { card: ResourceCardState }) {
  return (
    <div
      className={`relative w-full aspect-square flex items-center justify-center p-2 rounded-2xl transition-all duration-150 ${
        card.isFolderDropTarget
          ? 'ring-4 ring-amber-400 bg-amber-100/70 scale-105 shadow-md z-20'
          : card.isSelected
            ? 'bg-burgundy/10 ring-2 ring-burgundy'
            : 'bg-transparent hover:bg-black/[0.04]'
      }`}
    >
      <ResourceCardPreview
        resource={card.resource}
        showRemovalSymbol={card.showRemovalSymbol}
        itemCount={card.itemCount}
      />
      {card.isEditing && <ResourceSelectionButton card={card} />}
      {card.isEditing && card.canReorder && <ResourceDragGrip />}
    </div>
  );
}

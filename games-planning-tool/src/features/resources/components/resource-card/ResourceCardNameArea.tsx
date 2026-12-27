// AI contribution: more than 50% AI-generated code
'use client';

import React, { useEffect, useRef } from 'react';
import { ResourceCardState } from '@/features/resources/hooks/useResourceCardInteractions';

function ResourceNameInput({ card }: { card: ResourceCardState }) {
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (inputRef.current) {
      inputRef.current.focus();
      inputRef.current.select();
    }
  }, []);

  return (
    <input
      ref={inputRef}
      type="text"
      value={card.renameValue}
      onChange={(e) => card.setRenameValue(e.target.value)}
      onBlur={card.commitRename}
      onKeyDown={card.handleRenameKeyDown}
      onClick={(e) => e.stopPropagation()}
      onPointerDown={(e) => e.stopPropagation()}
      className="w-full text-center text-[11px] font-semibold text-neutral-900 bg-white border border-burgundy rounded px-1 py-0.5 outline-none shadow-xs focus:ring-1 focus:ring-burgundy"
    />
  );
}

function ResourceNameButton({ card }: { card: ResourceCardState }) {
  return (
    <button
      type="button"
      onClick={card.startRename}
      onDoubleClick={card.startRename}
      aria-label={`Rename ${card.resource.name}`}
      title={`Click to rename "${card.resource.name}"`}
      className={`w-full text-center bg-transparent border-0 p-0 text-[11px] sm:text-xs font-semibold text-neutral-800 leading-tight line-clamp-2 break-words transition-colors cursor-pointer hover:text-burgundy hover:underline decoration-neutral-300 underline-offset-2 ${
        card.isSelected ? 'text-burgundy' : ''
      }`}
    >
      {card.resource.name}
    </button>
  );
}

function ResourceNameText({ card }: { card: ResourceCardState }) {
  return (
    <span
      title={card.resource.name}
      className={`text-[11px] sm:text-xs font-semibold text-neutral-800 leading-tight line-clamp-2 break-words transition-colors cursor-default group-hover:text-neutral-950 ${
        card.isSelected ? 'text-burgundy' : ''
      }`}
    >
      {card.resource.name}
    </span>
  );
}

export function ResourceCardNameArea({ card }: { card: ResourceCardState }) {
  let content: React.ReactNode;
  if (card.isRenaming) {
    content = <ResourceNameInput card={card} />;
  } else if (card.onRename && !card.isEditing) {
    content = <ResourceNameButton card={card} />;
  } else {
    content = <ResourceNameText card={card} />;
  }

  return (
    <div className="mt-1 w-full text-center px-0.5 pointer-events-auto">
      {content}
    </div>
  );
}

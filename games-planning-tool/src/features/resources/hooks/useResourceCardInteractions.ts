// AI contribution: more than 50% AI-generated code
import React, { useCallback, useRef, useState } from 'react';
import { Resource } from '@/features/resources/types/resource';

export interface ResourceCardProps {
  resource: Resource;
  isEditing: boolean;
  isSelected: boolean;
  canReorder: boolean;
  canDrag?: boolean;
  isDraggingThisCard: boolean;
  showRemovalSymbol?: boolean;
  isFolderDropTarget?: boolean;
  itemCount?: number;
  onToggleSelect: (id: string) => void;
  onRoundButtonPointerDown: (e: React.PointerEvent, id: string) => void;
  onRoundButtonClick: (id: string) => void;
  onCardPointerDown: (e: React.PointerEvent, id: string) => void;
  onClick: (resource: Resource) => void;
  onRename?: (id: string, newName: string) => void;
  onEditCategories?: (resource: Resource) => void;
  onDragStart?: (e: React.DragEvent, id: string) => void;
  onDragOver?: (e: React.DragEvent, id: string) => void;
  onDragEnd?: (e: React.DragEvent) => void;
  onDrop?: (e: React.DragEvent, id: string) => void;
}

type ActivationEvent = {
  preventDefault: () => void;
  stopPropagation: () => void;
};

function useResourceCardRename(
  resource: Resource,
  isEditing: boolean,
  onRename?: (id: string, newName: string) => void,
) {
  const [isRenaming, setIsRenaming] = useState(false);
  const [renameValue, setRenameValue] = useState(resource.name);

  const commitRename = useCallback(() => {
    const trimmed = renameValue.trim();
    if (trimmed && trimmed !== resource.name) {
      onRename?.(resource.id, trimmed);
    } else {
      setRenameValue(resource.name);
    }
    setIsRenaming(false);
  }, [renameValue, resource.name, resource.id, onRename]);

  const startRename = (e: React.MouseEvent) => {
    if (onRename && !isEditing) {
      e.stopPropagation();
      e.preventDefault();
      setRenameValue(resource.name);
      setIsRenaming(true);
    }
  };

  const handleRenameKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    e.stopPropagation();
    if (e.key === 'Enter') {
      e.preventDefault();
      commitRename();
    } else if (e.key === 'Escape') {
      e.preventDefault();
      setRenameValue(resource.name);
      setIsRenaming(false);
    }
  };

  return {
    isRenaming,
    renameValue,
    setRenameValue,
    commitRename,
    startRename,
    handleRenameKeyDown,
  };
}

function useResourceCardDrag({
  resource,
  canDrag,
  canReorder,
  onDragStart,
  onDragEnd,
  onCardPointerDown,
}: ResourceCardProps) {
  const hasMovedDuringDrag = useRef(false);
  const [isRoundPointerDown, setIsRoundPointerDown] = useState(false);
  const isCardDraggable = (canDrag ?? canReorder) && !isRoundPointerDown;

  const handleDragStartInternal = (e: React.DragEvent) => {
    if (!isCardDraggable) {
      e.preventDefault();
      return;
    }
    hasMovedDuringDrag.current = true;
    onDragStart?.(e, resource.id);
  };

  const handleDragEndInternal = (e: React.DragEvent) => {
    onDragEnd?.(e);
    setTimeout(() => {
      hasMovedDuringDrag.current = false;
    }, 150);
  };

  const handlePointerDown = (e: React.PointerEvent) => {
    hasMovedDuringDrag.current = false;
    onCardPointerDown(e, resource.id);
  };

  return {
    hasMovedDuringDrag,
    isRoundPointerDown,
    setIsRoundPointerDown,
    isCardDraggable,
    handleDragStartInternal,
    handleDragEndInternal,
    handlePointerDown,
  };
}

function useResourceCardActivation(
  {
    resource,
    isEditing,
    onToggleSelect,
    onClick,
  }: Pick<
    ResourceCardProps,
    'resource' | 'isEditing' | 'onToggleSelect' | 'onClick'
  >,
  hasMovedDuringDrag: { current: boolean },
  isRenaming: boolean,
) {
  const activateCard = (e: ActivationEvent) => {
    if (hasMovedDuringDrag.current) {
      hasMovedDuringDrag.current = false;
      return;
    }
    if (isEditing) {
      e.preventDefault();
      e.stopPropagation();
      onToggleSelect(resource.id);
    } else {
      onClick(resource);
    }
  };

  const handleClick = (e: React.MouseEvent) => activateCard(e);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (isRenaming || e.target !== e.currentTarget) return;
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      activateCard(e);
    }
  };

  return { handleClick, handleKeyDown };
}

export function useResourceCard(props: ResourceCardProps) {
  const rename = useResourceCardRename(
    props.resource,
    props.isEditing,
    props.onRename,
  );
  const drag = useResourceCardDrag(props);
  const activation = useResourceCardActivation(
    props,
    drag.hasMovedDuringDrag,
    rename.isRenaming,
  );

  return {
    ...props,
    isRenaming: rename.isRenaming,
    renameValue: rename.renameValue,
    setRenameValue: rename.setRenameValue,
    commitRename: rename.commitRename,
    startRename: rename.startRename,
    handleRenameKeyDown: rename.handleRenameKeyDown,
    isRoundPointerDown: drag.isRoundPointerDown,
    setIsRoundPointerDown: drag.setIsRoundPointerDown,
    isCardDraggable: drag.isCardDraggable,
    handleDragStartInternal: drag.handleDragStartInternal,
    handleDragEndInternal: drag.handleDragEndInternal,
    handlePointerDown: drag.handlePointerDown,
    handleClick: activation.handleClick,
    handleKeyDown: activation.handleKeyDown,
  };
}

export type ResourceCardState = ReturnType<typeof useResourceCard>;

// AI contribution: 50% or more AI-generated.
'use client';

import { useEffect, useRef, type KeyboardEvent } from 'react';

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

export function usePanelFocus(onClose: () => void, pending: boolean) {
  const panelRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const trigger = document.activeElement;
    panelRef.current?.focus();
    return () => {
      if (trigger instanceof HTMLElement && trigger !== document.body) {
        trigger.focus();
      }
    };
  }, []);

  const onKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    if (event.key === 'Escape') {
      if (!pending) {
        event.preventDefault();
        onClose();
      }
      return;
    }
    if (event.key !== 'Tab' || !panelRef.current) return;
    const items = Array.from(
      panelRef.current.querySelectorAll<HTMLElement>(FOCUSABLE),
    );
    if (items.length === 0) return;
    const first = items[0];
    const last = items[items.length - 1];
    if (event.shiftKey) {
      if (
        document.activeElement === first ||
        document.activeElement === panelRef.current
      ) {
        event.preventDefault();
        last.focus();
      }
    } else if (document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  };

  return { panelRef, onKeyDown };
}

//50% or more AI generated
'use client';

import { useRef, type PointerEvent, type ReactNode } from 'react';
import Image from 'next/image';

export default function StatusPage({
  statusCode,
  icon,
  title,
  message,
}: {
  statusCode: number;
  icon?: ReactNode;
  title: string;
  message: string;
}) {
  return (
    // The negative margins cancel the application layout's padding, so the strap
    // meets the nav and a swinging pass is only cut off at the screen edge.
    <div className="-mx-4 -mt-4 overflow-clip px-4 pb-16">
      {/* Starts slightly tilted and swings to rest when the page loads. */}
      <div className="mx-auto max-w-md origin-top transition-[rotate] duration-1500 ease-[cubic-bezier(0.3,2.5,0.5,1)] motion-reduce:transition-none starting:rotate-3">
        <SwingOnDrag>
          <div className="h-16 w-7 bg-[#c8102e]" />
          <div className="relative z-10 h-10 w-3 rounded-b bg-muted" />
          <div className="-mt-6 w-full overflow-hidden rounded-3xl bg-surface text-center shadow-[0_12px_32px_rgba(43,36,40,0.14)]">
            <div className="border-b-8 border-gold bg-dark-burgundy px-8 pt-4 pb-20 text-white">
              <div className="mx-auto h-2.5 w-16 rounded-full bg-surface" />
              <div className="mt-8 text-9xl leading-none font-bold tracking-tight tabular-nums">
                {icon ?? statusCode}
              </div>
            </div>
            <Image
              src="/Team-Canada-logo.png"
              alt=""
              draggable={false}
              width={72}
              height={113}
              className="mx-auto -mt-14"
            />
            <div className="px-8 pt-6 pb-10">
              <h1 className="text-3xl leading-tight font-bold text-balance text-foreground">
                {title}
              </h1>
              <p className="mt-3 text-base leading-6 text-balance text-muted">
                {message}
              </p>
              {icon && (
                <p className="mt-4 text-sm text-muted">Error {statusCode}</p>
              )}
            </div>
          </div>
        </SwingOnDrag>
      </div>
    </div>
  );
}

const MAX_ANGLE = 45;

// Hangs its content from the top centre. Drag it sideways and let go, and it
// swings back to rest.
function SwingOnDrag({ children }: { children: ReactNode }) {
  // Angle between the card and the pointer when grabbed; null when not held.
  const grabOffset = useRef<number | null>(null);

  // Angle, in degrees, that would point the card at the pointer.
  function pointerAngle(event: PointerEvent<HTMLDivElement>) {
    // The parent doesn't rotate, so its top centre is the fixed pivot.
    const box = event.currentTarget.parentElement!.getBoundingClientRect();
    const x = event.clientX - (box.left + box.width / 2);
    const y = event.clientY - box.top;
    return (-Math.atan2(x, y) * 180) / Math.PI;
  }

  function grab(event: PointerEvent<HTMLDivElement>) {
    if (event.button !== 0) return;
    const card = event.currentTarget;
    // Catch it where it is, even in the middle of a swing.
    const angle = Number.parseFloat(getComputedStyle(card).rotate) || 0;
    card.getAnimations().forEach((animation) => animation.cancel());
    card.style.rotate = `${angle}deg`;
    card.setPointerCapture(event.pointerId);
    grabOffset.current = angle - pointerAngle(event);
  }

  function drag(event: PointerEvent<HTMLDivElement>) {
    if (grabOffset.current === null) return;
    const angle = pointerAngle(event) + grabOffset.current;
    event.currentTarget.style.rotate = `${Math.max(-MAX_ANGLE, Math.min(MAX_ANGLE, angle))}deg`;
  }

  function release(event: PointerEvent<HTMLDivElement>) {
    if (grabOffset.current === null) return;
    grabOffset.current = null;
    const card = event.currentTarget;
    const angle = Number.parseFloat(card.style.rotate) || 0;
    card.style.rotate = '';
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    card.animate(
      [1, -0.65, 0.4, -0.22, 0.1, 0].map((share) => ({
        rotate: `${angle * share}deg`,
        easing: 'ease-in-out',
      })),
      2200,
    );
  }

  return (
    <div
      // pan-y keeps vertical scrolling working on touch screens
      className="flex origin-top cursor-grab touch-pan-y flex-col items-center select-none active:cursor-grabbing"
      onPointerDown={grab}
      onPointerMove={drag}
      onPointerUp={release}
      onPointerCancel={release}
    >
      {children}
    </div>
  );
}

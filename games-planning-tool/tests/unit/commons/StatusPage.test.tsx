// @vitest-environment jsdom
//50% or more AI generated
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import StatusPage from '@/components/commons/StatusPage';

afterEach(cleanup);

describe('StatusPage', () => {
  it('shows the code, title and message it is given', () => {
    render(
      <StatusPage
        statusCode={418}
        title="Test title"
        message="Test message."
      />,
    );

    expect(screen.getByText('418')).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { level: 1, name: 'Test title' }),
    ).toBeInTheDocument();
    expect(screen.getByText('Test message.')).toBeInTheDocument();
  });
});

describe('dragging the pass', () => {
  const animate = vi.fn();
  let reducedMotion = false;

  // jsdom has no layout, so the pivot is at 0,0 and these browser APIs are missing.
  beforeEach(() => {
    reducedMotion = false;
    animate.mockClear();
    vi.stubGlobal('matchMedia', () => ({ matches: reducedMotion }));
    Object.assign(HTMLElement.prototype, {
      animate,
      getAnimations: () => [],
      setPointerCapture: () => {},
    });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  function dragTo(clientX: number, clientY: number) {
    const { container } = render(
      <StatusPage statusCode={404} title="Title" message="Message" />,
    );
    const card = container.querySelector<HTMLElement>('.cursor-grab')!;
    fireEvent.pointerDown(card, { button: 0, clientX: 0, clientY: 100 });
    fireEvent.pointerMove(card, { clientX, clientY });
    return card;
  }

  it('follows the pointer, then swings back to rest when let go', () => {
    const card = dragTo(-50, 100);
    expect(parseFloat(card.style.rotate)).toBeCloseTo(26.57, 1);

    fireEvent.pointerUp(card);
    const frames = animate.mock.calls[0][0].map((frame: { rotate: string }) =>
      parseFloat(frame.rotate),
    );
    expect(frames[0]).toBeCloseTo(26.57, 1);
    expect(frames[1]).toBeLessThan(0);
    expect(frames.at(-1)).toBe(0);
  });

  it('stops at the maximum angle', () => {
    expect(dragTo(500, 10).style.rotate).toBe('-45deg');
  });

  it('ignores the pointer when the card is not held', () => {
    const card = dragTo(-50, 100);
    fireEvent.pointerUp(card);
    fireEvent.pointerMove(card, { clientX: 50, clientY: 100 });
    expect(card.style.rotate).toBe('');
  });

  it('returns to rest without swinging when reduced motion is on', () => {
    reducedMotion = true;
    const card = dragTo(-50, 100);
    fireEvent.pointerUp(card);
    expect(card.style.rotate).toBe('');
    expect(animate).not.toHaveBeenCalled();
  });
});

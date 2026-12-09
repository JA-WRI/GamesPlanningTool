// AI contribution: over 50% AI-generated
import '@testing-library/jest-dom/vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import ParticipatingNsos from '@/features/system-settings/components/participating-nsos/ParticipatingNsos';
import LoadingParticipatingNsos from '@/app/(application)/admin/system-settings/[gameId]/participating-nsos/loading';
import ParticipatingNsosError from '@/app/(application)/admin/system-settings/[gameId]/participating-nsos/error';

const nsos = [
  { id: '1', name: 'Alpine Canada', sport: 'Alpine Skiing', isActive: true },
  { id: '2', name: 'Biathlon Canada', sport: 'Biathlon', isActive: false },
];

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('Participating NSOs', () => {
  it('shows names, sports and each NSO status', () => {
    render(<ParticipatingNsos initialNsos={nsos} />);
    expect(
      screen.getByRole('columnheader', { name: 'NSO Name' }),
    ).toBeInTheDocument();
    expect(screen.getByText('Alpine Canada')).toBeInTheDocument();
    expect(screen.getByText('Alpine Skiing')).toBeInTheDocument();
    expect(screen.getByText('Active')).toBeInTheDocument();
    expect(screen.getByText('Inactive')).toBeInTheDocument();
  });

  it('filters by name or sport, ignoring case and whitespace', () => {
    render(<ParticipatingNsos initialNsos={nsos} />);
    const search = screen.getByRole('textbox', {
      name: 'Search NSOs by name or sport',
    });
    fireEvent.change(search, { target: { value: '  SKIING ' } });
    expect(screen.getByText('Alpine Canada')).toBeInTheDocument();
    expect(screen.queryByText('Biathlon Canada')).not.toBeInTheDocument();
    fireEvent.change(search, { target: { value: 'biathlon canada' } });
    expect(screen.getByText('Biathlon Canada')).toBeInTheDocument();
    fireEvent.change(search, { target: { value: 'missing' } });
    expect(screen.getByText('No NSOs match your search.')).toBeInTheDocument();
  });

  it('shows an empty state for a Game with no participants', () => {
    render(<ParticipatingNsos initialNsos={[]} />);
    expect(
      screen.getByText('No NSOs participate in this Game yet.'),
    ).toBeInTheDocument();
  });

  it('switches edit and preview modes, keeps save disabled, and discards the draft', () => {
    render(<ParticipatingNsos initialNsos={nsos} />);
    fireEvent.click(screen.getByRole('button', { name: 'Edit' }));
    expect(screen.getByRole('button', { name: 'Save Changes' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Edit View' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    fireEvent.click(screen.getByRole('button', { name: 'Preview' }));
    expect(screen.getByRole('button', { name: 'Preview' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    expect(screen.getByText('Inactive')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Discard Draft' }));
    expect(screen.getByRole('button', { name: 'Edit' })).toBeInTheDocument();
    expect(screen.getByText('Biathlon Canada')).toBeInTheDocument();
  });

  it('renders loading and retryable error states', () => {
    const { unmount } = render(<LoadingParticipatingNsos />);
    expect(screen.getByRole('status')).toHaveTextContent(
      'Loading participating NSOs',
    );
    unmount();
    const retry = vi.fn();
    vi.spyOn(console, 'error').mockImplementation(() => {});
    render(
      <ParticipatingNsosError error={new Error('unavailable')} retry={retry} />,
    );
    expect(screen.getByRole('alert')).toHaveTextContent(
      'Could not load participating NSOs',
    );
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(retry).toHaveBeenCalledOnce();
  });
});

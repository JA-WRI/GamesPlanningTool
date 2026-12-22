// AI contribution: over 50% AI-generated
import '@testing-library/jest-dom/vitest';
import {
  cleanup,
  act,
  fireEvent,
  render,
  renderHook,
  screen,
  waitFor,
  within,
} from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  checkNsoRemoval,
  reactivateNso,
  saveNsoSeasonTags,
  saveParticipatingNsos,
} from '@/features/system-settings/actions/participatingNsos';
import ParticipatingNsos from '@/features/system-settings/components/participating-nsos/ParticipatingNsos';
import { useParticipatingNsos } from '@/features/system-settings/hooks/useParticipatingNsos';
import UnsavedChangesGuard from '@/components/system-settings/UnsavedChangesGuard';
import DraftNavigationGuard from '@/components/commons/DraftNavigationGuard';
import { deleteDraftDocument, saveDraftDocument } from '@/lib/draft-actions';
import type {
  ParticipatingNso,
  ParticipatingNsosDraft,
} from '@/features/system-settings/participating-nsos-types';
import LoadingParticipatingNsos from '@/app/(application)/admin/system-settings/[gameId]/participating-nsos/loading';
import ParticipatingNsosError from '@/app/(application)/admin/system-settings/[gameId]/participating-nsos/error';

const nsos: ParticipatingNso[] = [
  {
    id: '1',
    name: 'Alpine Canada',
    sport: 'Alpine Skiing',
    isActive: true,
    seasons: ['Summer'],
  },
  {
    id: '2',
    name: 'Biathlon Canada',
    sport: 'Biathlon',
    isActive: false,
    seasons: [],
  },
];
const catalog: ParticipatingNso[] = [
  nsos[0],
  {
    id: '3',
    name: 'Curling Canada',
    sport: 'Curling',
    isActive: true,
    seasons: ['Summer', 'Winter'],
  },
  {
    id: '4',
    name: 'Inactive Canada',
    sport: 'Skating',
    isActive: false,
    seasons: [],
  },
  {
    id: '5',
    name: 'Rowing Canada',
    sport: 'Rowing',
    isActive: true,
    seasons: ['Winter'],
  },
  nsos[1],
];

vi.mock('next/navigation', () => ({ useRouter: () => ({ refresh: vi.fn() }) }));
vi.mock('@/features/system-settings/actions/participatingNsos', () => ({
  checkNsoRemoval: vi.fn(),
  reactivateNso: vi.fn(),
  saveNsoSeasonTags: vi.fn(),
  saveParticipatingNsos: vi.fn(),
}));
vi.mock('@/lib/draft-actions', () => ({
  saveDraftDocument: vi.fn(),
  deleteDraftDocument: vi.fn(),
}));

function renderNsos(
  initialNsos = nsos,
  initialDraft: ParticipatingNsosDraft | null = null,
  initialNsoCatalog = catalog,
) {
  return render(
    <ParticipatingNsos
      gameId={8}
      gameName="Test Games"
      initialNsos={initialNsos}
      initialNsoCatalog={initialNsoCatalog}
      initialDraft={initialDraft}
      draftKey="admin:participating-nsos:8"
    />,
  );
}

beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(checkNsoRemoval).mockResolvedValue({ ok: true, blocked: false });
  vi.mocked(saveDraftDocument).mockResolvedValue(undefined);
  vi.mocked(deleteDraftDocument).mockResolvedValue(undefined);
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('Participating NSOs', () => {
  it('avoids duplicate additions and keeps a restored blocked row if it was already re-added', async () => {
    let finishSave!: (
      result: Awaited<ReturnType<typeof saveParticipatingNsos>>,
    ) => void;
    vi.mocked(saveParticipatingNsos).mockReturnValueOnce(
      new Promise((resolve) => {
        finishSave = resolve;
      }),
    );
    const { result } = renderHook(() =>
      useParticipatingNsos({
        gameId: 8,
        initialNsos: nsos,
        initialNsoCatalog: catalog,
        initialDraft: null,
        draftKey: 'admin:participating-nsos:8',
      }),
    );
    act(() => result.current.addNsos([nsos[0]]));
    expect(result.current.draftRows).toHaveLength(2);
    await act(async () => {
      await result.current.removeNso(nsos[0]);
    });
    act(() => result.current.addNsos([catalog[1]]));
    act(() => result.current.addNsos([catalog[1], catalog[1]]));
    expect(
      result.current.draftRows.filter((nso) => nso.id === catalog[1].id),
    ).toHaveLength(1);
    let saving!: Promise<void>;
    await act(async () => {
      saving = result.current.save();
      await waitFor(() => expect(saveParticipatingNsos).toHaveBeenCalled());
    });
    act(() => result.current.addNsos([nsos[0]]));
    await act(async () => {
      finishSave({
        ok: false,
        error: 'Planning data exists.',
        code: 'removal_blocked',
        blockedNsoId: nsos[0].id,
        conflict: undefined,
      });
      await saving;
    });
    expect(
      result.current.draftRows.filter((row) => row.id === nsos[0].id),
    ).toHaveLength(1);
    expect(result.current.draftRows).toContainEqual(catalog[1]);
    expect(result.current.blockedNso).toEqual(nsos[0]);
  });

  it('removes a newly added draft participant without checking persisted planning data', async () => {
    renderNsos();
    fireEvent.click(screen.getByRole('button', { name: 'Edit' }));
    fireEvent.click(screen.getByRole('button', { name: '+ Add NSO' }));
    fireEvent.click(
      screen.getByRole('checkbox', { name: 'Select Curling Canada, Curling' }),
    );
    fireEvent.click(screen.getByRole('button', { name: 'Add 1 to draft' }));
    await waitFor(() =>
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument(),
    );
    fireEvent.click(
      screen.getByRole('button', { name: 'Remove Curling Canada' }),
    );
    expect(screen.queryByText('Curling Canada')).not.toBeInTheDocument();
    expect(checkNsoRemoval).not.toHaveBeenCalled();
  });

  it('validates new NSO identities and resets the creation form when going back', async () => {
    renderNsos();
    fireEvent.click(screen.getByRole('button', { name: 'Edit' }));
    fireEvent.click(screen.getByRole('button', { name: '+ Add NSO' }));
    fireEvent.click(
      screen.getByRole('checkbox', {
        name: 'Select Curling Canada, Curling',
      }),
    );
    fireEvent.click(screen.getByRole('button', { name: 'Create new NSO' }));
    fireEvent.change(screen.getByRole('textbox', { name: 'NSO name' }), {
      target: { value: '  ' },
    });
    fireEvent.change(screen.getByRole('textbox', { name: 'Sport' }), {
      target: { value: 'Skiing' },
    });
    fireEvent.submit(document.querySelector('#create-nso-form')!);
    expect(screen.getByRole('alert')).toHaveTextContent(
      'Enter an NSO name and sport.',
    );
    fireEvent.change(screen.getByRole('textbox', { name: 'NSO name' }), {
      target: { value: '  curling canada ' },
    });
    fireEvent.change(screen.getByRole('textbox', { name: 'Sport' }), {
      target: { value: ' Hockey ' },
    });
    fireEvent.submit(document.querySelector('#create-nso-form')!);
    expect(screen.getByRole('alert')).toHaveTextContent(
      'An NSO with this name already exists.',
    );
    fireEvent.click(screen.getByRole('button', { name: 'Back' }));
    fireEvent.click(screen.getByRole('button', { name: 'Create new NSO' }));
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Back' }));
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    await waitFor(() =>
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument(),
    );
  });

  it('explains that an inactive catalog duplicate must be reactivated first', () => {
    renderNsos();
    fireEvent.click(screen.getByRole('button', { name: 'Edit' }));
    fireEvent.click(screen.getByRole('button', { name: '+ Add NSO' }));
    fireEvent.click(screen.getByRole('button', { name: 'Create new NSO' }));
    fireEvent.change(screen.getByRole('textbox', { name: 'NSO name' }), {
      target: { value: ' inactive canada ' },
    });
    fireEvent.change(screen.getByRole('textbox', { name: 'Sport' }), {
      target: { value: ' Hockey ' },
    });
    fireEvent.submit(document.querySelector('#create-nso-form')!);
    expect(screen.getByRole('alert')).toHaveTextContent(
      'already exists but is inactive',
    );
    expect(screen.getByRole('alert')).toHaveTextContent(
      'must be reactivated before it can be added',
    );
    expect(saveParticipatingNsos).not.toHaveBeenCalled();
  });

  it('explains that an inactive participant with the same name must be reactivated', () => {
    renderNsos();
    fireEvent.click(screen.getByRole('button', { name: 'Edit' }));
    fireEvent.click(screen.getByRole('button', { name: '+ Add NSO' }));
    fireEvent.click(screen.getByRole('button', { name: 'Create new NSO' }));
    fireEvent.change(screen.getByRole('textbox', { name: 'NSO name' }), {
      target: { value: ' BIATHLON canada ' },
    });
    fireEvent.change(screen.getByRole('textbox', { name: 'Sport' }), {
      target: { value: 'Different sport' },
    });
    fireEvent.submit(document.querySelector('#create-nso-form')!);
    expect(screen.getByRole('alert')).toHaveTextContent(
      'must be reactivated before it can be added',
    );
  });

  it('discards unconfirmed checkbox selections when cancelled or closed with Escape', async () => {
    renderNsos();
    fireEvent.click(screen.getByRole('button', { name: 'Edit' }));
    fireEvent.click(screen.getByRole('button', { name: '+ Add NSO' }));
    fireEvent.click(
      screen.getByRole('checkbox', {
        name: 'Select Curling Canada, Curling',
      }),
    );
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    await waitFor(() =>
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument(),
    );
    expect(screen.queryByText('Curling Canada')).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: '+ Add NSO' }));
    const dialog = screen.getByRole('dialog', { name: 'Add NSO to Game' });
    expect(
      within(dialog).getByRole('button', { name: 'Add 0 to draft' }),
    ).toBeDisabled();
    fireEvent.click(
      within(dialog).getByRole('checkbox', {
        name: 'Select Curling Canada, Curling',
      }),
    );
    fireEvent.keyDown(dialog, { key: 'Escape' });
    await waitFor(() =>
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument(),
    );
    expect(screen.queryByText('Curling Canada')).not.toBeInTheDocument();
    expect(saveParticipatingNsos).not.toHaveBeenCalled();
  });

  it('validates new identities against unsaved draft NSOs', () => {
    renderNsos();
    fireEvent.click(screen.getByRole('button', { name: 'Edit' }));
    fireEvent.click(screen.getByRole('button', { name: '+ Add NSO' }));
    fireEvent.click(screen.getByRole('button', { name: 'Create new NSO' }));
    fireEvent.change(screen.getByRole('textbox', { name: 'NSO name' }), {
      target: { value: 'Draft Canada' },
    });
    fireEvent.change(screen.getByRole('textbox', { name: 'Sport' }), {
      target: { value: 'Draft Sport' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Add to draft' }));
    fireEvent.click(screen.getByRole('button', { name: 'Create new NSO' }));
    fireEvent.change(screen.getByRole('textbox', { name: 'NSO name' }), {
      target: { value: ' draft canada ' },
    });
    fireEvent.change(screen.getByRole('textbox', { name: 'Sport' }), {
      target: { value: 'Another Sport' },
    });
    fireEvent.submit(document.querySelector('#create-nso-form')!);
    expect(screen.getByRole('alert')).toHaveTextContent('already exists');
    expect(screen.getByText('Draft Canada')).toBeInTheDocument();
    expect(saveParticipatingNsos).not.toHaveBeenCalled();
  });

  it('shows an edit-mode empty table with its actions column', () => {
    renderNsos([]);
    fireEvent.click(screen.getByRole('button', { name: 'Edit' }));
    expect(
      screen.getByText('No NSOs participate in this Game yet.').closest('td'),
    ).toHaveAttribute('colspan', '5');
  });

  it('keeps the participant when the removal check fails or rejects', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.mocked(checkNsoRemoval)
      .mockResolvedValueOnce({
        ok: false,
        error: 'Membership missing.',
        code: 'not_found',
      })
      .mockRejectedValueOnce(new Error('network error'));
    renderNsos();
    fireEvent.click(screen.getByRole('button', { name: 'Edit' }));
    fireEvent.click(
      screen.getByRole('button', { name: 'Remove Alpine Canada' }),
    );
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Membership missing.',
    );
    fireEvent.click(
      screen.getByRole('button', { name: 'Remove Alpine Canada' }),
    );
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Could not check whether this NSO can be removed.',
    );
    expect(screen.getByText('Alpine Canada')).toBeInTheDocument();
  });

  it('retains the saved result and warns when draft cleanup fails', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.mocked(deleteDraftDocument).mockRejectedValueOnce(
      new Error('cleanup failed'),
    );
    vi.mocked(saveParticipatingNsos).mockResolvedValueOnce({
      ok: true,
      nsos: [{ ...nsos[0], isActive: false }, nsos[1]],
      catalog,
    });
    renderNsos();
    fireEvent.click(screen.getByRole('button', { name: 'Edit' }));
    fireEvent.click(
      screen.getByRole('button', { name: /Change status of Alpine Canada/ }),
    );
    fireEvent.click(screen.getByRole('button', { name: 'Save Changes' }));
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Changes were saved, but the draft could not be removed.',
    );
    expect(
      within(screen.getByText('Alpine Canada').closest('tr')!).getByText(
        'Inactive',
      ),
    ).toBeInTheDocument();
  });

  it('reports a committed save and requires reload when catalog refresh fails', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.mocked(saveParticipatingNsos).mockResolvedValueOnce({
      ok: true,
      nsos: [{ ...nsos[0], isActive: false }, nsos[1]],
      catalogRefreshFailed: true,
    });
    renderNsos();
    fireEvent.click(screen.getByRole('button', { name: 'Edit' }));
    fireEvent.click(
      screen.getByRole('button', { name: /Change status of Alpine Canada/ }),
    );
    fireEvent.click(screen.getByRole('button', { name: 'Save Changes' }));
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Changes were saved, but the NSO catalog could not be refreshed',
    );
    expect(screen.getByRole('button', { name: 'Edit' })).toBeDisabled();
    expect(saveParticipatingNsos).toHaveBeenCalledOnce();
    expect(
      within(screen.getByText('Alpine Canada').closest('tr')!).getByText(
        'Inactive',
      ),
    ).toBeInTheDocument();
  });

  it.each(['malformed', 'unsupported'] as const)(
    'preserves a %s draft until explicitly discarded',
    async (issue) => {
      render(
        <ParticipatingNsos
          gameId={8}
          gameName="Test Games"
          initialNsos={nsos}
          initialNsoCatalog={catalog}
          initialDraft={null}
          initialDraftIssue={issue}
          draftKey="admin:participating-nsos:8"
        />,
      );
      expect(screen.getByRole('alert')).toHaveTextContent('preserved');
      expect(screen.getByRole('button', { name: 'Edit' })).toBeDisabled();
      expect(saveDraftDocument).not.toHaveBeenCalled();
      expect(deleteDraftDocument).not.toHaveBeenCalled();
      fireEvent.click(screen.getByRole('button', { name: 'Discard Draft' }));
      await waitFor(() =>
        expect(screen.getByRole('button', { name: 'Edit' })).toBeEnabled(),
      );
      expect(deleteDraftDocument).toHaveBeenCalledWith(
        'admin:participating-nsos:8',
      );
      expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    },
  );

  it('keeps an unusable draft protected when discard fails', async () => {
    vi.mocked(deleteDraftDocument).mockRejectedValueOnce(
      new Error('unavailable'),
    );
    vi.spyOn(console, 'error').mockImplementation(() => {});
    render(
      <ParticipatingNsos
        gameId={8}
        gameName="Test Games"
        initialNsos={nsos}
        initialNsoCatalog={catalog}
        initialDraft={null}
        initialDraftIssue="unsupported"
        draftKey="admin:participating-nsos:8"
      />,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Discard Draft' }));
    expect(await screen.findByText(/Could not discard/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Edit' })).toBeDisabled();
    expect(screen.getByText(/unsupported version/)).toBeInTheDocument();
  });

  it('shows names, sports and each NSO status', () => {
    renderNsos();
    expect(
      screen.getByRole('columnheader', { name: 'NSO Name' }),
    ).toBeInTheDocument();
    expect(screen.getByText('Alpine Canada')).toBeInTheDocument();
    expect(screen.getByText('Alpine Skiing')).toBeInTheDocument();
    expect(screen.getByText('Active')).toBeInTheDocument();
    expect(screen.getByText('Inactive')).toBeInTheDocument();
  });

  it('filters by name or sport, ignoring case and whitespace', () => {
    renderNsos();
    const search = screen.getByRole('textbox', {
      name: 'Search NSOs by name or sport',
    });
    fireEvent.change(search, { target: { value: '  SKIING ' } });
    expect(screen.getByText('Alpine Canada')).toBeInTheDocument();
    expect(screen.queryByText('Biathlon Canada')).not.toBeInTheDocument();
    fireEvent.change(search, { target: { value: 'ATHLON can' } });
    expect(screen.getByText('Biathlon Canada')).toBeInTheDocument();
    expect(screen.queryByText('Alpine Canada')).not.toBeInTheDocument();
    fireEvent.change(search, { target: { value: 'missing' } });
    expect(screen.getByText('No NSOs match your search.')).toBeInTheDocument();
  });

  it('filters the add dialog immediately by partial name or sport', () => {
    renderNsos();
    fireEvent.click(screen.getByRole('button', { name: 'Edit' }));
    fireEvent.click(screen.getByRole('button', { name: '+ Add NSO' }));
    const dialog = screen.getByRole('dialog', { name: 'Add NSO to Game' });
    const search = within(dialog).getByRole('textbox', {
      name: 'Search available NSOs by name or sport',
    });

    fireEvent.change(search, { target: { value: ' CURLING ca' } });
    expect(within(dialog).getByText('Curling Canada')).toBeInTheDocument();
    expect(within(dialog).queryByText('Rowing Canada')).not.toBeInTheDocument();

    fireEvent.change(search, { target: { value: ' OWING ' } });
    expect(within(dialog).getByText('Rowing Canada')).toBeInTheDocument();
    expect(
      within(dialog).queryByText('Curling Canada'),
    ).not.toBeInTheDocument();

    fireEvent.change(search, { target: { value: '' } });
    expect(within(dialog).getByText('Curling Canada')).toBeInTheDocument();
    expect(within(dialog).getByText('Rowing Canada')).toBeInTheDocument();
  });

  it('shows an empty state for a Game with no participants', () => {
    renderNsos([]);
    expect(
      screen.getByText('No NSOs participate in this Game yet.'),
    ).toBeInTheDocument();
  });

  it('switches edit and preview modes, keeps save disabled, and discards the draft', async () => {
    renderNsos();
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
    expect(
      await screen.findByRole('button', { name: 'Edit' }),
    ).toBeInTheDocument();
    expect(screen.getByText('Biathlon Canada')).toBeInTheDocument();
  });

  it('previews status drafts and restores both statuses on discard', async () => {
    renderNsos();
    fireEvent.click(screen.getByRole('button', { name: 'Edit' }));
    expect(
      screen.getByText(/status changes apply across all Games/i),
    ).toBeInTheDocument();
    fireEvent.click(
      screen.getByRole('button', { name: /Change status of Alpine Canada/ }),
    );
    fireEvent.click(
      screen.getByRole('button', { name: /Change status of Biathlon Canada/ }),
    );
    expect(screen.getByRole('button', { name: 'Save Changes' })).toBeEnabled();
    fireEvent.click(screen.getByRole('button', { name: 'Preview' }));
    expect(
      within(screen.getByText('Alpine Canada').closest('tr')!).getByText(
        'Inactive',
      ),
    ).toBeInTheDocument();
    expect(
      within(screen.getByText('Biathlon Canada').closest('tr')!).getByText(
        'Active',
      ),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: /Change status/ }),
    ).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Discard Draft' }));
    await screen.findByRole('button', { name: 'Edit' });
    expect(
      within(screen.getByText('Alpine Canada').closest('tr')!).getByText(
        'Active',
      ),
    ).toBeInTheDocument();
    expect(
      within(screen.getByText('Biathlon Canada').closest('tr')!).getByText(
        'Inactive',
      ),
    ).toBeInTheDocument();
    expect(saveParticipatingNsos).not.toHaveBeenCalled();
  });

  it('saves both activation and deactivation as draft status changes', async () => {
    vi.mocked(saveParticipatingNsos).mockResolvedValueOnce({
      ok: true,
      nsos: [
        { ...nsos[0], isActive: false },
        { ...nsos[1], isActive: true },
      ],
      catalog,
    });
    renderNsos();
    fireEvent.click(screen.getByRole('button', { name: 'Edit' }));
    fireEvent.click(
      screen.getByRole('button', { name: /Change status of Alpine Canada/ }),
    );
    fireEvent.click(
      screen.getByRole('button', { name: /Change status of Biathlon Canada/ }),
    );
    fireEvent.click(screen.getByRole('button', { name: 'Save Changes' }));
    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Edit' })).toBeInTheDocument(),
    );
    expect(saveParticipatingNsos).toHaveBeenCalledWith(
      8,
      expect.objectContaining({
        statusChanges: [
          { id: '1', previousIsActive: true, isActive: false },
          { id: '2', previousIsActive: false, isActive: true },
        ],
      }),
    );
  });

  it('prevents removing an NSO with an uncommitted status change', () => {
    renderNsos();
    fireEvent.click(screen.getByRole('button', { name: 'Edit' }));
    fireEvent.click(
      screen.getByRole('button', { name: /Change status of Alpine Canada/ }),
    );
    fireEvent.click(
      screen.getByRole('button', { name: 'Remove Alpine Canada' }),
    );
    expect(screen.getByRole('alert')).toHaveTextContent(
      'Revert the status change',
    );
    expect(checkNsoRemoval).not.toHaveBeenCalled();
  });

  it('flushes before navigating without a warning and restores the draft on return', async () => {
    const navigate = vi.fn((event: React.MouseEvent) => event.preventDefault());
    render(
      <UnsavedChangesGuard>
        <DraftNavigationGuard />
        {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- stands in for Next's Link */}
        <a href="/another-step" onClick={navigate}>
          Another step
        </a>
        <ParticipatingNsos
          gameId={8}
          gameName="Test Games"
          initialNsos={nsos}
          initialNsoCatalog={catalog}
          initialDraft={null}
          draftKey="admin:participating-nsos:8"
        />
      </UnsavedChangesGuard>,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Edit' }));
    fireEvent.click(
      screen.getByRole('button', { name: /Change status of Alpine Canada/ }),
    );
    fireEvent.click(screen.getByRole('link', { name: 'Another step' }));
    await waitFor(() => expect(navigate).toHaveBeenCalledOnce());
    expect(
      screen.queryByText('You have unsaved changes'),
    ).not.toBeInTheDocument();
    const savedDraft = vi.mocked(saveDraftDocument).mock
      .calls[0][1] as ParticipatingNsosDraft;
    expect(savedDraft.draftNsos[0].isActive).toBe(false);
    expect(saveParticipatingNsos).not.toHaveBeenCalled();
    cleanup();
    renderNsos(nsos, savedDraft);
    expect(screen.getByText('Draft restored')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Discard Draft' })).toBeEnabled();
    expect(screen.getByRole('button', { name: 'Edit' })).toBeEnabled();
    expect(
      screen.queryByRole('button', { name: 'Save Changes' }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Preview' }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: /Change status/ }),
    ).not.toBeInTheDocument();
    expect(
      within(screen.getByText('Alpine Canada').closest('tr')!).getByText(
        'Inactive',
      ),
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Edit' }));
    expect(screen.getByRole('button', { name: 'Save Changes' })).toBeEnabled();
  });

  it('preserves a previewed draft across navigation and returns in view mode', async () => {
    const navigate = vi.fn((event: React.MouseEvent) => event.preventDefault());
    render(
      <UnsavedChangesGuard>
        <DraftNavigationGuard />
        {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- stands in for Next's Link */}
        <a href="/another-step" onClick={navigate}>
          Another step
        </a>
        <ParticipatingNsos
          gameId={8}
          gameName="Test Games"
          initialNsos={nsos}
          initialNsoCatalog={catalog}
          initialDraft={null}
          draftKey="admin:participating-nsos:8"
        />
      </UnsavedChangesGuard>,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Edit' }));
    fireEvent.click(
      screen.getByRole('button', { name: /Change status of Alpine Canada/ }),
    );
    fireEvent.click(screen.getByRole('button', { name: 'Preview' }));
    fireEvent.click(screen.getByRole('link', { name: 'Another step' }));
    await waitFor(() => expect(navigate).toHaveBeenCalledOnce());
    const savedDraft = vi.mocked(saveDraftDocument).mock
      .calls[0][1] as ParticipatingNsosDraft;
    cleanup();
    renderNsos(nsos, savedDraft);
    expect(screen.getByText('Draft restored')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Discard Draft' })).toBeEnabled();
    expect(screen.getByRole('button', { name: 'Edit' })).toBeEnabled();
    expect(
      screen.queryByRole('button', { name: 'Preview' }),
    ).not.toBeInTheDocument();
    expect(
      within(screen.getByText('Alpine Canada').closest('tr')!).getByText(
        'Inactive',
      ),
    ).toBeInTheDocument();
    expect(saveParticipatingNsos).not.toHaveBeenCalled();
  });

  it('keeps status changes in the draft when saving fails', async () => {
    vi.mocked(saveParticipatingNsos).mockResolvedValueOnce({
      ok: false,
      error: 'NSO status changed elsewhere.',
      code: 'transaction_conflict',
      blockedNsoId: undefined,
      conflict: undefined,
    });
    renderNsos();
    fireEvent.click(screen.getByRole('button', { name: 'Edit' }));
    fireEvent.click(
      screen.getByRole('button', { name: /Change status of Alpine Canada/ }),
    );
    fireEvent.click(screen.getByRole('button', { name: 'Save Changes' }));
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'status changed elsewhere',
    );
    expect(
      within(screen.getByText('Alpine Canada').closest('tr')!).getByText(
        'Inactive',
      ),
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Save Changes' })).toBeEnabled();
  });

  it('autosaves edits and removes the draft on discard', async () => {
    renderNsos();
    fireEvent.click(screen.getByRole('button', { name: 'Edit' }));
    fireEvent.click(
      screen.getByRole('button', { name: /Change status of Alpine Canada/ }),
    );
    expect(await screen.findByText('Draft saved')).toBeInTheDocument();
    expect(saveDraftDocument).toHaveBeenCalledWith(
      'admin:participating-nsos:8',
      expect.objectContaining({
        draftNsos: expect.arrayContaining([
          expect.objectContaining({ id: '1', isActive: false }),
        ]),
      }),
      1,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Discard Draft' }));
    await screen.findByRole('button', { name: 'Edit' });
    expect(deleteDraftDocument).toHaveBeenCalledWith(
      'admin:participating-nsos:8',
    );
  });

  it('keeps the draft visible when discard fails', async () => {
    vi.mocked(deleteDraftDocument).mockRejectedValueOnce(
      new Error('unavailable'),
    );
    vi.spyOn(console, 'error').mockImplementation(() => {});
    renderNsos();
    fireEvent.click(screen.getByRole('button', { name: 'Edit' }));
    fireEvent.click(
      screen.getByRole('button', { name: /Change status of Alpine Canada/ }),
    );
    fireEvent.click(screen.getByRole('button', { name: 'Discard Draft' }));
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Could not discard',
    );
    expect(
      within(screen.getByText('Alpine Canada').closest('tr')!).getByText(
        'Inactive',
      ),
    ).toBeInTheDocument();
  });

  it('reports an autosave failure without committing the changes', async () => {
    vi.mocked(saveDraftDocument).mockRejectedValue(new Error('unavailable'));
    vi.spyOn(console, 'error').mockImplementation(() => {});
    renderNsos();
    fireEvent.click(screen.getByRole('button', { name: 'Edit' }));
    fireEvent.click(
      screen.getByRole('button', { name: /Change status of Alpine Canada/ }),
    );
    expect(await screen.findByText('Draft save failed')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Save Changes' }));
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Your edits are still on this page',
    );
    expect(saveParticipatingNsos).not.toHaveBeenCalled();
  });

  it('offers resolution for a restored draft with a stale status', async () => {
    const restored = {
      savedNsos: nsos,
      draftNsos: [{ ...nsos[0], isActive: false }, nsos[1]],
    };
    renderNsos([{ ...nsos[0], isActive: false }, nsos[1]], restored);
    expect(screen.getByRole('alert')).toHaveTextContent('Discard Draft');
    fireEvent.click(screen.getByRole('button', { name: 'Edit' }));
    expect(screen.getByRole('button', { name: 'Save Changes' })).toBeDisabled();
    expect(saveParticipatingNsos).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Discard Draft' }));
    expect(
      await screen.findByText(/Draft discarded. Reload/),
    ).toBeInTheDocument();
    expect(deleteDraftDocument).toHaveBeenCalledOnce();
    expect(screen.getByRole('button', { name: 'Edit' })).toBeDisabled();
  });

  it('offers the same resolution for a restored draft with stale memberships', () => {
    renderNsos([nsos[0]], {
      savedNsos: nsos,
      draftNsos: [nsos[1], catalog[1]],
    });
    expect(screen.getByRole('alert')).toHaveTextContent(
      'discards all pending changes',
    );
    expect(screen.getByText('Curling Canada')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Edit' }));
    expect(screen.getByRole('button', { name: 'Save Changes' })).toBeDisabled();
  });

  it('preserves a draft rejected for a concurrent membership change', async () => {
    vi.mocked(saveParticipatingNsos).mockResolvedValueOnce({
      ok: false,
      error: 'Participating NSOs changed elsewhere.',
      code: 'membership_conflict',
      conflict: 'membership',
      blockedNsoId: undefined,
    });
    renderNsos();
    fireEvent.click(screen.getByRole('button', { name: 'Edit' }));
    fireEvent.click(
      screen.getByRole('button', { name: /Change status of Alpine Canada/ }),
    );
    fireEvent.click(screen.getByRole('button', { name: 'Save Changes' }));
    expect(
      await screen.findByText(/Your draft is preserved/),
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Save Changes' })).toBeDisabled();
    expect(
      within(screen.getByText('Alpine Canada').closest('tr')!).getByText(
        'Inactive',
      ),
    ).toBeInTheDocument();
    expect(deleteDraftDocument).not.toHaveBeenCalled();
  });

  it('discards a restored draft to current database values', async () => {
    const restored = {
      savedNsos: nsos,
      draftNsos: [{ ...nsos[0], isActive: false }, nsos[1]],
    };
    const current = [{ ...nsos[0], name: 'Updated Canada' }, nsos[1]];
    renderNsos(current, restored);
    fireEvent.click(screen.getByRole('button', { name: 'Discard Draft' }));
    expect(await screen.findByText('Updated Canada')).toBeInTheDocument();
    expect(screen.queryByText('Alpine Canada')).not.toBeInTheDocument();
    expect(deleteDraftDocument).toHaveBeenCalledOnce();
    expect(
      screen.queryByRole('button', { name: 'Discard Draft' }),
    ).not.toBeInTheDocument();
  });

  it('displays restored additions and removals outside edit mode', () => {
    renderNsos(nsos, { savedNsos: nsos, draftNsos: [nsos[1], catalog[1]] });
    expect(screen.queryByText('Alpine Canada')).not.toBeInTheDocument();
    expect(screen.getByText('Curling Canada')).toBeInTheDocument();
    expect(
      screen.queryByRole('columnheader', { name: 'Actions' }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: '+ Add NSO' }),
    ).not.toBeInTheDocument();
  });

  it('displays season tags and updates global tags independently of the membership draft', async () => {
    const updatedNso: ParticipatingNso = {
      ...catalog[2],
      seasons: ['Summer'],
    };
    vi.mocked(saveNsoSeasonTags).mockResolvedValueOnce({
      ok: true,
      nso: updatedNso,
    });
    renderNsos();
    expect(screen.getByText('Summer')).toBeInTheDocument();
    expect(screen.getByText('Unclassified')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Edit' }));
    fireEvent.click(screen.getByRole('button', { name: '+ Add NSO' }));
    fireEvent.click(
      screen.getByRole('button', {
        name: 'Edit season tags for Inactive Canada',
      }),
    );
    expect(
      screen.getByText(/immediately saves classifications/i),
    ).toHaveTextContent(
      'Discarding the Game membership draft will not undo these global changes.',
    );
    const summerCheckbox = screen.getByRole('checkbox', {
      name: 'Summer season',
    });
    expect(summerCheckbox).not.toBeChecked();
    fireEvent.click(summerCheckbox);
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Edit season tags for Inactive Canada',
      }),
    );
    expect(
      screen.getByRole('checkbox', { name: 'Summer season' }),
    ).not.toBeChecked();
    fireEvent.click(screen.getByRole('checkbox', { name: 'Summer season' }));
    fireEvent.click(screen.getByRole('button', { name: 'Save Season Tags' }));

    await waitFor(() =>
      expect(saveNsoSeasonTags).toHaveBeenCalledWith('4', [], ['Summer']),
    );
    const updatedInactiveRow = (
      await screen.findByRole('button', {
        name: 'Edit season tags for Inactive Canada',
      })
    ).closest<HTMLDivElement>('div.grid');
    if (!updatedInactiveRow) throw new Error('NSO catalog row not found');
    expect(within(updatedInactiveRow).getByText('Summer')).toBeInTheDocument();
    expect(saveParticipatingNsos).not.toHaveBeenCalled();
  });

  it('keeps the season editor open and reports database failures', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.mocked(saveNsoSeasonTags).mockRejectedValueOnce(
      new Error('Database unavailable'),
    );
    renderNsos();
    fireEvent.click(screen.getByRole('button', { name: 'Edit' }));
    fireEvent.click(screen.getByRole('button', { name: '+ Add NSO' }));
    fireEvent.click(
      screen.getByRole('button', {
        name: 'Edit season tags for Inactive Canada',
      }),
    );
    fireEvent.click(screen.getByRole('button', { name: 'Save Season Tags' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Could not save season tags. Please try again.',
    );
    expect(
      screen.getByRole('dialog', { name: 'Edit NSO Season Tags' }),
    ).toBeInTheDocument();
    expect(saveParticipatingNsos).not.toHaveBeenCalled();
  });

  it('reactivates an unlinked NSO immediately, then allows selection without saving a membership', async () => {
    const inactive = { ...catalog[2], seasons: ['Summer'] as const };
    const eligibleCatalog: ParticipatingNso[] = [
      ...catalog.slice(0, 2),
      { ...inactive, seasons: [...inactive.seasons] },
      ...catalog.slice(3),
    ];
    vi.mocked(reactivateNso).mockResolvedValueOnce({
      ok: true,
      nso: { ...inactive, isActive: true, seasons: [...inactive.seasons] },
    });
    renderNsos(nsos, null, eligibleCatalog);
    fireEvent.click(screen.getByRole('button', { name: 'Edit' }));
    expect(screen.getByText(/Deactivating an NSO prevents/)).toHaveTextContent(
      'saved when you click Save Changes',
    );
    fireEvent.click(screen.getByRole('button', { name: '+ Add NSO' }));
    expect(
      screen.getByRole('checkbox', { name: 'Select Inactive Canada, Skating' }),
    ).toBeDisabled();
    expect(
      screen.queryByRole('button', { name: 'Reactivate Biathlon Canada' }),
    ).not.toBeInTheDocument();
    fireEvent.click(
      screen.getByRole('button', { name: 'Reactivate Inactive Canada' }),
    );
    const confirmation = screen.getByRole('dialog', {
      name: 'Reactivate Inactive Canada?',
    });
    expect(confirmation).toHaveTextContent('saved immediately');
    expect(confirmation).toHaveTextContent(
      'Discarding the Game membership draft will not undo it',
    );
    expect(reactivateNso).not.toHaveBeenCalled();
    fireEvent.click(
      within(confirmation).getByRole('button', { name: 'Reactivate NSO' }),
    );
    await waitFor(() => expect(reactivateNso).toHaveBeenCalledWith(8, '4'));
    const checkbox = await screen.findByRole('checkbox', {
      name: 'Select Inactive Canada, Skating',
    });
    expect(checkbox).toBeEnabled();
    expect(checkbox).not.toBeChecked();
    expect(saveParticipatingNsos).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Select all Summer' }));
    expect(checkbox).toBeChecked();
    fireEvent.click(screen.getByRole('button', { name: 'Add 2 to draft' }));
    expect(await screen.findByText('Inactive Canada')).toBeInTheDocument();
    expect(saveParticipatingNsos).not.toHaveBeenCalled();

    await waitFor(() =>
      expect(
        screen.getByRole('button', { name: 'Discard Draft' }),
      ).toBeInTheDocument(),
    );
    fireEvent.click(screen.getByRole('button', { name: 'Discard Draft' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Edit' }));
    fireEvent.click(screen.getByRole('button', { name: '+ Add NSO' }));
    expect(
      screen.getByRole('checkbox', { name: 'Select Inactive Canada, Skating' }),
    ).toBeEnabled();
    expect(
      screen.queryByRole('button', { name: 'Reactivate Inactive Canada' }),
    ).not.toBeInTheDocument();
    expect(saveParticipatingNsos).not.toHaveBeenCalled();
  });

  it('does not offer immediate reactivation for pending membership additions or removals', () => {
    renderNsos(nsos, {
      savedNsos: nsos,
      draftNsos: [nsos[0], catalog[2]],
    });
    fireEvent.click(screen.getByRole('button', { name: 'Edit' }));
    fireEvent.click(screen.getByRole('button', { name: '+ Add NSO' }));
    expect(
      screen.queryByRole('button', { name: 'Reactivate Biathlon Canada' }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Reactivate Inactive Canada' }),
    ).not.toBeInTheDocument();
  });

  it('allows cancellation and reports a failed reactivation without enabling selection', async () => {
    vi.mocked(reactivateNso).mockResolvedValueOnce({
      ok: false,
      code: 'conflict',
      error: 'NSO changed elsewhere.',
    });
    renderNsos();
    fireEvent.click(screen.getByRole('button', { name: 'Edit' }));
    fireEvent.click(screen.getByRole('button', { name: '+ Add NSO' }));
    fireEvent.click(
      screen.getByRole('button', { name: 'Reactivate Inactive Canada' }),
    );
    fireEvent.click(
      within(
        screen.getByRole('dialog', { name: 'Reactivate Inactive Canada?' }),
      ).getByRole('button', { name: 'Cancel' }),
    );
    expect(reactivateNso).not.toHaveBeenCalled();
    fireEvent.click(
      await screen.findByRole('button', { name: 'Reactivate Inactive Canada' }),
    );
    fireEvent.click(
      within(
        screen.getByRole('dialog', { name: 'Reactivate Inactive Canada?' }),
      ).getByRole('button', { name: 'Reactivate NSO' }),
    );
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'NSO changed elsewhere.',
    );
    fireEvent.click(
      within(
        screen.getByRole('dialog', { name: 'Reactivate Inactive Canada?' }),
      ).getByRole('button', { name: 'Cancel' }),
    );
    expect(
      await screen.findByRole('checkbox', {
        name: 'Select Inactive Canada, Skating',
      }),
    ).toBeDisabled();
    expect(saveParticipatingNsos).not.toHaveBeenCalled();
  });

  it('season-selects the full eligible catalog, deduplicates both-season NSOs, and cancels without staging', async () => {
    const inactiveSummer: ParticipatingNso = {
      ...catalog[2],
      seasons: ['Summer'],
    };
    const unclassified = {
      id: '6',
      name: 'Unclassified Canada',
      sport: 'Unclassified',
      isActive: true,
      seasons: [],
    };
    renderNsos(nsos, null, [
      ...catalog.slice(0, 2),
      inactiveSummer,
      catalog[3],
      catalog[4],
      unclassified,
    ]);
    fireEvent.click(screen.getByRole('button', { name: 'Edit' }));
    fireEvent.click(screen.getByRole('button', { name: '+ Add NSO' }));
    const dialog = screen.getByRole('dialog', { name: 'Add NSO to Game' });
    fireEvent.change(
      within(dialog).getByRole('textbox', {
        name: 'Search available NSOs by name or sport',
      }),
      { target: { value: 'unclassified' } },
    );
    fireEvent.click(
      within(dialog).getByRole('button', { name: 'Select all Summer' }),
    );
    expect(
      within(dialog).getByRole('button', { name: 'Add 1 to draft' }),
    ).toBeEnabled();
    fireEvent.click(
      within(dialog).getByRole('button', { name: 'Select all Winter' }),
    );
    expect(
      within(dialog).getByRole('button', { name: 'Add 2 to draft' }),
    ).toBeEnabled();
    fireEvent.click(
      within(dialog).getByRole('button', { name: 'Clear selection' }),
    );
    expect(
      within(dialog).getByRole('button', { name: 'Add 0 to draft' }),
    ).toBeDisabled();
    fireEvent.click(
      within(dialog).getByRole('button', { name: 'Select all Summer' }),
    );
    fireEvent.click(
      within(dialog).getByRole('button', { name: 'Select all Winter' }),
    );

    fireEvent.change(
      within(dialog).getByRole('textbox', {
        name: 'Search available NSOs by name or sport',
      }),
      { target: { value: 'curling' } },
    );
    fireEvent.click(
      within(dialog).getByRole('checkbox', {
        name: 'Select Curling Canada, Curling',
      }),
    );
    expect(
      within(dialog).getByRole('button', { name: 'Add 1 to draft' }),
    ).toBeEnabled();
    fireEvent.click(within(dialog).getByRole('button', { name: 'Cancel' }));
    await waitFor(() =>
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument(),
    );
    expect(screen.queryByText('Curling Canada')).not.toBeInTheDocument();
    expect(screen.queryByText('Rowing Canada')).not.toBeInTheDocument();
    expect(saveParticipatingNsos).not.toHaveBeenCalled();
  });

  it('selects multiple eligible NSOs across searches and stages them before saving', async () => {
    vi.mocked(saveParticipatingNsos).mockResolvedValueOnce({
      ok: true,
      nsos: [...nsos, catalog[1], catalog[3]],
      catalog,
    });
    renderNsos();
    fireEvent.click(screen.getByRole('button', { name: 'Edit' }));
    fireEvent.click(screen.getByRole('button', { name: '+ Add NSO' }));
    const dialog = screen.getByRole('dialog', { name: 'Add NSO to Game' });
    expect(
      within(dialog).getByRole('checkbox', {
        name: 'Select Alpine Canada, Alpine Skiing',
      }),
    ).toBeDisabled();
    expect(
      within(dialog).getByRole('checkbox', {
        name: 'Select Biathlon Canada, Biathlon',
      }),
    ).toBeDisabled();
    expect(
      within(dialog).getByRole('checkbox', {
        name: 'Select Inactive Canada, Skating',
      }),
    ).toBeDisabled();
    const search = within(dialog).getByRole('textbox', {
      name: 'Search available NSOs by name or sport',
    });
    fireEvent.change(search, { target: { value: 'curl' } });
    fireEvent.click(
      within(dialog).getByRole('checkbox', {
        name: 'Select Curling Canada, Curling',
      }),
    );
    fireEvent.change(search, { target: { value: 'rowing' } });
    expect(
      within(dialog).getByRole('button', { name: 'Add 1 to draft' }),
    ).toBeEnabled();
    fireEvent.click(
      within(dialog).getByRole('checkbox', {
        name: 'Select Rowing Canada, Rowing',
      }),
    );
    expect(
      within(dialog).getByRole('button', { name: 'Add 2 to draft' }),
    ).toBeEnabled();
    fireEvent.click(
      within(dialog).getByRole('checkbox', {
        name: 'Select Rowing Canada, Rowing',
      }),
    );
    expect(
      within(dialog).getByRole('button', { name: 'Add 1 to draft' }),
    ).toBeEnabled();
    fireEvent.click(
      within(dialog).getByRole('checkbox', {
        name: 'Select Rowing Canada, Rowing',
      }),
    );
    fireEvent.change(search, { target: { value: 'curl' } });
    expect(
      within(dialog).getByRole('checkbox', {
        name: 'Select Curling Canada, Curling',
      }),
    ).toBeChecked();
    expect(
      within(dialog).getByRole('button', { name: 'Add 2 to draft' }),
    ).toBeEnabled();
    expect(saveParticipatingNsos).not.toHaveBeenCalled();
    fireEvent.click(
      within(dialog).getByRole('button', { name: 'Add 2 to draft' }),
    );
    await waitFor(() =>
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument(),
    );
    expect(screen.getByText('Curling Canada')).toBeInTheDocument();
    expect(screen.getByText('Rowing Canada')).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: /Change status of Curling Canada/ }),
    ).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Save Changes' })).toBeEnabled();
    expect(saveParticipatingNsos).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Save Changes' }));
    await waitFor(() => expect(saveParticipatingNsos).toHaveBeenCalledOnce());
    expect(saveParticipatingNsos).toHaveBeenCalledWith(
      8,
      expect.objectContaining({
        existingIds: ['1', '2', '3', '5'],
        newNsos: [],
      }),
    );
  });

  it('blocks removal when the server reports planning data', async () => {
    vi.mocked(checkNsoRemoval).mockResolvedValueOnce({
      ok: true,
      blocked: true,
    });
    renderNsos();
    fireEvent.click(screen.getByRole('button', { name: 'Edit' }));
    fireEvent.click(
      screen.getByRole('button', { name: 'Remove Alpine Canada' }),
    );
    expect(
      await screen.findByRole('dialog', { name: 'Cannot Remove NSO' }),
    ).toHaveTextContent('Alpine Canada could not be removed from Test Games');
    fireEvent.click(screen.getByRole('button', { name: 'Close' }));
    await waitFor(() =>
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument(),
    );
    expect(screen.getByText('Alpine Canada')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Save Changes' })).toBeDisabled();
  });

  it('keeps new NSOs in the draft until saving and retains it on failure', async () => {
    vi.mocked(saveParticipatingNsos).mockResolvedValueOnce({
      ok: false,
      error: 'Could not save.',
      code: 'transaction_conflict',
      blockedNsoId: undefined,
      conflict: undefined,
    });
    renderNsos();
    fireEvent.click(screen.getByRole('button', { name: 'Edit' }));
    fireEvent.click(screen.getByRole('button', { name: '+ Add NSO' }));
    fireEvent.click(
      screen.getByRole('checkbox', {
        name: 'Select Curling Canada, Curling',
      }),
    );
    fireEvent.click(screen.getByRole('button', { name: 'Create new NSO' }));
    fireEvent.change(screen.getByRole('textbox', { name: 'NSO name' }), {
      target: { value: ' New Canada ' },
    });
    fireEvent.change(screen.getByRole('textbox', { name: 'Sport' }), {
      target: { value: ' New Sport ' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Add to draft' }));
    const dialog = screen.getByRole('dialog', { name: 'Add NSO to Game' });
    expect(dialog).toBeInTheDocument();
    expect(
      within(dialog).getByRole('button', { name: 'Add 1 to draft' }),
    ).toBeEnabled();
    expect(screen.getByText('New Canada')).toBeInTheDocument();
    fireEvent.click(
      within(dialog).getByRole('button', { name: 'Add 1 to draft' }),
    );
    await waitFor(() =>
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument(),
    );
    expect(screen.getByText('Curling Canada')).toBeInTheDocument();
    expect(saveParticipatingNsos).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Save Changes' }));
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Could not save.',
    );
    expect(screen.getByText('New Canada')).toBeInTheDocument();
    expect(saveParticipatingNsos).toHaveBeenCalledWith(
      8,
      expect.objectContaining({
        existingIds: ['1', '2', '3'],
        newNsos: [{ name: 'New Canada', sport: 'New Sport', seasons: [] }],
      }),
    );
  });

  it('stages new NSO season tags and persists them only with Save Changes', async () => {
    vi.mocked(saveParticipatingNsos).mockResolvedValueOnce({
      ok: true,
      nsos,
      catalog,
    });
    renderNsos();
    fireEvent.click(screen.getByRole('button', { name: 'Edit' }));
    fireEvent.click(screen.getByRole('button', { name: '+ Add NSO' }));
    fireEvent.click(screen.getByRole('button', { name: 'Create new NSO' }));
    fireEvent.change(screen.getByRole('textbox', { name: 'NSO name' }), {
      target: { value: 'New Winter Summer NSO' },
    });
    fireEvent.change(screen.getByRole('textbox', { name: 'Sport' }), {
      target: { value: 'Combined Sport' },
    });
    fireEvent.click(screen.getByRole('checkbox', { name: 'Summer season' }));
    fireEvent.click(screen.getByRole('checkbox', { name: 'Winter season' }));
    fireEvent.click(screen.getByRole('button', { name: 'Add to draft' }));

    expect(screen.getByText('New Winter Summer NSO')).toBeInTheDocument();
    expect(saveParticipatingNsos).not.toHaveBeenCalled();
    await waitFor(() =>
      expect(saveDraftDocument).toHaveBeenCalledWith(
        'admin:participating-nsos:8',
        expect.objectContaining({
          draftNsos: expect.arrayContaining([
            expect.objectContaining({
              name: 'New Winter Summer NSO',
              seasons: ['Summer', 'Winter'],
            }),
          ]),
        }),
        1,
      ),
    );
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    await waitFor(() =>
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument(),
    );
    fireEvent.click(screen.getByRole('button', { name: 'Save Changes' }));

    await waitFor(() =>
      expect(saveParticipatingNsos).toHaveBeenCalledWith(
        8,
        expect.objectContaining({
          newNsos: [
            {
              name: 'New Winter Summer NSO',
              sport: 'Combined Sport',
              seasons: ['Summer', 'Winter'],
            },
          ],
        }),
      ),
    );
    expect(saveNsoSeasonTags).not.toHaveBeenCalled();
  });

  it('discards a newly drafted NSO without creating anything', async () => {
    renderNsos();
    fireEvent.click(screen.getByRole('button', { name: 'Edit' }));
    fireEvent.click(screen.getByRole('button', { name: '+ Add NSO' }));
    fireEvent.click(screen.getByRole('button', { name: 'Create new NSO' }));
    fireEvent.change(screen.getByRole('textbox', { name: 'NSO name' }), {
      target: { value: 'Draft Canada' },
    });
    fireEvent.change(screen.getByRole('textbox', { name: 'Sport' }), {
      target: { value: 'Draft Sport' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Add to draft' }));
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    await waitFor(() =>
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument(),
    );
    fireEvent.click(screen.getByRole('button', { name: 'Discard Draft' }));
    await screen.findByRole('button', { name: 'Edit' });
    expect(screen.queryByText('Draft Canada')).not.toBeInTheDocument();
    expect(saveParticipatingNsos).not.toHaveBeenCalled();
  });

  it('shows a blocked removal discovered during save and keeps the remaining draft', async () => {
    vi.mocked(saveParticipatingNsos).mockResolvedValueOnce({
      ok: false,
      error: 'Planning data exists.',
      code: 'removal_blocked',
      blockedNsoId: '1',
      conflict: undefined,
    });
    renderNsos();
    fireEvent.click(screen.getByRole('button', { name: 'Edit' }));
    fireEvent.click(
      screen.getByRole('button', { name: 'Remove Alpine Canada' }),
    );
    await waitFor(() =>
      expect(screen.queryByText('Alpine Canada')).not.toBeInTheDocument(),
    );
    fireEvent.click(screen.getByRole('button', { name: '+ Add NSO' }));
    fireEvent.click(
      screen.getByRole('checkbox', {
        name: 'Select Curling Canada, Curling',
      }),
    );
    fireEvent.click(screen.getByRole('button', { name: 'Add 1 to draft' }));
    await waitFor(() =>
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument(),
    );
    fireEvent.click(screen.getByRole('button', { name: 'Save Changes' }));
    expect(
      await screen.findByRole('dialog', { name: 'Cannot Remove NSO' }),
    ).toHaveTextContent('Alpine Canada could not be removed from Test Games');
    fireEvent.click(screen.getByRole('button', { name: 'Close' }));
    await waitFor(() =>
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument(),
    );
    expect(screen.getByRole('button', { name: 'Save Changes' })).toBeEnabled();
    expect(screen.getByText('Alpine Canada')).toBeInTheDocument();
    expect(screen.getByText('Curling Canada')).toBeInTheDocument();
    await waitFor(() =>
      expect(saveDraftDocument).toHaveBeenLastCalledWith(
        'admin:participating-nsos:8',
        expect.objectContaining({
          draftNsos: expect.arrayContaining([
            expect.objectContaining({ id: '1' }),
            expect.objectContaining({ id: '3' }),
          ]),
        }),
        1,
      ),
    );
  });

  it('saves membership changes and refreshes persisted data', async () => {
    vi.mocked(saveParticipatingNsos).mockResolvedValueOnce({
      ok: true,
      nsos: [nsos[1], catalog[1]],
      catalog,
    });
    renderNsos();
    fireEvent.click(screen.getByRole('button', { name: 'Edit' }));
    fireEvent.click(
      screen.getByRole('button', { name: 'Remove Alpine Canada' }),
    );
    await waitFor(() =>
      expect(screen.queryByText('Alpine Canada')).not.toBeInTheDocument(),
    );
    fireEvent.click(screen.getByRole('button', { name: '+ Add NSO' }));
    fireEvent.click(
      screen.getByRole('checkbox', {
        name: 'Select Curling Canada, Curling',
      }),
    );
    fireEvent.click(screen.getByRole('button', { name: 'Add 1 to draft' }));
    await waitFor(() =>
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument(),
    );
    fireEvent.click(screen.getByRole('button', { name: 'Save Changes' }));
    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Edit' })).toBeInTheDocument(),
    );
    expect(deleteDraftDocument).toHaveBeenCalledWith(
      'admin:participating-nsos:8',
    );
    expect(screen.getByText('Curling Canada')).toBeInTheDocument();
    expect(saveParticipatingNsos).toHaveBeenCalledWith(8, {
      originalIds: ['1', '2'],
      existingIds: ['2', '3'],
      newNsos: [],
      statusChanges: [],
    });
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

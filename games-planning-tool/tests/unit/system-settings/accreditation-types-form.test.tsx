// @vitest-environment jsdom
// AI usage -> 100%
import '@testing-library/jest-dom/vitest';
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import AccreditationTypesForm from '@/features/system-settings/components/accreditation-types/AccreditationTypesForm';
import AddAccreditationTypeForm from '@/features/system-settings/components/accreditation-types/AddAccreditationTypesForm';
import { createAccreditationType } from '@/features/system-settings/actions/createAccreditationType';
import { saveAccreditationTypes } from '@/features/system-settings/actions/saveAccreditationTypes';

vi.mock('@/features/system-settings/actions/createAccreditationType', () => ({
  createAccreditationType: vi.fn(),
}));

vi.mock('@/features/system-settings/actions/saveAccreditationTypes', () => ({
  saveAccreditationTypes: vi.fn(),
}));

vi.mock('@/components/system-settings/SettingsSectionCard', () => ({
  default: function TestSectionCard({
    children,
    isDirty,
    isSaving,
    onSave,
    onCancel,
  }: {
    children: ReactNode;
    isDirty: boolean;
    isSaving: boolean;
    onSave: () => void;
    onCancel: () => void;
  }) {
    return (
      <section>
        {children}
        <button type="button" disabled={!isDirty || isSaving} onClick={onSave}>
          Save
        </button>
        <button
          type="button"
          disabled={!isDirty || isSaving}
          onClick={onCancel}
        >
          Cancel
        </button>
      </section>
    );
  },
}));

const createType = vi.mocked(createAccreditationType);
const saveTypes = vi.mocked(saveAccreditationTypes);

const initialTypes = [
  { id: 1, name: 'Athlete', isEnabled: true },
  { id: 2, name: 'Coach', isEnabled: false },
];

function renderForm(types = initialTypes) {
  render(<AccreditationTypesForm gameId={8} initialTypes={types} />);
}

function openAddForm() {
  fireEvent.click(screen.getByRole('button', { name: '+ Add type' }));
  return screen.getByRole('textbox', { name: 'Accreditation type name' });
}

function submitAddForm(name: string) {
  const input = openAddForm();
  fireEvent.change(input, { target: { value: name } });
  fireEvent.click(screen.getByRole('button', { name: /^Add type$/ }));
  return input;
}

beforeEach(() => {
  vi.resetAllMocks();
  saveTypes.mockResolvedValue({ ok: true });
});

afterEach(cleanup);

describe('AccreditationTypesForm', () => {
  it('ignores submitted forms with empty input or while busy', () => {
    const add = vi.fn();
    const { rerender } = render(
      <AddAccreditationTypeForm
        isBusy={false}
        isAdding={false}
        onAdd={add}
        onCancel={vi.fn()}
      />,
    );
    const form = screen.getByRole('textbox').closest('form')!;
    fireEvent.submit(form);
    fireEvent.change(screen.getByRole('textbox'), {
      target: { value: 'Medical' },
    });
    rerender(
      <AddAccreditationTypeForm
        isBusy
        isAdding
        onAdd={add}
        onCancel={vi.fn()}
      />,
    );
    fireEvent.submit(form);
    expect(add).not.toHaveBeenCalled();
  });

  it('renders the saved switch states and enabled count', () => {
    renderForm();

    expect(
      screen.getByRole('switch', { name: 'Athlete accreditation' }),
    ).toBeChecked();
    expect(
      screen.getByRole('switch', { name: 'Coach accreditation' }),
    ).not.toBeChecked();
    expect(screen.getByText('1 of 2 types enabled')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Save' })).toBeDisabled();
  });

  it('shows an empty state when no types have been created', () => {
    renderForm([]);

    expect(
      screen.getByText('No accreditation types have been created yet.'),
    ).toBeInTheDocument();
  });

  it('restores the saved switches when the Admin cancels', () => {
    renderForm();
    const coach = screen.getByRole('switch', { name: 'Coach accreditation' });

    fireEvent.click(coach);
    expect(coach).toBeChecked();
    expect(screen.getByText('2 of 2 types enabled')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));

    expect(coach).not.toBeChecked();
    expect(screen.getByRole('button', { name: 'Save' })).toBeDisabled();
    expect(saveTypes).not.toHaveBeenCalled();
  });

  it('saves the selected types for the current Game', async () => {
    renderForm();
    fireEvent.click(
      screen.getByRole('switch', { name: 'Coach accreditation' }),
    );

    const saveButton = screen.getByRole('button', { name: 'Save' });
    fireEvent.click(saveButton);

    expect(saveTypes).toHaveBeenCalledWith(8, [1, 2]);
    await waitFor(() => expect(saveButton).toBeDisabled());
  });

  it('shows a save error and lets the Admin retry', async () => {
    saveTypes.mockRejectedValueOnce(new Error('Database unavailable'));
    renderForm();
    const coach = screen.getByRole('switch', { name: 'Coach accreditation' });
    fireEvent.click(coach);

    const saveButton = screen.getByRole('button', { name: 'Save' });
    fireEvent.click(saveButton);

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Failed to save accreditation types',
    );
    expect(coach).toBeChecked();
    expect(saveButton).toBeEnabled();
  });

  it('keeps unsaved selection when the server rejects the save', async () => {
    saveTypes.mockResolvedValueOnce({
      ok: false,
      error: 'Game no longer exists.',
    });
    renderForm();
    const coach = screen.getByRole('switch', { name: 'Coach accreditation' });
    fireEvent.click(coach);
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Game no longer exists.',
    );
    expect(coach).toBeChecked();
    expect(screen.getByRole('button', { name: 'Save' })).toBeEnabled();
  });

  it('rejects a duplicate type locally without contacting the server', async () => {
    renderForm();
    submitAddForm('  aTHLETE  ');
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'This accreditation type already exists.',
    );
    expect(createType).not.toHaveBeenCalled();
  });

  it('keeps the input after an unexpected creation failure', async () => {
    createType.mockRejectedValueOnce(new Error('Database unavailable'));
    renderForm();
    const input = submitAddForm('Medical Staff');
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Failed to add accreditation type.',
    );
    expect(input).toHaveValue('Medical Staff');
  });

  it('disables Add type for a whitespace-only name', () => {
    renderForm();
    const input = openAddForm();

    fireEvent.change(input, { target: { value: '   ' } });

    expect(screen.getByRole('button', { name: /^Add type$/ })).toBeDisabled();
    fireEvent.submit(
      screen.getByRole<HTMLButtonElement>('button', { name: /^Add type$/ })
        .form!,
    );
    expect(createType).not.toHaveBeenCalled();
  });

  it('keeps the selection available for retry when the server refuses a save', async () => {
    saveTypes.mockResolvedValueOnce({
      ok: false,
      error: 'Selection could not be saved.',
    });
    renderForm();
    const coach = screen.getByRole('switch', { name: 'Coach accreditation' });
    const save = screen.getByRole('button', { name: 'Save' });
    fireEvent.click(coach);
    fireEvent.click(save);
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Selection could not be saved.',
    );
    expect(coach).toBeChecked();
    fireEvent.click(save);
    await waitFor(() =>
      expect(screen.queryByRole('alert')).not.toBeInTheDocument(),
    );
    expect(saveTypes).toHaveBeenCalledTimes(2);
    expect(saveTypes).toHaveBeenLastCalledWith(8, [1, 2]);
  });

  it('rejects a name that differs from an existing type only in case and whitespace', async () => {
    renderForm();
    submitAddForm('  cOaCh  ');
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'This accreditation type already exists.',
    );
    expect(createType).not.toHaveBeenCalled();
  });

  it('keeps the entered name available for retry when creation throws', async () => {
    createType.mockRejectedValueOnce(new Error('Connection lost'));
    renderForm();
    const input = submitAddForm('Interpreter');
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Failed to add accreditation type. Please try again.',
    );
    expect(input).toHaveValue('Interpreter');
    expect(screen.getByRole('button', { name: /^Add type$/ })).toBeEnabled();
  });

  it('passes the typed name to the server and keeps the new type after Cancel', async () => {
    createType.mockResolvedValueOnce({
      ok: true,
      type: { id: 3, name: 'Performance Analyst', isEnabled: true },
    });

    renderForm();
    const coach = screen.getByRole('switch', { name: 'Coach accreditation' });
    fireEvent.click(coach);
    submitAddForm('  Performance Analyst  ');

    expect(createType).toHaveBeenCalledWith(8, 'Performance Analyst');

    const analyst = await screen.findByRole('switch', {
      name: 'Performance Analyst accreditation',
    });
    expect(analyst).toBeChecked();
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));

    expect(coach).not.toBeChecked();
    expect(analyst).toBeChecked();
  });

  it('shows the server’s duplicate message and keeps the name in the input', async () => {
    createType.mockResolvedValueOnce({
      ok: false,
      error: 'This accreditation type already exists.',
    });

    renderForm();
    const input = submitAddForm('Medical Staff');

    expect(createType).toHaveBeenCalledWith(8, 'Medical Staff');
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'This accreditation type already exists.',
    );
    expect(input).toHaveValue('Medical Staff');
    expect(screen.getAllByRole('switch')).toHaveLength(2);
  });
});

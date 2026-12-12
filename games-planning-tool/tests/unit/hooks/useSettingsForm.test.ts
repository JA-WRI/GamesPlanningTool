// 50% or more AI generated code
import { act, renderHook } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { useSettingsForm } from '@/hooks/useSettingsForm';

type Values = { title: string };
type Result = { ok: true; values: Values } | { ok: false; error: string };

function setup() {
  const persist = vi.fn<(values: Values) => Promise<Result>>();
  const { result } = renderHook(() =>
    useSettingsForm({
      initialValues: { title: 'Saved' },
      validate: ({ title }) =>
        title.trim()
          ? { ok: true }
          : { ok: false, errors: { title: 'Enter a title.' } },
      persist,
      successMessage: 'Saved.',
      failureMessage: 'Try again.',
    }),
  );
  const change = (title: string) =>
    act(() => result.current.change('title', title));
  const save = () => act(() => result.current.save());
  const cancel = () => act(() => result.current.cancel());
  return { result, persist, change, save, cancel };
}

it('tracks changes and cancels back to the saved values', async () => {
  const { result, persist, change, save, cancel } = setup();
  expect(result.current.isDirty).toBe(false);
  await save();
  expect(persist).not.toHaveBeenCalled();

  change('Edit');
  expect(result.current.isDirty).toBe(true);
  cancel();
  expect(result.current.values.title).toBe('Saved');
  expect(result.current.isDirty).toBe(false);
});

it('shows validation errors and blocks saving invalid changes', async () => {
  const { result, persist, change, save, cancel } = setup();
  change('');
  expect(result.current.errors).toEqual({ title: 'Enter a title.' });
  await save();
  expect(persist).not.toHaveBeenCalled();
  cancel();
  expect(result.current.errors).toEqual({});
});

it('uses the persisted values as the new baseline after saving', async () => {
  const { result, persist, change, save, cancel } = setup();
  persist.mockResolvedValue({ ok: true, values: { title: 'Updated' } });
  change('  Updated  ');
  await save();
  expect(persist).toHaveBeenCalledExactlyOnceWith({ title: '  Updated  ' });
  expect(result.current.isDirty).toBe(false);
  expect(result.current.message).toEqual({
    severity: 'success',
    text: 'Saved.',
  });

  change('Another edit');
  cancel();
  expect(result.current.values.title).toBe('Updated');
  expect(result.current.message).toBeUndefined();
});

it('keeps edits after a rejected save result and permits a retry', async () => {
  const { result, persist, change, save } = setup();
  persist
    .mockResolvedValueOnce({ ok: false, error: 'Update failed.' })
    .mockResolvedValueOnce({ ok: true, values: { title: 'Edit' } });
  change('Edit');
  await save();
  expect(result.current.values.title).toBe('Edit');
  expect(result.current.isDirty).toBe(true);
  expect(result.current.isSaving).toBe(false);
  expect(result.current.message).toEqual({
    severity: 'error',
    text: 'Update failed.',
  });

  await save();
  expect(result.current.isDirty).toBe(false);
});

it('uses the fallback message for an unexpected error', async () => {
  const { result, persist, change, save } = setup();
  const log = vi.spyOn(console, 'error').mockImplementation(() => {});
  try {
    persist.mockRejectedValue(new Error('Offline'));
    change('Edit');
    await save();
    expect(result.current.message).toEqual({
      severity: 'error',
      text: 'Try again.',
    });
    expect(result.current.isDirty).toBe(true);
    expect(result.current.isSaving).toBe(false);
  } finally {
    log.mockRestore();
  }
});

it('prevents duplicate submissions while the first save is pending', async () => {
  const { result, persist, change } = setup();
  const pending = Promise.withResolvers<Result>();
  persist.mockReturnValue(pending.promise);
  change('Edit');

  let saving!: Promise<void>;
  act(() => {
    saving = result.current.save();
    void result.current.save();
  });

  expect(result.current.isSaving).toBe(true);
  expect(persist).toHaveBeenCalledTimes(1);
  await act(async () => {
    pending.resolve({ ok: true, values: { title: 'Edit' } });
    await saving;
  });
  expect(result.current.isSaving).toBe(false);
});

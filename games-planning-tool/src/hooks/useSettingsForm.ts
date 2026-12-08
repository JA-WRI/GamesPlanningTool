// 50% or more AI generated code
'use client';

import { useRef, useState } from 'react';

type FieldErrors<T> = Partial<Record<keyof T, string>>;
type Message = { severity: 'error' | 'success'; text: string };

type FormOptions<T> = {
  initialValues: T;
  validate: (values: T) => { ok: true } | { ok: false; errors: FieldErrors<T> };
  persist: (
    values: T,
  ) => Promise<{ ok: true; values: T } | { ok: false; error: string }>;
  successMessage: string;
  failureMessage: string;
};

export function useSettingsForm<T extends Record<string, unknown>>({
  initialValues,
  validate,
  persist,
  successMessage,
  failureMessage,
}: FormOptions<T>) {
  const [saved, setSaved] = useState(initialValues);
  const [values, setValues] = useState(initialValues);
  const [isSaving, setIsSaving] = useState(false);
  const [message, setMessage] = useState<Message>();
  const submitting = useRef(false);
  const isDirty = !sameFields(saved, values);
  const validation = validate(values);
  const errors: FieldErrors<T> =
    isDirty && !validation.ok ? validation.errors : {};

  function change<K extends keyof T>(name: K, value: T[K]) {
    if (submitting.current) return;
    setValues((current) => ({ ...current, [name]: value }));
    setMessage(undefined);
  }

  function cancel() {
    setValues(saved);
    setMessage(undefined);
  }

  async function save() {
    if (!isDirty || !validation.ok || submitting.current) return;
    submitting.current = true;
    setIsSaving(true);
    setMessage(undefined);
    await submit(values, {
      persist,
      successMessage,
      failureMessage,
      onSaved: (next) => {
        setSaved(next);
        setValues(next);
      },
      setMessage,
    }).finally(() => {
      submitting.current = false;
      setIsSaving(false);
    });
  }

  return { values, errors, message, isDirty, isSaving, change, cancel, save };
}

function sameFields<T extends Record<string, unknown>>(saved: T, values: T) {
  return Object.keys(saved).every((key) => Object.is(saved[key], values[key]));
}

type Submission<T> = Pick<
  FormOptions<T>,
  'persist' | 'successMessage' | 'failureMessage'
> & {
  onSaved: (values: T) => void;
  setMessage: (message: Message) => void;
};

async function submit<T>(values: T, options: Submission<T>) {
  try {
    const result = await options.persist(values);
    if (result.ok) {
      options.onSaved(result.values);
      options.setMessage({ severity: 'success', text: options.successMessage });
    } else {
      options.setMessage({ severity: 'error', text: result.error });
    }
  } catch (error) {
    console.error(options.failureMessage, error);
    options.setMessage({ severity: 'error', text: options.failureMessage });
  }
}

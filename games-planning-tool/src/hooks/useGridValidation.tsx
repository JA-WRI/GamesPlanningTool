// AI Contribution: Below 50% AI-Generated
'use client';

import { useEffect } from 'react';
import { ColumnDefinition } from '@/components/commons/Grid';

function validateTextOnly(
  col: ColumnDefinition<Record<string, unknown>>,
  val: unknown,
): string | null {
  if (val === '' || val === null || val === undefined) {
    return col.required ? 'This field is required' : null;
  }

  if (col.textOnly) {
    const stringVal = String(val).trim();
    const hasLetter = /\p{L}/u.test(stringVal);
    const validCharacters = /^[\p{L}\p{M}][\p{L}\p{M} .,'’\-]*$/u.test(
      stringVal,
    );
    if (typeof val === 'number' || !hasLetter || !validCharacters) {
      return 'Enter a valid name using letters only';
    }
  }

  return null;
}

function validateNumber<T extends Record<string, unknown>>(
  col: ColumnDefinition<T>,
  stringVal: string,
): string | null {
  if (col.type !== 'number') return null;

  const num = Number(stringVal);
  if (Number.isNaN(num)) {
    const allowedStr = col.allowedTextValues
      ? ` or ${col.allowedTextValues.join(', ')}`
      : '';
    return `Must be a number${allowedStr}`;
  }
  if (col.min !== undefined && num < col.min)
    return `Must be at least ${col.min}`;
  if (col.max !== undefined && num > col.max)
    return `Must be at most ${col.max}`;
  return null;
}

function validateCell<T extends Record<string, unknown>>(
  col: ColumnDefinition<T>,
  val: unknown,
): string | null {
  const textError = validateTextOnly(
    col as ColumnDefinition<Record<string, unknown>>,
    val,
  );
  if (textError) return textError;
  if (val === '' || val === null || val === undefined) return null;
  if (col.digitsOnly && !/^[0-9]+$/.test(String(val))) return 'Use digits only';

  const stringVal = String(val).trim();

  if (
    col.allowedTextValues?.some(
      (allowed) => allowed.toUpperCase() === stringVal.toUpperCase(),
    )
  ) {
    return null;
  }

  return validateNumber(col, stringVal);
}

export function useGridValidation<T extends Record<string, unknown>>(
  rows: T[],
  columns: ColumnDefinition<T>[],
  onValidationChange?: (hasError: boolean) => void,
) {
  const getCellError = (
    col: ColumnDefinition<T>,
    val: unknown,
  ): string | null => {
    return validateCell(col, val);
  };

  const hasErrors = rows.some((row) =>
    columns.some((col) => getCellError(col, row[col.field]) !== null),
  );

  useEffect(() => {
    if (onValidationChange) {
      onValidationChange(hasErrors);
    }
  }, [hasErrors, onValidationChange]);

  return {
    getCellError,
    hasErrors,
  };
}

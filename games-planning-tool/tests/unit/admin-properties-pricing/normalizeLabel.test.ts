//50% or more AI generated
import { describe, expect, it } from 'vitest';
import { normalizeLabel } from '@/features/admin-properties-pricing/lib/normalizeLabel';

describe('normalizeLabel', () => {
  it.each([
    ['quintuple', 'Quintuple'],
    ['  QUINTUPLE ', 'Quintuple'],
    ['single   plus', 'Single plus'],
    ['', ''],
    ['   ', ''],
  ])('%j becomes %j', (input, expected) => {
    expect(normalizeLabel(input)).toBe(expected);
  });

  it('handles null, undefined and numbers', () => {
    expect(normalizeLabel(null)).toBe('');
    expect(normalizeLabel(undefined)).toBe('');
    expect(normalizeLabel(5)).toBe('5');
  });
});

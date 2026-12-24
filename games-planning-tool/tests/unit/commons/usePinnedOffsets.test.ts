// AI contribution: 50% or more AI-generated.
import { describe, expect, it } from 'vitest';
import { computePinnedOffsets } from '@/components/commons/usePinnedOffsets';

const COLUMNS = [
  { field: 'firstName', width: 120 },
  { field: 'lastName' },
  { field: 'gender' },
  { field: 'clothing', width: '90px' },
];

describe('computePinnedOffsets', () => {
  it('offsets each pinned column by the widths of the pinned columns before it', () => {
    expect(computePinnedOffsets(COLUMNS, ['firstName', 'clothing'])).toEqual({
      firstName: 0,
      clothing: 120,
    });
  });

  it('leaves gaps for unpinned columns', () => {
    expect(
      computePinnedOffsets(COLUMNS, ['firstName', 'lastName', 'clothing']),
    ).toEqual({ firstName: 0, lastName: 120, clothing: 120 });
  });

  it('uses measured widths over the column widths', () => {
    expect(
      computePinnedOffsets(COLUMNS, ['firstName', 'clothing'], {
        firstName: 150,
      }),
    ).toEqual({ firstName: 0, clothing: 150 });
  });

  it('returns no offsets when nothing is pinned', () => {
    expect(computePinnedOffsets(COLUMNS, [])).toEqual({});
  });
});

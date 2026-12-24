// AI contribution: 50% or more AI-generated.
import { describe, expect, it } from 'vitest';
import {
  STATUSES,
  STATUS_LABELS,
  dayLabel,
  durationLabel,
  rangeDays,
  shiftIsoDays,
  typeStyles,
  mergePeriods,
  periodSpan,
  statusStyle,
  timelineRange,
  type TimelineType,
  type TimelinePeriod,
} from '@/features/accreditation/lib/timelineLogic';

const TYPES: TimelineType[] = [
  { id: 1, name: 'Ao' },
  { id: 2, name: 'Aa' },
];

const GAMES = { start: '2028-07-14', end: '2028-07-30' };

describe('rangeDays', () => {
  it('counts both ends of the range', () => {
    expect(rangeDays(GAMES.start, GAMES.end)).toHaveLength(17);
    expect(rangeDays('2028-07-14', '2028-07-14')).toEqual(['2028-07-14']);
  });

  it('crosses a month boundary', () => {
    expect(rangeDays('2028-01-30', '2028-02-02')).toEqual([
      '2028-01-30',
      '2028-01-31',
      '2028-02-01',
      '2028-02-02',
    ]);
  });

  it('returns nothing when the range is backwards', () => {
    expect(rangeDays('2028-07-30', '2028-07-14')).toEqual([]);
  });
});

describe('dayLabel', () => {
  it('writes the day and the month', () => {
    expect(dayLabel('2028-01-30')).toBe('30-Jan');
    expect(dayLabel('2028-12-01')).toBe('1-Dec');
  });
});

describe('shiftIsoDays', () => {
  it('moves across month boundaries in both directions', () => {
    expect(shiftIsoDays('2028-07-29', 3)).toBe('2028-08-01');
    expect(shiftIsoDays('2028-08-01', -3)).toBe('2028-07-29');
  });
});

describe('mergePeriods', () => {
  const period = (
    id: string,
    startDate: string,
    endDate: string,
    propertyId = 'hotel-a',
    status: TimelinePeriod['status'] = 'CONFIRMED',
    accreditationTypeId = 1,
  ): TimelinePeriod => ({
    id,
    gameMemberId: 'member-1',
    propertyId,
    accreditationTypeId,
    startDate,
    endDate,
    status,
  });

  it('joins back-to-back periods of the same hotel and status', () => {
    const [bar] = mergePeriods([
      period('a', '2028-07-14', '2028-07-16'),
      period('b', '2028-07-17', '2028-07-20'),
    ]);

    expect(bar).toEqual({
      period: period('a', '2028-07-14', '2028-07-16'),
      startDate: '2028-07-14',
      endDate: '2028-07-20',
    });
  });

  it('joins three in a row into one bar, still editing the first period', () => {
    const bars = mergePeriods([
      period('a', '2028-07-14', '2028-07-15'),
      period('b', '2028-07-16', '2028-07-17'),
      period('c', '2028-07-18', '2028-07-20'),
    ]);

    expect(bars).toHaveLength(1);
    expect(bars[0].period.id).toBe('a');
    expect(bars[0].endDate).toBe('2028-07-20');
  });

  it('leaves a gap apart', () => {
    expect(
      mergePeriods([
        period('a', '2028-07-14', '2028-07-16'),
        period('b', '2028-07-18', '2028-07-20'),
      ]),
    ).toHaveLength(2);
  });

  it('leaves a hotel change apart', () => {
    expect(
      mergePeriods([
        period('a', '2028-07-14', '2028-07-16'),
        period('b', '2028-07-17', '2028-07-20', 'hotel-b'),
      ]),
    ).toHaveLength(2);
  });

  it('leaves a status change apart', () => {
    expect(
      mergePeriods([
        period('a', '2028-07-14', '2028-07-16'),
        period('b', '2028-07-17', '2028-07-20', 'hotel-a', 'TENTATIVE'),
      ]),
    ).toHaveLength(2);
  });

  it('leaves an accreditation type change apart', () => {
    expect(
      mergePeriods([
        period('a', '2028-07-14', '2028-07-16'),
        period('b', '2028-07-17', '2028-07-20', 'hotel-a', 'CONFIRMED', 2),
      ]),
    ).toHaveLength(2);
  });
});

describe('timelineRange', () => {
  it('keeps the Games days when every period is inside', () => {
    expect(
      timelineRange(GAMES.start, GAMES.end, [
        { startDate: '2028-07-16', endDate: '2028-07-20' },
      ]),
    ).toEqual(GAMES);
  });

  it('grows to show a period outside the Games days', () => {
    expect(
      timelineRange(GAMES.start, GAMES.end, [
        { startDate: '2028-07-10', endDate: '2028-08-02' },
      ]),
    ).toEqual({ start: '2028-07-10', end: '2028-08-02' });
  });

  it('grows to show periods far outside the Games days', () => {
    expect(
      timelineRange(GAMES.start, GAMES.end, [
        { startDate: '2028-06-01', endDate: '2028-09-01' },
      ]),
    ).toEqual({ start: '2028-06-01', end: '2028-09-01' });
  });
});

describe('durationLabel', () => {
  it('names both days and counts them inclusively', () => {
    expect(durationLabel('2028-02-25', '2028-02-28')).toBe(
      '25 Feb to 28 Feb · 4 days',
    );
    expect(durationLabel('2028-02-25', '2028-02-25')).toBe(
      '25 Feb to 25 Feb · 1 day',
    );
    expect(durationLabel('2028-01-30', '2028-02-02')).toBe(
      '30 Jan to 2 Feb · 4 days',
    );
  });
});

describe('periodSpan', () => {
  it('keeps the end day inside the bar', () => {
    expect(
      periodSpan(
        { startDate: '2028-07-16', endDate: '2028-07-22' },
        GAMES.start,
        GAMES.end,
      ),
    ).toEqual({ left: 2, width: 7 });
  });

  it('gives a single day one column', () => {
    expect(
      periodSpan(
        { startDate: '2028-07-20', endDate: '2028-07-20' },
        GAMES.start,
        GAMES.end,
      ),
    ).toEqual({ left: 6, width: 1 });
  });

  it('works across a month boundary', () => {
    expect(
      periodSpan(
        { startDate: '2028-01-30', endDate: '2028-02-02' },
        '2028-01-28',
        '2028-02-05',
      ),
    ).toEqual({ left: 2, width: 4 });
  });

  it('clamps a period that runs past either end of the range', () => {
    expect(
      periodSpan(
        { startDate: '2028-07-01', endDate: '2028-07-16' },
        GAMES.start,
        GAMES.end,
      ),
    ).toEqual({ left: 0, width: 3 });
    expect(
      periodSpan(
        { startDate: '2028-07-28', endDate: '2028-08-10' },
        GAMES.start,
        GAMES.end,
      ),
    ).toEqual({ left: 14, width: 3 });
  });

  it('drops a period that is entirely outside the range', () => {
    expect(
      periodSpan(
        { startDate: '2028-06-01', endDate: '2028-06-30' },
        GAMES.start,
        GAMES.end,
      ),
    ).toBeNull();
  });

  it('puts back-to-back periods side by side without overlapping', () => {
    const first = periodSpan(
      { startDate: '2028-07-14', endDate: '2028-07-20' },
      GAMES.start,
      GAMES.end,
    );
    const second = periodSpan(
      { startDate: '2028-07-21', endDate: '2028-07-30' },
      GAMES.start,
      GAMES.end,
    );

    expect(first).toEqual({ left: 0, width: 7 });
    expect(second).toEqual({ left: 7, width: 10 });
    expect(first!.left + first!.width).toBe(second!.left);
  });
});

describe('typeStyles', () => {
  it('keeps the same colour for a type and gives each type its own', () => {
    const styles = typeStyles(TYPES);

    expect(styles[1]).toEqual({ name: TYPES[0].name, color: '#8a181a' });
    expect(styles[2]).toEqual({ name: TYPES[1].name, color: '#238db2' });
    expect(typeStyles(TYPES)).toEqual(styles);
  });

  it('gives a ninth type a colour of its own', () => {
    const types = Array.from({ length: 9 }, (_, index) => ({
      id: index + 1,
      name: `Type ${index}`,
    }));
    const colors = Object.values(typeStyles(types)).map((style) => style.color);

    expect(new Set(colors).size).toBe(9);
  });
});

describe('statusStyle', () => {
  it('fills a confirmed bar with the type colour', () => {
    expect(statusStyle('CONFIRMED', '#8a181a')).toEqual({
      backgroundColor: '#8a181a',
      borderStyle: 'solid',
      borderColor: '#8a181a',
      color: '#ffffff',
    });
  });

  it('outlines a tentative bar instead of filling it', () => {
    expect(statusStyle('TENTATIVE', '#8a181a')).toEqual({
      backgroundColor: '#ffffff',
      borderStyle: 'dotted',
      borderColor: '#8a181a',
      color: '#2b2428',
    });
  });

  it('hatches a deviation bar', () => {
    const style = statusStyle('DEVIATION', '#8a181a');
    expect(style.backgroundImage).toContain('repeating-linear-gradient');
    expect(style.borderStyle).toBe('solid');
  });

  it('has a label for every status', () => {
    expect(STATUSES).toHaveLength(3);
    expect(Object.keys(STATUS_LABELS).sort()).toEqual([...STATUSES].sort());
  });
});

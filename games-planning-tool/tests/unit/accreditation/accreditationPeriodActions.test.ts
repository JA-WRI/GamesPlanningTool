// @vitest-environment node
// AI contribution: 50% or more AI-generated
import { describe, it, expect, vi, beforeEach } from 'vitest';

// fake prisma and login check, the tests never touch a real database
const { prismaMock, canEditNso } = vi.hoisted(() => {
  const prismaMock = {
    gameNso: { count: vi.fn() },
    gameMember: { findFirst: vi.fn() },
    gameProperty: { findUnique: vi.fn() },
    gameAccreditationType: { findUnique: vi.fn() },
    game: { findUnique: vi.fn() },
    accreditationPeriod: {
      findMany: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      count: vi.fn(),
      deleteMany: vi.fn(),
    },
    $transaction: vi.fn(),
  };
  return { prismaMock, canEditNso: vi.fn() };
});
vi.mock('@/lib/prisma', () => ({ prisma: prismaMock }));
vi.mock('@/server/auth/permissions', () => ({ canEditNso }));

import {
  createAccreditationPeriod,
  deleteAccreditationPeriod,
  updateAccreditationPeriod,
} from '@/features/accreditation/actions/accreditationPeriodActions';

const GAME_ID = '1';
const NSO_ID = 'b9f0193f-2e62-4141-bffb-ffa3c7f9e9d7';
const MEMBER_ID = '3f2b8c1e-5d4a-4e6f-9a7b-1c2d3e4f5a6b';
const HOTEL_ID = '7c9e6679-7425-40de-944b-e07fc1f90ae7';
// the id of the hotel linked to the game, what the period stores
const GAME_HOTEL_ID = 'a1b2c3d4-1111-4222-8333-444455556666';
const PERIOD_ID = '16fd2706-8baf-433b-82eb-8c7fada847da';
const EARLIER_ID = '2a9f6f56-6c1a-4a7f-9f3d-4f2b1c0d9e8a';
const TYPE_ID = 3;
const day = (value: string) => new Date(`${value}T00:00:00Z`);

const INPUT = {
  gameMemberId: MEMBER_ID,
  propertyId: HOTEL_ID,
  accreditationTypeId: 3,
  startDate: '2028-07-21',
  endDate: '2028-07-30',
  status: 'CONFIRMED',
};
const SCOPE = { gameMember: { gameId: 1, member: { nsoId: NSO_ID } } };

beforeEach(() => {
  vi.resetAllMocks();
  // the transaction just runs the callback with the fake prisma
  prismaMock.$transaction.mockImplementation((save) => save(prismaMock));
  canEditNso.mockResolvedValue(true);
  prismaMock.gameNso.count.mockResolvedValue(1);
  // by default: the person and hotel are fine, the Games are 14 to 30 July
  prismaMock.gameMember.findFirst.mockResolvedValue({
    gameArrival: null,
    gameDeparture: null,
  });
  prismaMock.gameProperty.findUnique.mockResolvedValue({ id: GAME_HOTEL_ID });
  prismaMock.gameAccreditationType.findUnique.mockResolvedValue({
    accreditationTypeId: TYPE_ID,
  });
  prismaMock.game.findUnique.mockResolvedValue({
    startDate: day('2028-07-14'),
    endDate: day('2028-07-30'),
  });
  prismaMock.accreditationPeriod.findMany.mockResolvedValue([]);
});

describe('createAccreditationPeriod', () => {
  it('rejects the save if the Game disappears during validation', async () => {
    prismaMock.game.findUnique.mockResolvedValueOnce(null);
    expect(await createAccreditationPeriod(GAME_ID, NSO_ID, INPUT)).toEqual({
      ok: false,
      error: 'Some details are missing or invalid.',
    });
    expect(prismaMock.accreditationPeriod.create).not.toHaveBeenCalled();
  });

  it('handles a non-Error database rejection without leaking details', async () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});
    prismaMock.$transaction.mockRejectedValueOnce('unexpected failure');
    expect(await createAccreditationPeriod(GAME_ID, NSO_ID, INPUT)).toEqual({
      ok: false,
      error: 'The period could not be saved. Please try again.',
    });
    expect(log).toHaveBeenCalledWith(expect.any(String), 'unknown error');
    log.mockRestore();
  });

  it('saves a valid period', async () => {
    expect(await createAccreditationPeriod(GAME_ID, NSO_ID, INPUT)).toEqual({
      ok: true,
    });
    expect(prismaMock.accreditationPeriod.create).toHaveBeenCalledWith({
      data: {
        gameMemberId: MEMBER_ID,
        gamePropertyId: GAME_HOTEL_ID,
        accreditationTypeId: TYPE_ID,
        startDate: day('2028-07-21'),
        endDate: day('2028-07-30'),
        status: 'CONFIRMED',
      },
    });
    // checks and save run together so two saves can't overlap
    expect(prismaMock.$transaction).toHaveBeenCalledWith(expect.any(Function), {
      isolationLevel: 'Serializable',
    });
  });

  it('refuses fake url ids without asking the database', async () => {
    const result = await createAccreditationPeriod('game_id_1', 'nso_1', INPUT);
    expect(result).toEqual({
      ok: false,
      error: 'Some details are missing or invalid.',
    });
    expect(prismaMock.$transaction).not.toHaveBeenCalled();
  });

  it('refuses a user who cannot edit this NSO', async () => {
    canEditNso.mockResolvedValue(false);
    expect(await createAccreditationPeriod(GAME_ID, NSO_ID, INPUT)).toEqual({
      ok: false,
      error: 'You are not allowed to change this NSO.',
    });
    expect(prismaMock.accreditationPeriod.create).not.toHaveBeenCalled();
  });

  it('refuses an archived Game or an inactive NSO', async () => {
    prismaMock.gameNso.count.mockResolvedValue(0);
    expect(await createAccreditationPeriod(GAME_ID, NSO_ID, INPUT)).toEqual({
      ok: false,
      error: 'This Game or NSO is no longer active.',
    });
    expect(prismaMock.gameNso.count).toHaveBeenCalledWith({
      where: {
        gameId: 1,
        nsoId: NSO_ID,
        game: { isActive: true },
        nso: { isActive: true },
      },
    });
    expect(prismaMock.$transaction).not.toHaveBeenCalled();
  });

  it('refuses missing or invalid details', async () => {
    const result = await createAccreditationPeriod(GAME_ID, NSO_ID, {
      ...INPUT,
      startDate: 'soon',
    });
    expect(result).toEqual({
      ok: false,
      error: 'Some details are missing or invalid.',
    });
  });

  it('refuses a person from another NSO or game', async () => {
    prismaMock.gameMember.findFirst.mockResolvedValue(null);
    expect(await createAccreditationPeriod(GAME_ID, NSO_ID, INPUT)).toEqual({
      ok: false,
      error: 'This person is not part of this NSO for this Game.',
    });
    expect(prismaMock.gameMember.findFirst).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: MEMBER_ID, gameId: 1, member: { nsoId: NSO_ID } },
      }),
    );
    expect(prismaMock.accreditationPeriod.create).not.toHaveBeenCalled();
  });

  it('refuses a hotel not linked to the game', async () => {
    prismaMock.gameProperty.findUnique.mockResolvedValue(null);
    expect(await createAccreditationPeriod(GAME_ID, NSO_ID, INPUT)).toEqual({
      ok: false,
      error: 'This hotel is not linked to this Game.',
    });
  });

  it('refuses an accreditation type not enabled for the game', async () => {
    prismaMock.gameAccreditationType.findUnique.mockResolvedValue(null);
    expect(await createAccreditationPeriod(GAME_ID, NSO_ID, INPUT)).toEqual({
      ok: false,
      error: 'This accreditation type is not available for this Game.',
    });
    expect(prismaMock.gameAccreditationType.findUnique).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          gameId_accreditationTypeId: {
            gameId: 1,
            accreditationTypeId: TYPE_ID,
          },
        },
      }),
    );
    expect(prismaMock.accreditationPeriod.create).not.toHaveBeenCalled();
  });

  it('refuses an end date before the start date', async () => {
    const result = await createAccreditationPeriod(GAME_ID, NSO_ID, {
      ...INPUT,
      startDate: '2028-07-25',
      endDate: '2028-07-20',
    });
    expect(result).toEqual({
      ok: false,
      error: 'The end date must be on or after the start date.',
    });
  });

  it('refuses dates more than 30 days outside the Games', async () => {
    const result = await createAccreditationPeriod(GAME_ID, NSO_ID, {
      ...INPUT,
      endDate: '2028-08-30',
    });
    expect(result).toEqual({
      ok: false,
      error: 'The dates must be between 2028-06-14 and 2028-08-29.',
    });
  });

  it('allows 30 days either side of the Games days', async () => {
    const result = await createAccreditationPeriod(GAME_ID, NSO_ID, {
      ...INPUT,
      startDate: '2028-06-14',
      endDate: '2028-08-29',
    });
    expect(result).toEqual({ ok: true });
  });

  it('refuses a period when the Games dates are not set yet', async () => {
    prismaMock.game.findUnique.mockResolvedValue({
      startDate: null,
      endDate: null,
    });
    expect(await createAccreditationPeriod(GAME_ID, NSO_ID, INPUT)).toEqual({
      ok: false,
      error: 'The Game dates are not set yet.',
    });
    expect(prismaMock.accreditationPeriod.create).not.toHaveBeenCalled();
  });

  it('rejects the save if the Game is missing inside the transaction', async () => {
    prismaMock.game.findUnique.mockResolvedValue(null);
    expect(await createAccreditationPeriod(GAME_ID, NSO_ID, INPUT)).toEqual({
      ok: false,
      error: 'Some details are missing or invalid.',
    });
    expect(prismaMock.accreditationPeriod.create).not.toHaveBeenCalled();
  });

  it("allows the person's arrival and departure days", async () => {
    prismaMock.gameMember.findFirst.mockResolvedValue({
      gameArrival: day('2028-07-01'),
      gameDeparture: day('2028-08-10'),
    });
    const result = await createAccreditationPeriod(GAME_ID, NSO_ID, {
      ...INPUT,
      startDate: '2028-07-01',
      endDate: '2028-08-10',
    });
    expect(result).toEqual({ ok: true });
  });

  it("refuses dates outside the person's arrival and departure", async () => {
    prismaMock.gameMember.findFirst.mockResolvedValue({
      gameArrival: day('2028-07-01'),
      gameDeparture: day('2028-08-10'),
    });
    const result = await createAccreditationPeriod(GAME_ID, NSO_ID, {
      ...INPUT,
      startDate: '2028-06-30',
      endDate: '2028-08-10',
    });
    expect(result).toEqual({
      ok: false,
      error: 'The dates must be between 2028-07-01 and 2028-08-10.',
    });
  });

  it('explains when arrival and departure dates are in the wrong order', async () => {
    prismaMock.gameMember.findFirst.mockResolvedValue({
      gameArrival: day('2028-07-25'),
      gameDeparture: day('2028-07-15'),
    });
    expect(await createAccreditationPeriod(GAME_ID, NSO_ID, INPUT)).toEqual({
      ok: false,
      error:
        "This person's arrival date must be on or before their departure date.",
    });
  });

  it('uses the 30-day fallback for a missing travel date', async () => {
    prismaMock.gameMember.findFirst.mockResolvedValue({
      gameArrival: day('2028-07-01'),
      gameDeparture: null,
    });
    const result = await createAccreditationPeriod(GAME_ID, NSO_ID, {
      ...INPUT,
      startDate: '2028-07-01',
      endDate: '2028-08-29',
    });
    expect(result).toEqual({ ok: true });
  });

  it('refuses a period that overlaps another one of the same person', async () => {
    prismaMock.accreditationPeriod.findMany.mockResolvedValue([
      { startDate: day('2028-07-14'), endDate: day('2028-07-21') },
    ]);
    expect(await createAccreditationPeriod(GAME_ID, NSO_ID, INPUT)).toEqual({
      ok: false,
      error: 'This period overlaps another period for the same person.',
    });
    expect(prismaMock.accreditationPeriod.create).not.toHaveBeenCalled();
  });

  it('allows a period right after another one, like a hotel change', async () => {
    prismaMock.accreditationPeriod.findMany.mockResolvedValue([
      { startDate: day('2028-07-14'), endDate: day('2028-07-20') },
    ]);
    expect(await createAccreditationPeriod(GAME_ID, NSO_ID, INPUT)).toEqual({
      ok: true,
    });
  });

  it('merges a contiguous identical period into the existing one', async () => {
    const earlier = {
      id: EARLIER_ID,
      gamePropertyId: GAME_HOTEL_ID,
      accreditationTypeId: TYPE_ID,
      status: 'CONFIRMED',
      startDate: day('2028-07-14'),
      endDate: day('2028-07-20'),
    };
    const created = {
      ...earlier,
      id: PERIOD_ID,
      startDate: day('2028-07-21'),
      endDate: day('2028-07-30'),
    };
    prismaMock.accreditationPeriod.findMany
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([earlier, created]);
    expect(await createAccreditationPeriod(GAME_ID, NSO_ID, INPUT)).toEqual({
      ok: true,
    });
    expect(prismaMock.accreditationPeriod.update).toHaveBeenCalledWith({
      where: { id: EARLIER_ID },
      data: { endDate: day('2028-07-30') },
    });
    expect(prismaMock.accreditationPeriod.deleteMany).toHaveBeenCalledWith({
      where: { id: { in: [PERIOD_ID] } },
    });
  });

  it('merges a chain of contiguous identical periods', async () => {
    const first = {
      id: EARLIER_ID,
      gamePropertyId: GAME_HOTEL_ID,
      accreditationTypeId: TYPE_ID,
      status: 'CONFIRMED',
      startDate: day('2028-07-14'),
      endDate: day('2028-07-16'),
    };
    const second = {
      ...first,
      id: '8b1f7b0e-30c4-4c2d-9b4e-1a2b3c4d5e6f',
      startDate: day('2028-07-17'),
      endDate: day('2028-07-20'),
    };
    const created = {
      ...first,
      id: PERIOD_ID,
      startDate: day('2028-07-21'),
      endDate: day('2028-07-30'),
    };
    prismaMock.accreditationPeriod.findMany
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([first, second, created]);
    expect(await createAccreditationPeriod(GAME_ID, NSO_ID, INPUT)).toEqual({
      ok: true,
    });
    expect(prismaMock.accreditationPeriod.update).toHaveBeenCalledWith({
      where: { id: EARLIER_ID },
      data: { endDate: day('2028-07-30') },
    });
    expect(prismaMock.accreditationPeriod.deleteMany).toHaveBeenCalledWith({
      where: { id: { in: [second.id, PERIOD_ID] } },
    });
  });

  it('leaves identical periods with a gap separate', async () => {
    const earlier = {
      id: EARLIER_ID,
      gamePropertyId: GAME_HOTEL_ID,
      accreditationTypeId: TYPE_ID,
      status: 'CONFIRMED',
      startDate: day('2028-07-14'),
      endDate: day('2028-07-18'),
    };
    const created = {
      ...earlier,
      id: PERIOD_ID,
      startDate: day('2028-07-21'),
      endDate: day('2028-07-30'),
    };
    prismaMock.accreditationPeriod.findMany
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([earlier, created]);
    expect(await createAccreditationPeriod(GAME_ID, NSO_ID, INPUT)).toEqual({
      ok: true,
    });
    expect(prismaMock.accreditationPeriod.update).not.toHaveBeenCalled();
    expect(prismaMock.accreditationPeriod.deleteMany).not.toHaveBeenCalled();
  });

  it.each([
    [new Error('connection lost'), 'connection lost'],
    ['unexpected rejection', 'unknown error'],
  ])(
    'reports a failed save without exposing database details',
    async (failure, loggedMessage) => {
      const log = vi.spyOn(console, 'error').mockImplementation(() => {});
      prismaMock.$transaction.mockRejectedValue(failure);
      expect(await createAccreditationPeriod(GAME_ID, NSO_ID, INPUT)).toEqual({
        ok: false,
        error: 'The period could not be saved. Please try again.',
      });
      expect(log).toHaveBeenCalledWith(
        'Saving an accreditation period failed:',
        loggedMessage,
      );
      log.mockRestore();
    },
  );
});

describe('updateAccreditationPeriod', () => {
  it('rejects an unauthorized update before opening a transaction', async () => {
    canEditNso.mockResolvedValueOnce(false);
    expect(
      await updateAccreditationPeriod(GAME_ID, NSO_ID, PERIOD_ID, INPUT),
    ).toEqual({
      ok: false,
      error: 'You are not allowed to change this NSO.',
    });
    expect(prismaMock.accreditationPeriod.update).not.toHaveBeenCalled();
    expect(prismaMock.$transaction).not.toHaveBeenCalled();
  });

  it('only edits a period of this NSO and game', async () => {
    prismaMock.accreditationPeriod.count.mockResolvedValue(0);
    const result = await updateAccreditationPeriod(
      GAME_ID,
      NSO_ID,
      PERIOD_ID,
      INPUT,
    );
    expect(result).toEqual({ ok: false, error: 'This period was not found.' });
    expect(prismaMock.accreditationPeriod.count).toHaveBeenCalledWith({
      where: { id: PERIOD_ID, ...SCOPE },
    });
    expect(prismaMock.accreditationPeriod.update).not.toHaveBeenCalled();
  });

  it('saves the new dates without comparing the period to itself', async () => {
    prismaMock.accreditationPeriod.count.mockResolvedValue(1);
    const result = await updateAccreditationPeriod(
      GAME_ID,
      NSO_ID,
      PERIOD_ID,
      INPUT,
    );
    expect(result).toEqual({ ok: true });
    expect(prismaMock.accreditationPeriod.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { gameMemberId: MEMBER_ID, id: { not: PERIOD_ID } },
      }),
    );
    expect(prismaMock.accreditationPeriod.update).toHaveBeenCalledWith(
      expect.objectContaining({ where: { id: PERIOD_ID } }),
    );
  });

  it('keeps the old status when only the dates are changed', async () => {
    prismaMock.accreditationPeriod.count.mockResolvedValue(1);
    const datesOnly = { ...INPUT, status: undefined };
    await updateAccreditationPeriod(GAME_ID, NSO_ID, PERIOD_ID, datesOnly);
    const { data } = prismaMock.accreditationPeriod.update.mock.calls[0][0];
    expect(data.status).toBeUndefined();
  });

  it('merges an updated period with a contiguous identical neighbour', async () => {
    prismaMock.accreditationPeriod.count.mockResolvedValue(1);
    const earlier = {
      id: EARLIER_ID,
      gamePropertyId: GAME_HOTEL_ID,
      accreditationTypeId: TYPE_ID,
      status: 'CONFIRMED',
      startDate: day('2028-07-14'),
      endDate: day('2028-07-20'),
    };
    const edited = {
      ...earlier,
      id: PERIOD_ID,
      startDate: day('2028-07-21'),
      endDate: day('2028-07-30'),
    };
    prismaMock.accreditationPeriod.findMany
      .mockResolvedValueOnce([
        { startDate: earlier.startDate, endDate: earlier.endDate },
      ])
      .mockResolvedValueOnce([earlier, edited]);
    expect(
      await updateAccreditationPeriod(GAME_ID, NSO_ID, PERIOD_ID, INPUT),
    ).toEqual({ ok: true });
    expect(prismaMock.accreditationPeriod.update).toHaveBeenCalledWith({
      where: { id: EARLIER_ID },
      data: { endDate: day('2028-07-30') },
    });
    expect(prismaMock.accreditationPeriod.deleteMany).toHaveBeenCalledWith({
      where: { id: { in: [PERIOD_ID] } },
    });
  });

  it('refuses an invalid period id', async () => {
    const result = await updateAccreditationPeriod(
      GAME_ID,
      NSO_ID,
      'abc',
      INPUT,
    );
    expect(result).toEqual({
      ok: false,
      error: 'Some details are missing or invalid.',
    });
  });
});

describe('deleteAccreditationPeriod', () => {
  it.each(['invalid', 'abc'])(
    'rejects invalid period ID %s before deleting',
    async (id) => {
      expect(await deleteAccreditationPeriod(GAME_ID, NSO_ID, id)).toEqual({
        ok: false,
        error: 'Some details are missing or invalid.',
      });
      expect(prismaMock.accreditationPeriod.deleteMany).not.toHaveBeenCalled();
    },
  );

  it('deletes only a period of this NSO and game', async () => {
    prismaMock.accreditationPeriod.deleteMany.mockResolvedValue({ count: 1 });
    expect(await deleteAccreditationPeriod(GAME_ID, NSO_ID, PERIOD_ID)).toEqual(
      { ok: true },
    );
    expect(prismaMock.accreditationPeriod.deleteMany).toHaveBeenCalledWith({
      where: { id: PERIOD_ID, ...SCOPE },
    });
  });

  it('says not found when the period is not in this NSO and game', async () => {
    prismaMock.accreditationPeriod.deleteMany.mockResolvedValue({ count: 0 });
    expect(await deleteAccreditationPeriod(GAME_ID, NSO_ID, PERIOD_ID)).toEqual(
      { ok: false, error: 'This period was not found.' },
    );
  });

  it('shows a simple message when the database fails', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    prismaMock.accreditationPeriod.deleteMany.mockRejectedValue(
      new Error('connection lost'),
    );
    expect(await deleteAccreditationPeriod(GAME_ID, NSO_ID, PERIOD_ID)).toEqual(
      {
        ok: false,
        error: 'The period could not be deleted. Please try again.',
      },
    );
  });

  it('refuses a user who cannot edit this NSO', async () => {
    canEditNso.mockResolvedValue(false);
    expect(await deleteAccreditationPeriod(GAME_ID, NSO_ID, PERIOD_ID)).toEqual(
      { ok: false, error: 'You are not allowed to change this NSO.' },
    );
    expect(prismaMock.accreditationPeriod.deleteMany).not.toHaveBeenCalled();
  });

  it('refuses when the Game is archived', async () => {
    prismaMock.gameNso.count.mockResolvedValue(0);
    expect(await deleteAccreditationPeriod(GAME_ID, NSO_ID, PERIOD_ID)).toEqual(
      { ok: false, error: 'This Game or NSO is no longer active.' },
    );
    expect(prismaMock.accreditationPeriod.deleteMany).not.toHaveBeenCalled();
  });
});

// AI contribution: 100% AI-generated
// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { saveNsoContacts } from '@/features/contact-information/components/nso-actions';
import { saveDisciplines } from '@/features/contact-information/components/pgtc-actions';

const { prisma, tx, getSession } = vi.hoisted(() => {
  const collection = () => ({
    findMany: vi.fn(),
    deleteMany: vi.fn(),
    create: vi.fn(),
  });
  return {
    prisma: {
      $transaction: vi.fn(),
      contact: { findMany: vi.fn() },
      pgtcDiscipline: { findMany: vi.fn() },
    },
    tx: {
      gameNso: { findUnique: vi.fn() },
      contact: collection(),
      pgtcDiscipline: collection(),
      $executeRaw: vi.fn(),
    },
    getSession: vi.fn(),
  };
});
vi.mock('server-only', () => ({}));
vi.mock('@/lib/prisma', () => ({ prisma }));
vi.mock('@/server/auth/session', () => ({ getSession }));

beforeEach(() => {
  vi.resetAllMocks();
  getSession.mockResolvedValue({ user: { role: 'nso', nsoId: 'nso' } });
  prisma.$transaction.mockImplementation((operation) => operation(tx));
  tx.gameNso.findUnique.mockResolvedValue({ id: 'pair' });
});

describe.each([
  ['NSO contacts', saveNsoContacts, 'contact'],
  ['PGTC disciplines', saveDisciplines, 'pgtcDiscipline'],
] as const)('%s', (_name, save, table) => {
  it('starts Contact Info in the collection save transaction', async () => {
    tx[table].findMany.mockResolvedValue([]);
    prisma[table].findMany.mockResolvedValue([]);
    await save('nso', '7', []);
    expect(prisma.$transaction).toHaveBeenCalledOnce();
    expect(tx.gameNso.findUnique).toHaveBeenCalledWith({
      where: { gameId_nsoId: { gameId: 7, nsoId: 'nso' } },
      select: { id: true },
    });
    expect(tx[table].deleteMany).toHaveBeenCalledOnce();
    expect(tx.$executeRaw).toHaveBeenCalledWith(
      expect.anything(),
      'pair',
      'contactInfo',
    );
  });

  it('rejects an unpaired NSO before changing data or status', async () => {
    tx.gameNso.findUnique.mockResolvedValue(null);
    await expect(save('nso', '7', [])).rejects.toThrow('Game or NSO not found');
    expect(tx[table].deleteMany).not.toHaveBeenCalled();
    expect(tx.$executeRaw).not.toHaveBeenCalled();
  });

  it('rejects another NSO before opening a transaction', async () => {
    await expect(save('other', '7', [])).rejects.toThrow(
      'Cannot edit this NSO',
    );
    expect(prisma.$transaction).not.toHaveBeenCalled();
  });
});

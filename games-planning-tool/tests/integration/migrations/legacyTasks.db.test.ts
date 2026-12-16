// AI contribution: 100% AI-generated
import { randomUUID } from 'node:crypto';
import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { Client } from 'pg';
import { expect, it } from 'vitest';
import { requireLocalDatabaseUrl } from '../../e2e/helpers/local-database';
import { withClient } from '../../e2e/helpers/test-data';

const migrations = 'prisma/migrations';
const merge = '20261204000000_merge_step_status_and_game_deadlines';
const migrationSql = (name: string) =>
  readFile(join(migrations, name, 'migration.sql'), 'utf8');

it('archives free-form tasks and backfills only planning statuses and deadlines', async () => {
  const url = new URL(requireLocalDatabaseUrl());
  const database = `migration_test_${randomUUID().replaceAll('-', '')}`;
  url.pathname = `/${database}`;

  await withClient(async (admin) => {
    await admin.query(`CREATE DATABASE "${database}"`);
    try {
      const db = new Client({ connectionString: url.toString() });
      await db.connect();
      try {
        const history = await readdir(migrations, { withFileTypes: true });
        const previous = history
          .filter((entry) => entry.isDirectory() && entry.name < merge)
          .map((entry) => entry.name)
          .sort();
        for (const name of previous) await db.query(await migrationSql(name));

        const nso = randomUUID();
        const pairing = randomUUID();
        await db.query(
          `INSERT INTO games (name, country, city) VALUES ('Winter Games', 'Canada', 'Test City')`,
        );
        await db.query(
          `INSERT INTO nsos (id, name, sport) VALUES ($1, 'Test NSO', 'Swimming')`,
          [nso],
        );
        await db.query(
          'INSERT INTO game_nsos (id, game_id, nso_id) VALUES ($1, 1, $2)',
          [pairing, nso],
        );
        await db.query(
          `INSERT INTO tasks (id, game_nso_id, step_key, title, description, status, deadline) VALUES
          (gen_random_uuid(), $1, 'teamSize', 'Team Size', 'Confirm roster', 'IN_PROGRESS', '2030-06-10'),
          (gen_random_uuid(), $1, 'confirm-shuttle-booking', 'Confirm shuttle booking', 'Check seats', 'ACTION_REQUIRED', '2030-06-01'),
          (gen_random_uuid(), $1, 'prepare-equipment-inventory', 'Prepare inventory', NULL, 'NOT_STARTED', NULL)`,
          [pairing],
        );
        const checklist = await db.query(
          "SELECT * FROM tasks WHERE step_key <> 'teamSize' ORDER BY id",
        );

        await db.query(await migrationSql(merge));

        const archived = await db.query(
          'SELECT * FROM planning_archive.legacy_checklist_tasks ORDER BY id',
        );
        expect(archived.rows).toEqual(checklist.rows);
        const tasks = await db.query(
          'SELECT game_nso_id, step_key, status, note FROM tasks',
        );
        expect(tasks.rows).toEqual([
          {
            game_nso_id: pairing,
            step_key: 'teamSize',
            status: 'IN_PROGRESS',
            note: 'Confirm roster',
          },
        ]);
        const deadlines = await db.query(
          'SELECT game_id, step_key, deadline::text FROM game_step_deadlines',
        );
        expect(deadlines.rows).toEqual([
          { game_id: 1, step_key: 'teamSize', deadline: '2030-06-10' },
        ]);
      } finally {
        await db.end();
      }
    } finally {
      await admin.query(`DROP DATABASE "${database}"`);
    }
  });
});

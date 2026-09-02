/**
 * Sprint data access layer for TeamTracker.
 * @module server/storage/sprints
 */
import { getDb } from './db';
import type { Sprint, CreateSprintInput, UpdateSprintInput } from '../../shared/types';

// Re-export getDb so recovery routes can access the db directly
export { getDb };

/**
 * Auto-maintenance for sprints/months:
 *  1. Mark any fully past sprint as completed.
 *  2. Ensure the current month sprint exists and is active.
 *  3. Never rewrite historical task membership just to restore a month.
 *
 * Should be called on server startup and on a periodic schedule.
 */
export function autoMaintainSprints(): { completed: number; created: boolean } {
  const db = getDb();
  const pad = (n: number) => String(n).padStart(2, '0');

  const now = new Date();
  const yearUTC = now.getUTCFullYear();
  const monthUTC = now.getUTCMonth() + 1;

  const monthStart = `${yearUTC}-${pad(monthUTC)}-01`;
  const lastDay = new Date(Date.UTC(yearUTC, monthUTC, 0)).getUTCDate();
  const monthEnd = `${yearUTC}-${pad(monthUTC)}-${pad(lastDay)}`;

  const firstOfNextMonth = new Date(Date.UTC(yearUTC, monthUTC, 1));
  const completedResult = db.prepare(
    `UPDATE sprints
     SET status = 'completed'
     WHERE end_date < ? AND status != 'completed'`
  ).run(monthStart);

  const existingCurrent = db.prepare(
    `SELECT id FROM sprints WHERE start_date = ? AND end_date = ?`
  ).get(monthStart, monthEnd) as { id: number } | undefined;

  let created = false;
  if (!existingCurrent) {
    const monthName = new Date(Date.UTC(yearUTC, monthUTC - 1, 1))
      .toLocaleDateString('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' });
    db.prepare(
      `INSERT INTO sprints (name, start_date, end_date, status)
       VALUES (?, ?, ?, 'active')`
    ).run(monthName, monthStart, monthEnd);
    created = true;
  } else {
    db.prepare(
      `UPDATE sprints SET status = 'active' WHERE id = ? AND status != 'active'`
    ).run(existingCurrent.id);
  }

  return { completed: completedResult.changes, created };
}

export function getAllSprints(): Sprint[] {
  const db = getDb();
  return db.prepare('SELECT * FROM sprints ORDER BY start_date DESC').all() as Sprint[];
}

export function getSprintById(id: number): Sprint | undefined {
  const db = getDb();
  return db.prepare('SELECT * FROM sprints WHERE id = ?').get(id) as Sprint | undefined;
}

export function createSprint(input: CreateSprintInput): Sprint {
  const db = getDb();
  const result = db.prepare(
    'INSERT INTO sprints (name, start_date, end_date, status) VALUES (?, ?, ?, ?)'
  ).run(input.name, input.start_date, input.end_date, input.status ?? 'planning');
  return getSprintById(result.lastInsertRowid as number)!;
}

export function updateSprint(id: number, input: UpdateSprintInput): Sprint | undefined {
  const db = getDb();
  const existing = getSprintById(id);
  if (!existing) return undefined;
  db.prepare(
    'UPDATE sprints SET name = ?, start_date = ?, end_date = ?, status = ? WHERE id = ?'
  ).run(
    input.name ?? existing.name,
    input.start_date ?? existing.start_date,
    input.end_date ?? existing.end_date,
    input.status ?? existing.status,
    id
  );
  return getSprintById(id);
}

export function deleteSprint(id: number): boolean {
  const db = getDb();
  const result = db.prepare('DELETE FROM sprints WHERE id = ?').run(id);
  return result.changes > 0;
}

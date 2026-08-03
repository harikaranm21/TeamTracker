/**
 * Sprint data access layer for TeamTracker.
 * @module server/storage/sprints
 */
import { getDb } from './db';
import type { Sprint, CreateSprintInput, UpdateSprintInput } from '../../shared/types';

/**
 * Auto-maintenance for sprints/months:
 *  1. Any sprint whose end_date is in the past and status != 'completed' → mark completed.
 *  2. If today is the 1st of the month AND no sprint exists that covers today → create one.
 *
 * Should be called on server startup and on a periodic schedule.
 */
export function autoMaintainSprints(): { completed: number; created: boolean } {
  const db = getDb();
  const today = new Date();
  // Use local date in YYYY-MM-DD format
  const pad = (n: number) => String(n).padStart(2, '0');
  const todayStr = `${today.getFullYear()}-${pad(today.getMonth() + 1)}-${pad(today.getDate())}`;

  // 1. Mark all past sprints as completed
  const completedResult = db.prepare(
    `UPDATE sprints SET status = 'completed' WHERE end_date < ? AND status != 'completed'`
  ).run(todayStr);

  // 2. On the 1st of the month, auto-create next month if it doesn't exist yet
  let created = false;
  if (today.getDate() === 1) {
    const year = today.getFullYear();
    const month = today.getMonth() + 1; // 1-based
    const monthStart = `${year}-${pad(month)}-01`;
    const lastDay = new Date(year, month, 0).getDate();
    const monthEnd = `${year}-${pad(month)}-${lastDay}`;

    // Check if a sprint already covers this month's range
    const existing = db.prepare(
      `SELECT id FROM sprints WHERE start_date = ? AND end_date = ?`
    ).get(monthStart, monthEnd);

    if (!existing) {
      const monthName = today.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
      db.prepare(
        `INSERT INTO sprints (name, start_date, end_date, status) VALUES (?, ?, ?, 'active')`
      ).run(monthName, monthStart, monthEnd);
      created = true;
    }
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

/**
 * Sprint data access layer for TeamTracker.
 * @module server/storage/sprints
 */
import { getDb } from './db';
import type { Sprint, CreateSprintInput, UpdateSprintInput } from '../../shared/types';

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

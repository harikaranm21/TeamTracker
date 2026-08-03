/**
 * Sprint REST API routes for TeamTracker.
 * GET is public; writes require auth.
 * @module server/routes/sprints
 */
import { Router } from 'express';
import * as SprintStore from '../storage/sprints';
import { requireAuth } from '../middleware/auth';
import type { CreateSprintInput, UpdateSprintInput } from '../../shared/types';

const router = Router();

router.get('/', (_req, res) => {
  res.json(SprintStore.getAllSprints());
});

/**
 * POST /api/sprints/maintain
 * Triggers auto-maintenance: complete past months and create the current month if missing.
 * Called by the client on page load to ensure data is always fresh.
 */
router.post('/maintain', (_req, res) => {
  const result = SprintStore.autoMaintainSprints();
  res.json({ ok: true, ...result });
});

/**
 * POST /api/sprints/recover-august-2026
 * One-time recovery: re-creates the August 2026 sprint and re-links tasks that were
 * orphaned (sprint_id = NULL) when the sprint was incorrectly auto-completed and deleted.
 * Tasks created in August 2026 are matched by their created_at timestamp.
 * Safe to call multiple times — idempotent.
 */
router.post('/recover-august-2026', (_req, res) => {
  const db = SprintStore.getDb();

  // 1. Re-create August 2026 sprint if it doesn't already exist
  const existing = db.prepare(
    `SELECT id FROM sprints WHERE start_date = '2026-08-01' AND end_date = '2026-08-31'`
  ).get() as { id: number } | undefined;

  let sprintId: number;
  if (existing) {
    sprintId = existing.id;
    // Make sure it's marked active, not completed
    db.prepare(`UPDATE sprints SET status = 'active' WHERE id = ?`).run(sprintId);
  } else {
    const result = db.prepare(
      `INSERT INTO sprints (name, start_date, end_date, status) VALUES ('August 2026', '2026-08-01', '2026-08-31', 'active')`
    ).run();
    sprintId = result.lastInsertRowid as number;
  }

  // 2. Re-link all tasks that have no sprint (sprint_id IS NULL) and were
  //    created during August 2026 back to this sprint
  const relinked = db.prepare(
    `UPDATE tasks SET sprint_id = ?
     WHERE sprint_id IS NULL
       AND created_at >= '2026-08-01'
       AND created_at <  '2026-09-01'`
  ).run(sprintId);

  res.json({
    ok: true,
    sprintId,
    sprintCreated: !existing,
    tasksRelinked: relinked.changes,
    message: `August 2026 sprint ${existing ? 'already existed (set to active)' : 're-created'}. ${relinked.changes} orphaned tasks re-linked.`,
  });
});

router.get('/:id', (req, res) => {
  const sprint = SprintStore.getSprintById(Number(req.params.id));
  if (!sprint) return res.status(404).json({ error: 'Sprint not found' });
  res.json(sprint);
});

router.post('/', requireAuth, (req, res) => {
  const input = req.body as CreateSprintInput;
  if (!input.name?.trim() || !input.start_date || !input.end_date) {
    return res.status(400).json({ error: 'Name, start_date, and end_date are required' });
  }
  const sprint = SprintStore.createSprint(input);
  res.status(201).json(sprint);
});

router.patch('/:id', requireAuth, (req, res) => {
  const input = req.body as UpdateSprintInput;
  const sprint = SprintStore.updateSprint(Number(req.params.id), input);
  if (!sprint) return res.status(404).json({ error: 'Sprint not found' });
  res.json(sprint);
});

router.delete('/:id', requireAuth, (req, res) => {
  const deleted = SprintStore.deleteSprint(Number(req.params.id));
  if (!deleted) return res.status(404).json({ error: 'Sprint not found' });
  res.status(204).send();
});

export default router;

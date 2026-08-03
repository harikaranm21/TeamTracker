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

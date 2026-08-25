/**
 * Member REST API routes for TeamTracker.
 * All routes require authentication. GET requires editor+ (viewers cannot see the team list).
 * @module server/routes/members
 */
import { Router } from 'express';
import * as MemberStore from '../storage/members';
import { requireEditor } from '../middleware/auth';
import type { CreateMemberInput } from '../../shared/types';

const router = Router();

// Editor+ required — viewers cannot see other members' details
router.get('/', requireEditor, (_req, res) => {
  res.json(MemberStore.getAllMembers());
});

router.post('/', requireEditor, (req, res) => {
  const input = req.body as CreateMemberInput;
  if (!input.name?.trim() || !input.email?.trim()) {
    return res.status(400).json({ error: 'Name and email are required' });
  }
  try {
    const member = MemberStore.createMember(input);
    res.status(201).json(member);
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    if (msg.includes('UNIQUE')) {
      return res.status(409).json({ error: 'Email already exists' });
    }
    res.status(500).json({ error: 'Failed to create member' });
  }
});

router.patch('/:id', requireEditor, (req, res) => {
  const member = MemberStore.updateMember(Number(req.params.id), req.body);
  if (!member) return res.status(404).json({ error: 'Member not found' });
  res.json(member);
});

router.delete('/:id', requireEditor, (req, res) => {
  const deleted = MemberStore.deleteMember(Number(req.params.id));
  if (!deleted) return res.status(404).json({ error: 'Member not found' });
  res.status(204).send();
});

export default router;

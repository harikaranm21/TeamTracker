/**
 * TeamTracker Express server entry point.
 * @module server/server
 */
import 'dotenv/config';
import express from 'express';
import path from 'path';
import cookieParser from 'cookie-parser';
import { getDb } from './storage/db';
import { extractUser, requireAuth } from './middleware/auth';
import taskRoutes from './routes/tasks';
import memberRoutes from './routes/members';
import sprintRoutes from './routes/sprints';
import reportRoutes from './routes/reports';
import authRoutes from './routes/auth';
import calendarRoutes from './routes/calendar';
import adminRoutes from './routes/admin';
import commentRoutes from './routes/comments';
import teamRoutes from './routes/teams';
import { autoMaintainSprints } from './storage/sprints';

const app = express();
const PORT = process.env.PORT ? Number(process.env.PORT) : 3333;

// Initialize DB on startup
getDb();

// Run sprint maintenance on startup, then once every 24 hours
autoMaintainSprints();
setInterval(autoMaintainSprints, 24 * 60 * 60 * 1000);

app.use(express.json());
app.use(cookieParser());

// Attach user to every request (non-blocking — public routes still work)
app.use(extractUser);

// API routes
app.use('/api/auth', authRoutes);
app.use('/api/tasks', taskRoutes);
app.use('/api/members', memberRoutes);
app.use('/api/sprints', sprintRoutes);
app.use('/api/reports', reportRoutes);
app.use('/api/calendar', calendarRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/teams', teamRoutes);
app.use('/api/tasks/:taskId/comments', commentRoutes);

app.post('/api/assistant/chat', requireAuth, async (req, res) => {
  const message = String(req.body?.message ?? '').trim();
  const context = req.body?.context ?? {};

  if (!message) {
    return res.status(400).json({ error: 'Message is required' });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  const model = process.env.GEMINI_MODEL ?? 'gemini-2.5-flash';

  if (!apiKey) {
    return res.json({
      reply: 'Gemini is not configured yet. Ask about open work, team workload, sprint status, or recent tasks and I will answer from the current project data.',
    });
  }

  const tasks = Array.isArray(context.tasks) ? context.tasks : [];
  const members = Array.isArray(context.members) ? context.members : [];
  const sprints = Array.isArray(context.sprints) ? context.sprints : [];
  const teams = Array.isArray(context.teams) ? context.teams : [];
  const activeSprint = context.activeSprintId != null
    ? sprints.find((s: any) => s.id === context.activeSprintId)
    : (sprints.find((s: any) => s.status === 'active') ?? sprints[0] ?? null);
  const activeTeam = context.activeTeamId != null
    ? teams.find((t: any) => t.id === context.activeTeamId)
    : teams[0] ?? null;

  const statusSummary = ['todo', 'in_progress', 'done'].map((status) => {
    const count = tasks.filter((task: any) => task.status === status).length;
    return `${status}: ${count}`;
  }).join(', ');

  const prompt = `You are TeamTracker project copilot. Answer using the user's current project data only.
Project snapshot:
- total tasks: ${tasks.length}
- statuses: ${statusSummary}
- overdue tasks: ${tasks.filter((task: any) => task.due_date && task.status !== 'done' && new Date(task.due_date) < new Date()).length}
- members: ${members.map((member: any) => member.name).join(', ') || 'none'}
- teams: ${teams.map((team: any) => team.name).join(', ') || 'none'}
- active sprint: ${activeSprint?.name ?? 'none'}
- active team: ${activeTeam?.name ?? 'none'}

User question: ${message}

Keep the answer concise, practical, and grounded in the project data. If asked for workload, use task counts and ownership. If asked for sprint health, mention open vs done tasks and overdue items.`;

  try {
    const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{
          role: 'user',
          parts: [{ text: prompt }],
        }],
      }),
    });

    const result = await response.json();
    const reply = result?.candidates?.[0]?.content?.parts?.map((part: any) => part.text ?? '').join('')?.trim();

    if (!response.ok || !reply) {
      throw new Error(result?.error?.message ?? 'Gemini request failed');
    }

    return res.json({ reply });
  } catch {
    return res.json({
      reply: 'I could not reach Gemini right now, so I am using the current project snapshot instead. Ask about open work, workload, members, or sprint status and I will summarize it directly.',
    });
  }
});

// Serve static frontend
const PUBLIC_DIR = path.join(process.cwd(), 'public');
app.use(express.static(PUBLIC_DIR));

// SPA fallback
app.get('*', (_req, res) => {
  res.sendFile(path.join(PUBLIC_DIR, 'index.html'));
});

app.listen(PORT, () => {
  console.log(`TeamTracker running at http://localhost:${PORT}`);
});

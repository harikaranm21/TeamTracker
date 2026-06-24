/**
 * TeamTracker Express server entry point.
 * @module server/server
 */
import express from 'express';
import path from 'path';
import { getDb } from './storage/db';
import taskRoutes from './routes/tasks';
import memberRoutes from './routes/members';
import sprintRoutes from './routes/sprints';
import reportRoutes from './routes/reports';

const app = express();
const PORT = process.env.PORT ? Number(process.env.PORT) : 3333;

// Initialize DB on startup
getDb();

app.use(express.json());

// API routes
app.use('/api/tasks', taskRoutes);
app.use('/api/members', memberRoutes);
app.use('/api/sprints', sprintRoutes);
app.use('/api/reports', reportRoutes);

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

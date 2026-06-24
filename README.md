# TeamTracker

Standalone team work tracking and reporting web app.

## Tech Stack

- **Backend**: Node.js + Express + TypeScript
- **Frontend**: React 18 + Radix UI Themes + Phosphor Icons + Recharts
- **Database**: SQLite via better-sqlite3
- **Bundler**: esbuild

## Features

- **Kanban board** — drag cards between Todo / In Progress / Review / Done
- **Task management** — create, edit, delete tasks with title, description, status, priority, assignee, sprint, and labels
- **Sprint management** — create sprints, set dates, track status (Planning / Active / Completed)
- **Team members** — add/remove team members with auto-assigned avatar colors
- **Dashboard** — velocity chart, tasks-by-status pie chart, work distribution by assignee, summary stats

## Setup

```bash
# Install dependencies
npm install

# Build (client bundle + server)
npm run build

# Start
npm start
```

The app runs at **http://localhost:3333** by default.

Set `PORT` env variable to use a different port:

```bash
PORT=8080 npm start
```

## Development

After editing server code, rebuild with:
```bash
npm run build:server && npm start
```

After editing client code, rebuild with:
```bash
npm run build:client && npm start
```

Or rebuild everything:
```bash
npm run build && npm start
```

## Data

SQLite database is stored at `data/teamtracker.db`. Delete it to reset all data.

## Project Structure

```
src/
  server/
    routes/       Express route handlers (tasks, members, sprints, reports)
    storage/      SQLite data access (db, tasks, members, sprints, reports)
  client/
    components/   React components (KanbanBoard, TaskCard, TaskDialog, etc.)
    api.ts        HTTP client for all API calls
    App.tsx       Root component with navigation
    index.tsx     Entry point
  shared/
    types.ts      Shared TypeScript interfaces
public/
  index.html      HTML shell
  bundle.js       Built client (generated)
data/
  teamtracker.db  SQLite database (generated)
```

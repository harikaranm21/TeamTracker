# TeamTracker — User Guide

---

## What is TeamTracker?

TeamTracker is a self-hosted team work management app. It lets your team track tasks on a Kanban board, plan sprints, manage team members, view reports on a dashboard, and maintain a personal daily calendar — all in one place.

It runs on your laptop (or a server) and anyone on the same network can view it through a browser.

---

## Features at a Glance

| Feature | What it does |
|---------|-------------|
| **Kanban Board** | Drag tasks between To Do / In Progress / Review / Done columns |
| **Member Filter** | Click a person's name on the board to see only their tasks |
| **Task Management** | Create tasks with title, description, priority, assignee, sprint, labels, due date |
| **Sprint Planning** | Create time-boxed sprints, assign tasks to sprints, track velocity |
| **Team Members** | Add team members with auto-assigned avatar colors |
| **Dashboard** | Sprint velocity chart, task status pie chart, workload per person |
| **Personal Calendar** | Each user has a private daily schedule (14-day spreadsheet view) |
| **Access Control** | Public read-only view, login required to edit anything |

---

## How to Start the App

### First Time Setup

```bash
# 1. Clone the project (if on a new machine)
git clone https://github.com/harikaranm21/TeamTracker.git
cd TeamTracker

# 2. Install dependencies
npm install

# 3. Build the app
npm run build

# 4. Start the server
npm start
```

The app runs at: **http://localhost:3333**

### Every Day (after first setup)

```bash
cd TeamTracker
npm start
```

If you made code changes, rebuild first:
```bash
npm run build && npm start
```

---

## User Roles & Access

### How roles work

| Role | Can do |
|------|--------|
| **Guest** (not logged in) | View board, dashboard, sprints, members — read only |
| **Pending** | Logged in but not yet approved by admin — read only |
| **Editor** | Full access: create, edit, delete tasks, sprints, members |
| **Admin** | Everything editors can do + manage user accounts (approve, change roles, delete users) |

### First user = Auto Admin

The **very first person to register** is automatically made Admin. No manual setup needed.

After that, anyone who registers starts as "Pending" and needs the Admin to approve them.

---

## How to Use the Board

### Kanban Board
- Tasks are organized in 4 columns: **To Do → In Progress → Review → Done**
- **Drag a task** from one column to another to change its status
- **Click the edit icon** on a task card to edit it
- **Click the trash icon** to delete it

### Filtering by Person (like Jira)
- Above the board you'll see filter buttons for each team member
- Click a person's name to see **only their tasks** on the board
- Click **All** to go back to the full view

### Creating a Task
1. Click **+ New Task** (top right) or **Add task** at the bottom of any column
2. Fill in title, description, priority, assignee, sprint, labels, due date
3. Click **Create Task**

### Due Date Colors on Task Cards
- **Red** = Overdue
- **Orange** = Due today or tomorrow
- **Gray** = Future date

---

## How to Use the Calendar

The Calendar tab is **personal** — each logged-in user sees and manages only their own events.

### Layout
- Rows = dates (split into two groups: days 1–15 and 16–end of month)
- Columns = hours (12am to 11pm)

### Adding an Event
- **Click any empty cell** → dialog opens with that hour pre-filled
- **Drag across multiple cells** → dialog opens with the full hour span
- **Click "+ Add Event"** button → manual entry

### Event Types
| Type | Color |
|------|-------|
| Task | Purple |
| Meeting | Red |
| Reminder | Orange |
| Other | Green |

### Sleep Schedule
1. Click the **"Set Sleep"** button (blue, top right of calendar)
2. Choose your sleep time (e.g. 10pm) and wake time (e.g. 8am)
3. Click **"Apply to all [Month] days"**
4. Sleep blocks appear on every day of the month automatically

---

## How to Add Team Members

1. Go to the **Team** tab in the sidebar
2. Click **Add Member**
3. Enter name and email
4. Click **Add Member**

> **Note:** When someone registers and logs in, they are automatically added as a team member too.

---

## How to Manage Users (Admin only)

1. Go to the **Users** tab in the sidebar (only visible to admins)
2. You'll see all registered users and their roles
3. **Approve a pending user:** Click the green **Approve** button → they become an Editor
4. **Change role:** Use the dropdown next to their name
5. **Remove a user:** Click the red trash icon

---

## Transferring Data to Another Laptop

Your data (tasks, members, sprints, users, calendar events) is stored in a single file:

```
TeamTracker/data/teamtracker.db
```

### Steps to move to another laptop

**On the current laptop:**
```bash
cp /path/to/TeamTracker/data/teamtracker.db ~/Desktop/teamtracker_backup.db
```

Transfer `teamtracker_backup.db` to the new laptop (AirDrop, USB, Google Drive, etc.)

**On the new laptop:**
```bash
# 1. Clone the project
git clone https://github.com/harikaranm21/TeamTracker.git
cd TeamTracker

# 2. Install and build
npm install
npm run build

# 3. Copy your database file into the data folder
cp ~/Downloads/teamtracker_backup.db data/teamtracker.db

# 4. Start
npm start
```

All your data — tasks, members, users, calendar events — will be exactly as you left them.

---

## Sharing with Your Team (Same Network)

When you run the app on your laptop, anyone on the **same WiFi** can access it.

**Step 1** — Find your laptop's IP address:
```bash
ipconfig getifaddr en0
```
This shows something like `192.168.1.45`

**Step 2** — Share this URL with your team:
```
http://192.168.1.45:3333
```

They open it in their browser and can view the board. If they need to edit, they register an account and you (as admin) approve them from the Users tab.

---

## Running Tests

```bash
npm test
```

To watch for changes during development:
```bash
npm run test:watch
```

---

## Project Structure (for developers)

```
src/
  server/
    middleware/   auth.ts — JWT tokens, requireAuth, requireAdmin
    routes/       tasks, members, sprints, reports, auth, calendar
    storage/      db, tasks, members, sprints, reports, users, calendar
  client/
    components/   KanbanBoard, TaskCard, TaskDialog, Dashboard,
                  SprintPanel, MembersPanel, LoginPage, AdminPanel,
                  CalendarView
    hooks/        useAuth, useConfirm, useOptimistic
    utils/        date.ts, labels.ts
    api.ts        All HTTP calls to the backend
    App.tsx       Root component with navigation and auth
  shared/
    types.ts      TypeScript interfaces shared by server and client
data/
  teamtracker.db  SQLite database (all your data lives here)
public/
  bundle.js       Built client bundle (generated, don't edit)
```

---

## Environment Variables

Copy `.env.example` to `.env` before deploying:

| Variable | Purpose | Required |
|----------|---------|----------|
| `JWT_SECRET` | Secret key for login tokens | Yes (in production) |
| `NODE_ENV` | Set to `production` when deploying | Yes |
| `PORT` | Port to run on (default: 3333) | No |
| `DB_PATH` | Custom path for the database file | No |

---

## Frequently Asked Questions

**Q: Why can't I edit tasks?**
You need to be logged in with an Editor or Admin role. Click "Sign in" in the sidebar.

**Q: I registered but I can't edit anything.**
Your account is "Pending". Ask the Admin to approve you from the Users tab.

**Q: My data disappeared after a restart.**
Data is safe — it lives in `data/teamtracker.db` on the host machine. It only resets if you delete that file manually.

**Q: Can multiple people use it at the same time?**
Yes. As long as the app is running on one machine, anyone on the same network can use it simultaneously.

**Q: The calendar shows old wrong-time events.**
Those were created during a bug that has since been fixed. Delete them manually from the calendar and re-add them.

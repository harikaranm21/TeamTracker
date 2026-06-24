/**
 * App — root component, navigation, and data loading for TeamTracker.
 * @module client/App
 */
import React, { useState, useEffect, useCallback } from 'react';
import { Flex, Box, Text, Button, Separator } from '@radix-ui/themes';
import {
  SquaresFour, ChartBar, Users, Kanban, Lightning
} from '@phosphor-icons/react';
import { KanbanBoard } from './components/KanbanBoard';
import { TaskDialog } from './components/TaskDialog';
import { SprintPanel } from './components/SprintPanel';
import { MembersPanel } from './components/MembersPanel';
import { Dashboard } from './components/Dashboard';
import type { Task, Member, Sprint, TaskStatus, CreateTaskInput, UpdateTaskInput } from '../shared/types';
import * as api from './api';

type NavTab = 'board' | 'dashboard' | 'sprints' | 'members';

const NAV: { id: NavTab; label: string; icon: React.ReactNode }[] = [
  { id: 'board', label: 'Board', icon: <Kanban size={16} /> },
  { id: 'dashboard', label: 'Dashboard', icon: <ChartBar size={16} /> },
  { id: 'sprints', label: 'Sprints', icon: <Lightning size={16} /> },
  { id: 'members', label: 'Team', icon: <Users size={16} /> },
];

export default function App(): React.ReactElement {
  const [activeTab, setActiveTab] = useState<NavTab>('board');
  const [tasks, setTasks] = useState<Task[]>([]);
  const [members, setMembers] = useState<Member[]>([]);
  const [sprints, setSprints] = useState<Sprint[]>([]);
  const [taskDialogOpen, setTaskDialogOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | undefined>();
  const [defaultStatus, setDefaultStatus] = useState<TaskStatus>('todo');
  const [loading, setLoading] = useState(true);

  const loadTasks = useCallback(async (): Promise<void> => {
    const data = await api.fetchTasks().catch(() => [] as Task[]);
    setTasks(data);
  }, []);

  const loadMembers = useCallback(async (): Promise<void> => {
    const data = await api.fetchMembers().catch(() => [] as Member[]);
    setMembers(data);
  }, []);

  const loadSprints = useCallback(async (): Promise<void> => {
    const data = await api.fetchSprints().catch(() => [] as Sprint[]);
    setSprints(data);
  }, []);

  useEffect(() => {
    setLoading(true);
    Promise.all([loadTasks(), loadMembers(), loadSprints()]).finally(() => setLoading(false));
  }, [loadTasks, loadMembers, loadSprints]);

  const openCreateTask = (status: TaskStatus = 'todo'): void => {
    setEditingTask(undefined);
    setDefaultStatus(status);
    setTaskDialogOpen(true);
  };

  const openEditTask = (task: Task): void => {
    setEditingTask(task);
    setTaskDialogOpen(true);
  };

  const handleSaveTask = async (input: CreateTaskInput): Promise<void> => {
    if (editingTask) {
      await api.updateTask(editingTask.id, input as UpdateTaskInput);
    } else {
      await api.createTask(input);
    }
    await loadTasks();
  };

  return (
    <Flex style={{ height: '100vh', overflow: 'hidden' }}>
      {/* Sidebar */}
      <Box
        style={{
          width: 200,
          flexShrink: 0,
          background: 'var(--gray-a2)',
          borderRight: '1px solid var(--gray-a4)',
          display: 'flex',
          flexDirection: 'column',
          padding: '16px 8px',
          gap: 4,
        }}
      >
        <Flex align="center" gap="2" px="2" mb="3">
          <SquaresFour size={22} weight="fill" style={{ color: 'var(--accent-9)' }} />
          <Text size="4" weight="bold">TeamTracker</Text>
        </Flex>

        <Separator size="4" mb="2" />

        {NAV.map((item) => (
          <Button
            key={item.id}
            variant={activeTab === item.id ? 'solid' : 'ghost'}
            color={activeTab === item.id ? 'accent' : 'gray'}
            size="2"
            title={item.label}
            onClick={() => setActiveTab(item.id)}
            style={{ justifyContent: 'flex-start', width: '100%' }}
          >
            {item.icon}
            {item.label}
          </Button>
        ))}

        <Box style={{ flex: 1 }} />

        {activeTab === 'board' && (
          <Button
            size="2"
            title="Create new task"
            onClick={() => openCreateTask('todo')}
            style={{ width: '100%' }}
          >
            + New Task
          </Button>
        )}
      </Box>

      {/* Main content */}
      <Box
        style={{
          flex: 1,
          overflow: 'auto',
          padding: '20px 24px',
          display: 'flex',
          flexDirection: 'column',
        }}
      >
        {loading ? (
          <Flex align="center" justify="center" style={{ flex: 1 }}>
            <Text color="gray">Loading…</Text>
          </Flex>
        ) : (
          <>
            {activeTab === 'board' && (
              <Box style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
                <Flex justify="between" align="center" mb="3">
                  <Text size="5" weight="bold">Kanban Board</Text>
                  <Button size="2" title="Create new task" onClick={() => openCreateTask('todo')}>
                    + New Task
                  </Button>
                </Flex>
                <Box style={{ flex: 1, overflow: 'hidden' }}>
                  <KanbanBoard
                    tasks={tasks}
                    onTasksChange={loadTasks}
                    onEditTask={openEditTask}
                    onCreateTask={openCreateTask}
                  />
                </Box>
              </Box>
            )}

            {activeTab === 'dashboard' && <Dashboard />}

            {activeTab === 'sprints' && (
              <SprintPanel sprints={sprints} onSprintsChange={loadSprints} />
            )}

            {activeTab === 'members' && (
              <MembersPanel members={members} onMembersChange={loadMembers} />
            )}
          </>
        )}
      </Box>

      {/* Task dialog */}
      <TaskDialog
        open={taskDialogOpen}
        task={editingTask}
        defaultStatus={defaultStatus}
        members={members}
        sprints={sprints}
        onSave={handleSaveTask}
        onClose={() => setTaskDialogOpen(false)}
      />
    </Flex>
  );
}

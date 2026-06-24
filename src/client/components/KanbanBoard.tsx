/**
 * KanbanBoard — drag-and-drop board with four status columns.
 * @module components/KanbanBoard
 */
import React, { useState } from 'react';
import { Box, Flex, Text, Button, ScrollArea, Badge } from '@radix-ui/themes';
import { Plus } from '@phosphor-icons/react';
import { TaskCard } from './TaskCard';
import type { Task, TaskStatus } from '../../shared/types';
import * as api from '../api';

const COLUMNS: { status: TaskStatus; label: string; color: string }[] = [
  { status: 'todo', label: 'To Do', color: 'var(--gray-9)' },
  { status: 'in_progress', label: 'In Progress', color: 'var(--blue-9)' },
  { status: 'review', label: 'Review', color: 'var(--orange-9)' },
  { status: 'done', label: 'Done', color: 'var(--green-9)' },
];

export interface KanbanBoardProps {
  tasks: Task[];
  onTasksChange: () => void;
  onEditTask: (task: Task) => void;
  onCreateTask: (status: TaskStatus) => void;
}

export function KanbanBoard({ tasks, onTasksChange, onEditTask, onCreateTask }: KanbanBoardProps): React.ReactElement {
  const [dragOverCol, setDragOverCol] = useState<TaskStatus | null>(null);
  const [dragTaskId, setDragTaskId] = useState<number | null>(null);

  const tasksByStatus = (status: TaskStatus): Task[] =>
    tasks.filter((t) => t.status === status);

  const handleDragStart = (e: React.DragEvent, taskId: number): void => {
    setDragTaskId(taskId);
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('taskId', String(taskId));
  };

  const handleDragOver = (e: React.DragEvent, status: TaskStatus): void => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    setDragOverCol(status);
  };

  const handleDrop = async (e: React.DragEvent, status: TaskStatus): Promise<void> => {
    e.preventDefault();
    const taskId = Number(e.dataTransfer.getData('taskId'));
    setDragOverCol(null);
    setDragTaskId(null);
    if (!taskId) return;

    const colTasks = tasksByStatus(status);
    const newPosition = colTasks.length;
    await api.moveTask(taskId, status, newPosition).catch(console.error);
    onTasksChange();
  };

  const handleDelete = async (id: number): Promise<void> => {
    if (!confirm('Delete this task?')) return;
    await api.deleteTask(id).catch(console.error);
    onTasksChange();
  };

  return (
    <Flex gap="3" style={{ overflowX: 'auto', height: '100%', paddingBottom: 8 }}>
      {COLUMNS.map((col) => {
        const colTasks = tasksByStatus(col.status);
        const isDragOver = dragOverCol === col.status;

        return (
          <Box
            key={col.status}
            style={{
              minWidth: 260,
              width: 280,
              flexShrink: 0,
              display: 'flex',
              flexDirection: 'column',
              gap: 8,
            }}
          >
            {/* Column header */}
            <Flex
              align="center"
              gap="2"
              px="2"
              py="1"
              style={{
                borderRadius: 'var(--radius-2)',
                background: 'var(--gray-a2)',
              }}
            >
              <Box
                style={{
                  width: 10,
                  height: 10,
                  borderRadius: '50%',
                  background: col.color,
                  flexShrink: 0,
                }}
              />
              <Text size="2" weight="medium" style={{ flex: 1 }}>
                {col.label}
              </Text>
              <Badge size="1" variant="soft" color="gray">
                {colTasks.length}
              </Badge>
            </Flex>

            {/* Drop zone */}
            <ScrollArea
              style={{
                flex: 1,
                minHeight: 120,
                maxHeight: 'calc(100vh - 200px)',
              }}
            >
              <Flex
                direction="column"
                gap="2"
                p="2"
                style={{
                  minHeight: 80,
                  borderRadius: 'var(--radius-3)',
                  border: isDragOver ? '2px dashed var(--accent-8)' : '2px dashed transparent',
                  background: isDragOver ? 'var(--accent-a2)' : 'transparent',
                  transition: 'background 0.15s, border-color 0.15s',
                }}
                onDragOver={(e) => handleDragOver(e, col.status)}
                onDragLeave={() => setDragOverCol(null)}
                onDrop={(e) => handleDrop(e, col.status)}
              >
                {colTasks.map((task) => (
                  <TaskCard
                    key={task.id}
                    task={task}
                    onEdit={onEditTask}
                    onDelete={handleDelete}
                    onDragStart={handleDragStart}
                  />
                ))}
                {colTasks.length === 0 && !isDragOver && (
                  <Text size="1" color="gray" align="center" style={{ padding: '16px 0', opacity: 0.5 }}>
                    No tasks
                  </Text>
                )}
              </Flex>
            </ScrollArea>

            {/* Add task button */}
            <Button
              size="1"
              variant="ghost"
              color="gray"
              title={`Add task to ${col.label}`}
              onClick={() => onCreateTask(col.status)}
              style={{ width: '100%' }}
            >
              <Plus size={13} />
              Add task
            </Button>
          </Box>
        );
      })}
    </Flex>
  );
}

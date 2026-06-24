/**
 * TaskCard — displays a single task on the Kanban board.
 * Supports drag-and-drop by setting draggable attributes.
 * @module components/TaskCard
 */
import React from 'react';
import { Badge, Flex, Text, Box, IconButton } from '@radix-ui/themes';
import { PencilSimple, Trash } from '@phosphor-icons/react';
import type { Task } from '../../shared/types';

const PRIORITY_COLORS: Record<string, 'red' | 'orange' | 'blue'> = {
  high: 'red',
  medium: 'orange',
  low: 'blue',
};

export interface TaskCardProps {
  /** The task to display */
  task: Task;
  /** Called when the user clicks edit */
  onEdit: (task: Task) => void;
  /** Called when the user clicks delete */
  onDelete: (id: number) => void;
  /** Called on dragstart — passes the task id */
  onDragStart: (e: React.DragEvent, taskId: number) => void;
}

export function TaskCard({ task, onEdit, onDelete, onDragStart }: TaskCardProps): React.ReactElement {
  const labels = task.labels ? task.labels.split(',').map(l => l.trim()).filter(Boolean) : [];

  return (
    <Box
      draggable
      onDragStart={(e) => onDragStart(e, task.id)}
      style={{
        background: 'var(--color-panel-solid)',
        border: '1px solid var(--gray-a4)',
        borderRadius: 'var(--radius-3)',
        padding: '10px 12px',
        cursor: 'grab',
        userSelect: 'none',
        boxShadow: '0 1px 3px var(--gray-a3)',
      }}
    >
      <Flex direction="column" gap="2">
        <Flex justify="between" align="start" gap="1">
          <Text size="2" weight="medium" style={{ flex: 1, lineHeight: '1.4' }}>
            {task.title}
          </Text>
          <Flex gap="1" style={{ flexShrink: 0 }}>
            <IconButton
              size="1"
              variant="ghost"
              color="gray"
              title="Edit task"
              aria-label="Edit task"
              onClick={() => onEdit(task)}
            >
              <PencilSimple size={13} />
            </IconButton>
            <IconButton
              size="1"
              variant="ghost"
              color="red"
              title="Delete task"
              aria-label="Delete task"
              onClick={() => onDelete(task.id)}
            >
              <Trash size={13} />
            </IconButton>
          </Flex>
        </Flex>

        {task.description && (
          <Text size="1" color="gray" style={{ lineHeight: '1.4' }}>
            {task.description.length > 80 ? task.description.slice(0, 80) + '…' : task.description}
          </Text>
        )}

        <Flex gap="1" wrap="wrap" align="center">
          <Badge size="1" color={PRIORITY_COLORS[task.priority] ?? 'gray'} variant="soft">
            {task.priority}
          </Badge>
          {labels.map((label) => (
            <Badge key={label} size="1" variant="surface" color="gray">
              {label}
            </Badge>
          ))}
        </Flex>

        {task.assignee_name && (
          <Flex align="center" gap="1">
            <Box
              style={{
                width: 20,
                height: 20,
                borderRadius: '50%',
                background: task.assignee_color ?? 'var(--accent-9)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              }}
            >
              <Text size="1" style={{ color: 'white', fontWeight: 600, fontSize: 10 }}>
                {task.assignee_name[0].toUpperCase()}
              </Text>
            </Box>
            <Text size="1" color="gray">{task.assignee_name}</Text>
            {task.sprint_name && (
              <>
                <Text size="1" color="gray">·</Text>
                <Text size="1" color="gray">{task.sprint_name}</Text>
              </>
            )}
          </Flex>
        )}
      </Flex>
    </Box>
  );
}

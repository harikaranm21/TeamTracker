/**
 * SprintPanel — renamed to "Month" in UI. Manages monthly work periods.
 * Status is auto-derived from dates: active if current month, completed if past.
 * @module components/SprintPanel
 */
import React, { useState } from 'react';
import {
  Box, Flex, Text, Button, Badge, Dialog,
  TextField, IconButton
} from '@radix-ui/themes';
import { Plus, Trash, PencilSimple, CheckCircle } from '@phosphor-icons/react';
import type { Sprint, CreateSprintInput } from '../../shared/types';
import * as api from '../api';
import { useConfirm } from '../hooks/useConfirm';

export interface SprintPanelProps {
  sprints: Sprint[];
  isEditor: boolean;
  onSprintsChange: () => void;
}

/** Derive status — respects manual 'completed', auto-sets based on dates otherwise. */
function deriveStatus(sprint: Sprint): 'active' | 'completed' {
  // If manually marked completed, respect that
  if (sprint.status === 'completed') return 'completed';
  const today = new Date().toISOString().slice(0, 10);
  if (sprint.end_date < today) return 'completed';
  return 'active';
}

const STATUS_COLORS: Record<string, 'blue' | 'green'> = {
  active: 'blue',
  completed: 'green',
};

const STATUS_LABELS: Record<string, string> = {
  active: 'Active',
  completed: 'Completed',
};

export function SprintPanel({ sprints, isEditor, onSprintsChange }: SprintPanelProps): React.ReactElement {
  const { confirm, ConfirmDialog } = useConfirm();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editSprint, setEditSprint] = useState<Sprint | undefined>();
  const [name, setName] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const openCreate = (): void => {
    setEditSprint(undefined);
    setName('');
    // Default to current month
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, '0');
    const lastDay = new Date(y, now.getMonth() + 1, 0).getDate();
    setStartDate(`${y}-${m}-01`);
    setEndDate(`${y}-${m}-${lastDay}`);
    setError('');
    setDialogOpen(true);
  };

  const openEdit = (sprint: Sprint): void => {
    setEditSprint(sprint);
    setName(sprint.name);
    setStartDate(sprint.start_date);
    setEndDate(sprint.end_date);
    setError('');
    setDialogOpen(true);
  };

  const handleSave = async (): Promise<void> => {
    if (!name.trim() || !startDate || !endDate) {
      setError('All fields are required');
      return;
    }
    if (endDate < startDate) {
      setError('End date must be after start date');
      return;
    }
    setSaving(true);
    try {
      const status = deriveStatus({ ...editSprint, start_date: startDate, end_date: endDate, status: editSprint?.status ?? 'active' } as Sprint);
      const input: CreateSprintInput = {
        name: name.trim(),
        start_date: startDate,
        end_date: endDate,
        status,
      };
      if (editSprint) {
        await api.updateSprint(editSprint.id, input);
      } else {
        await api.createSprint(input);
      }
      onSprintsChange();
      setDialogOpen(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Save failed');
    } finally {
      setSaving(false);
    }
  };

  const handleMarkComplete = async (sprint: Sprint): Promise<void> => {
    await api.updateSprint(sprint.id, { status: 'completed' });
    onSprintsChange();
  };

  const handleDelete = async (id: number): Promise<void> => {
    const ok = await confirm({
      title: 'Delete month',
      description: 'Tasks assigned to this month will become unscheduled.',
      confirmLabel: 'Delete',
    });
    if (!ok) return;
    await api.deleteSprint(id).catch(console.error);
    onSprintsChange();
  };

  // Sort: active first, then completed by end date desc
  const sorted = [...sprints].sort((a, b) => {
    const sa = deriveStatus(a);
    const sb = deriveStatus(b);
    if (sa === 'active' && sb !== 'active') return -1;
    if (sb === 'active' && sa !== 'active') return 1;
    return b.end_date.localeCompare(a.end_date);
  });

  const formatDateRange = (start: string, end: string): string => {
    const s = new Date(start + 'T00:00:00');
    const e = new Date(end + 'T00:00:00');
    return `${s.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })} → ${e.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}`;
  };

  return (
    <Box>
      {ConfirmDialog}
      <Flex justify="between" align="center" mb="3">
        <Text size="4" weight="bold">Months</Text>
        {isEditor && (
          <Button size="2" title="Create month" onClick={openCreate}>
            <Plus size={15} /> New Month
          </Button>
        )}
      </Flex>

      <Flex direction="column" gap="2">
        {sorted.length === 0 && (
          <Text size="2" color="gray">No months yet. Create one to start planning.</Text>
        )}
        {sorted.map((sprint) => {
          const status = deriveStatus(sprint);
          return (
            <Box
              key={sprint.id}
              p="3"
              style={{
                background: 'var(--color-panel-solid)',
                border: status === 'active'
                  ? '1px solid var(--blue-a6)'
                  : '1px solid var(--gray-a4)',
                borderRadius: 'var(--radius-3)',
              }}
            >
              <Flex justify="between" align="center">
                <Flex direction="column" gap="1">
                  <Flex align="center" gap="2">
                    <Text size="3" weight="medium">{sprint.name}</Text>
                    <Badge size="1" color={STATUS_COLORS[status]} variant="soft">
                      {STATUS_LABELS[status]}
                    </Badge>
                  </Flex>
                  <Text size="1" color="gray">
                    {formatDateRange(sprint.start_date, sprint.end_date)}
                  </Text>
                </Flex>
                {isEditor && (
                  <Flex gap="1" align="center">
                    {status === 'active' && (
                      <Button
                        size="1"
                        variant="soft"
                        color="green"
                        title="Mark this month as completed"
                        onClick={() => handleMarkComplete(sprint)}
                      >
                        <CheckCircle size={13} /> Mark Done
                      </Button>
                    )}
                    <IconButton
                      size="1"
                      variant="ghost"
                      color="gray"
                      title="Edit month"
                      aria-label="Edit month"
                      onClick={() => openEdit(sprint)}
                    >
                      <PencilSimple size={14} />
                    </IconButton>
                    <IconButton
                      size="1"
                      variant="ghost"
                      color="red"
                      title="Delete month"
                      aria-label="Delete month"
                      onClick={() => handleDelete(sprint.id)}
                    >
                      <Trash size={14} />
                    </IconButton>
                  </Flex>
                )}
              </Flex>
            </Box>
          );
        })}
      </Flex>

      <Dialog.Root open={dialogOpen} onOpenChange={(o) => !o && setDialogOpen(false)}>
        <Dialog.Content style={{ maxWidth: 420 }}>
          <Dialog.Title>{editSprint ? 'Edit Month' : 'New Month'}</Dialog.Title>
          <Flex direction="column" gap="3" mt="3">
            <Box>
              <Text as="label" size="2" weight="medium" htmlFor="sprint-name">Name *</Text>
              <TextField.Root
                id="sprint-name"
                mt="1"
                placeholder="June 2026"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </Box>
            <Flex gap="3">
              <Box style={{ flex: 1 }}>
                <Text as="label" size="2" weight="medium" htmlFor="sprint-start">Start Date *</Text>
                <TextField.Root
                  id="sprint-start"
                  mt="1"
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                />
              </Box>
              <Box style={{ flex: 1 }}>
                <Text as="label" size="2" weight="medium" htmlFor="sprint-end">End Date *</Text>
                <TextField.Root
                  id="sprint-end"
                  mt="1"
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                />
              </Box>
            </Flex>
            <Text size="1" color="gray">
              Status is set automatically: Active if end date is in the future, Completed if past.
            </Text>
            {error && <Text size="2" color="red">{error}</Text>}
          </Flex>
          <Flex gap="3" mt="4" justify="end">
            <Dialog.Close>
              <Button variant="soft" color="gray">Cancel</Button>
            </Dialog.Close>
            <Button onClick={handleSave} loading={saving}>
              {editSprint ? 'Save' : 'Create Month'}
            </Button>
          </Flex>
        </Dialog.Content>
      </Dialog.Root>
    </Box>
  );
}

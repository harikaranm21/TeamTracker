/**
 * SprintPanel — manage sprints (create, edit, delete).
 * @module components/SprintPanel
 */
import React, { useState } from 'react';
import {
  Box, Flex, Text, Button, Badge, Dialog,
  TextField, Select, IconButton
} from '@radix-ui/themes';
import { Plus, Trash, PencilSimple } from '@phosphor-icons/react';
import type { Sprint, CreateSprintInput } from '../../shared/types';
import * as api from '../api';
import { useConfirm } from '../hooks/useConfirm';

export interface SprintPanelProps {
  sprints: Sprint[];
  isEditor: boolean;
  onSprintsChange: () => void;
}

const STATUS_COLORS: Record<string, 'gray' | 'blue' | 'green'> = {
  planning: 'gray',
  active: 'blue',
  completed: 'green',
};

export function SprintPanel({ sprints, isEditor, onSprintsChange }: SprintPanelProps): React.ReactElement {
  const { confirm, ConfirmDialog } = useConfirm();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editSprint, setEditSprint] = useState<Sprint | undefined>();
  const [name, setName] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [status, setStatus] = useState<Sprint['status']>('planning');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const openCreate = (): void => {
    setEditSprint(undefined);
    setName('');
    setStartDate('');
    setEndDate('');
    setStatus('planning');
    setError('');
    setDialogOpen(true);
  };

  const openEdit = (sprint: Sprint): void => {
    setEditSprint(sprint);
    setName(sprint.name);
    setStartDate(sprint.start_date);
    setEndDate(sprint.end_date);
    setStatus(sprint.status);
    setError('');
    setDialogOpen(true);
  };

  const handleSave = async (): Promise<void> => {
    if (!name.trim() || !startDate || !endDate) {
      setError('All fields are required');
      return;
    }
    setSaving(true);
    try {
      const input: CreateSprintInput = { name: name.trim(), start_date: startDate, end_date: endDate, status };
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

  const handleDelete = async (id: number): Promise<void> => {
    const ok = await confirm({
      title: 'Delete sprint',
      description: 'Tasks assigned to this sprint will become unscheduled.',
      confirmLabel: 'Delete',
    });
    if (!ok) return;
    await api.deleteSprint(id).catch(console.error);
    onSprintsChange();
  };

  return (
    <Box>
      {ConfirmDialog}
      <Flex justify="between" align="center" mb="3">
        <Text size="4" weight="bold">Sprints</Text>
        {isEditor && (
          <Button size="2" title="Create sprint" onClick={openCreate}>
            <Plus size={15} /> New Sprint
          </Button>
        )}
      </Flex>

      <Flex direction="column" gap="2">
        {sprints.length === 0 && (
          <Text size="2" color="gray">No sprints yet. Create one to start planning.</Text>
        )}
        {sprints.map((sprint) => (
          <Box
            key={sprint.id}
            p="3"
            style={{
              background: 'var(--color-panel-solid)',
              border: '1px solid var(--gray-a4)',
              borderRadius: 'var(--radius-3)',
            }}
          >
            <Flex justify="between" align="start">
              <Flex direction="column" gap="1">
                <Flex align="center" gap="2">
                  <Text size="3" weight="medium">{sprint.name}</Text>
                  <Badge size="1" color={STATUS_COLORS[sprint.status] ?? 'gray'} variant="soft">
                    {sprint.status}
                  </Badge>
                </Flex>
                <Text size="1" color="gray">
                  {sprint.start_date} → {sprint.end_date}
                </Text>
              </Flex>
              <Flex gap="1">
                {isEditor && (
                  <>
                    <IconButton
                      size="1"
                      variant="ghost"
                      color="gray"
                      title="Edit sprint"
                      aria-label="Edit sprint"
                      onClick={() => openEdit(sprint)}
                    >
                      <PencilSimple size={14} />
                    </IconButton>
                    <IconButton
                      size="1"
                      variant="ghost"
                      color="red"
                      title="Delete sprint"
                      aria-label="Delete sprint"
                      onClick={() => handleDelete(sprint.id)}
                    >
                      <Trash size={14} />
                    </IconButton>
                  </>
                )}
              </Flex>
            </Flex>
          </Box>
        ))}
      </Flex>

      <Dialog.Root open={dialogOpen} onOpenChange={(o) => !o && setDialogOpen(false)}>
        <Dialog.Content style={{ maxWidth: 420 }}>
          <Dialog.Title>{editSprint ? 'Edit Sprint' : 'New Sprint'}</Dialog.Title>
          <Flex direction="column" gap="3" mt="3">
            <Box>
              <Text as="label" size="2" weight="medium" htmlFor="sprint-name">Name *</Text>
              <TextField.Root
                id="sprint-name"
                mt="1"
                placeholder="Sprint 1"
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
            <Box>
              <Text as="label" size="2" weight="medium">Status</Text>
              <Select.Root value={status} onValueChange={(v) => setStatus(v as Sprint['status'])}>
                <Select.Trigger mt="1" style={{ width: '100%' }} />
                <Select.Content>
                  <Select.Item value="planning">Planning</Select.Item>
                  <Select.Item value="active">Active</Select.Item>
                  <Select.Item value="completed">Completed</Select.Item>
                </Select.Content>
              </Select.Root>
            </Box>
            {error && <Text size="2" color="red">{error}</Text>}
          </Flex>
          <Flex gap="3" mt="4" justify="end">
            <Dialog.Close>
              <Button variant="soft" color="gray" title="Cancel">Cancel</Button>
            </Dialog.Close>
            <Button title="Save sprint" onClick={handleSave} loading={saving}>
              {editSprint ? 'Save' : 'Create Sprint'}
            </Button>
          </Flex>
        </Dialog.Content>
      </Dialog.Root>
    </Box>
  );
}

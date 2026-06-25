/**
 * AdminPanel — manage users, approve pending registrations, data cleanup.
 * Only visible to admins.
 * @module components/AdminPanel
 */
import React, { useState, useEffect, useCallback } from 'react';
import {
  Box, Flex, Text, Button, Badge, Select, IconButton, Tabs
} from '@radix-ui/themes';
import { Trash, CheckCircle } from '@phosphor-icons/react';
import { DataCleanup } from './DataCleanup';
import * as api from '../api';
import type { AuthUser } from '../../shared/types';

const ROLE_COLORS: Record<string, 'orange' | 'blue' | 'purple' | 'gray'> = {
  pending: 'orange',
  editor: 'blue',
  admin: 'purple',
};

export function AdminPanel(): React.ReactElement {
  const [users, setUsers] = useState<AuthUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadUsers = useCallback(async (): Promise<void> => {
    try {
      const data = await api.fetchAllUsers();
      setUsers(data as AuthUser[]);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load users');
    }
  }, []);

  useEffect(() => {
    loadUsers().finally(() => setLoading(false));
  }, [loadUsers]);

  const handleRoleChange = async (id: number, role: string): Promise<void> => {
    try {
      await api.updateUserRole(id, role);
      await loadUsers();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to update role');
    }
  };

  const handleDelete = async (id: number, username: string): Promise<void> => {
    if (!confirm(`Remove user "${username}"?`)) return;
    try {
      await api.deleteUser(id);
      await loadUsers();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to delete user');
    }
  };

  const pendingCount = users.filter((u) => u.role === 'pending').length;

  return (
    <Box>
      <Text size="4" weight="bold" mb="3" style={{ display: 'block' }}>Admin</Text>
      <Tabs.Root defaultValue="users">
        <Tabs.List mb="4">
          <Tabs.Trigger value="users">
            Users {pendingCount > 0 && <Badge color="orange" size="1" ml="1">{pendingCount} pending</Badge>}
          </Tabs.Trigger>
          <Tabs.Trigger value="cleanup">Data Cleanup</Tabs.Trigger>
        </Tabs.List>

        <Tabs.Content value="users">
          {error && <Text size="2" color="red" mb="3" style={{ display: 'block' }}>{error}</Text>}
          {loading ? (
            <Text size="2" color="gray">Loading users…</Text>
          ) : users.length === 0 ? (
            <Text size="2" color="gray">No users found.</Text>
          ) : (
            <Flex direction="column" gap="2">
              {users.map((user) => (
                <Box
                  key={user.id}
                  p="3"
                  style={{
                    background: 'var(--color-panel-solid)',
                    border: user.role === 'pending'
                      ? '1px solid var(--orange-a6)'
                      : '1px solid var(--gray-a4)',
                    borderRadius: 'var(--radius-3)',
                  }}
                >
                  <Flex justify="between" align="center" gap="3">
                    <Flex direction="column" gap="1" style={{ flex: 1, minWidth: 0 }}>
                      <Flex align="center" gap="2">
                        <Text size="3" weight="medium">{user.username}</Text>
                        <Badge size="1" color={ROLE_COLORS[user.role] ?? 'gray'} variant="soft">
                          {user.role}
                        </Badge>
                      </Flex>
                      <Text size="1" color="gray" style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {user.email}
                      </Text>
                    </Flex>
                    <Flex align="center" gap="2" style={{ flexShrink: 0 }}>
                      {user.role === 'pending' && (
                        <Button size="1" color="green" variant="soft" title="Approve as editor"
                          onClick={() => handleRoleChange(user.id, 'editor')}>
                          <CheckCircle size={13} /> Approve
                        </Button>
                      )}
                      <Select.Root value={user.role} onValueChange={(role) => handleRoleChange(user.id, role)}>
                        <Select.Trigger size="1" style={{ minWidth: 90 }} />
                        <Select.Content>
                          <Select.Item value="pending">Pending</Select.Item>
                          <Select.Item value="editor">Editor</Select.Item>
                          <Select.Item value="admin">Admin</Select.Item>
                        </Select.Content>
                      </Select.Root>
                      <IconButton size="1" variant="ghost" color="red" title="Delete user"
                        aria-label="Delete user" onClick={() => handleDelete(user.id, user.username)}>
                        <Trash size={14} />
                      </IconButton>
                    </Flex>
                  </Flex>
                </Box>
              ))}
            </Flex>
          )}
        </Tabs.Content>

        <Tabs.Content value="cleanup">
          <DataCleanup />
        </Tabs.Content>
      </Tabs.Root>
    </Box>
  );
}

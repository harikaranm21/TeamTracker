/**
 * API client module — all HTTP calls to the TeamTracker backend.
 * @module client/api
 */
import type {
  Task, Member, Sprint,
  CreateTaskInput, UpdateTaskInput,
  CreateMemberInput, CreateSprintInput, UpdateSprintInput,
  DashboardStats, VelocityDataPoint, AssigneeDistribution, StatusDistribution
} from '../shared/types';

async function request<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: res.statusText }));
    throw new Error(err.error ?? 'Request failed');
  }
  if (res.status === 204) return undefined as T;
  return res.json();
}

// Tasks
export const fetchTasks = (): Promise<Task[]> => request('/api/tasks');
export const fetchTask = (id: number): Promise<Task> => request(`/api/tasks/${id}`);
export const createTask = (input: CreateTaskInput): Promise<Task> =>
  request('/api/tasks', { method: 'POST', body: JSON.stringify(input) });
export const updateTask = (id: number, input: UpdateTaskInput): Promise<Task> =>
  request(`/api/tasks/${id}`, { method: 'PATCH', body: JSON.stringify(input) });
export const moveTask = (id: number, status: string, position: number): Promise<Task> =>
  request(`/api/tasks/${id}/move`, { method: 'PATCH', body: JSON.stringify({ status, position }) });
export const deleteTask = (id: number): Promise<void> =>
  request(`/api/tasks/${id}`, { method: 'DELETE' });

// Members
export const fetchMembers = (): Promise<Member[]> => request('/api/members');
export const createMember = (input: CreateMemberInput): Promise<Member> =>
  request('/api/members', { method: 'POST', body: JSON.stringify(input) });
export const updateMember = (id: number, input: Partial<CreateMemberInput>): Promise<Member> =>
  request(`/api/members/${id}`, { method: 'PATCH', body: JSON.stringify(input) });
export const deleteMember = (id: number): Promise<void> =>
  request(`/api/members/${id}`, { method: 'DELETE' });

// Sprints
export const fetchSprints = (): Promise<Sprint[]> => request('/api/sprints');
export const createSprint = (input: CreateSprintInput): Promise<Sprint> =>
  request('/api/sprints', { method: 'POST', body: JSON.stringify(input) });
export const updateSprint = (id: number, input: UpdateSprintInput): Promise<Sprint> =>
  request(`/api/sprints/${id}`, { method: 'PATCH', body: JSON.stringify(input) });
export const deleteSprint = (id: number): Promise<void> =>
  request(`/api/sprints/${id}`, { method: 'DELETE' });

// Reports
export const fetchDashboardStats = (): Promise<DashboardStats> => request('/api/reports/stats');
export const fetchVelocity = (): Promise<VelocityDataPoint[]> => request('/api/reports/velocity');
export const fetchAssigneeDistribution = (): Promise<AssigneeDistribution[]> =>
  request('/api/reports/assignee-distribution');
export const fetchStatusDistribution = (): Promise<StatusDistribution[]> =>
  request('/api/reports/status-distribution');

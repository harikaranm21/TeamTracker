/**
 * Shared types for TeamTracker — used by both server and client.
 * @module shared/types
 */

export type TaskStatus = 'todo' | 'in_progress' | 'review' | 'done';
export type TaskPriority = 'high' | 'medium' | 'low';

export interface Member {
  id: number;
  name: string;
  email: string;
  avatar_color: string;
  created_at: string;
}

export interface Sprint {
  id: number;
  name: string;
  start_date: string;
  end_date: string;
  status: 'planning' | 'active' | 'completed';
  created_at: string;
}

export interface Task {
  id: number;
  title: string;
  description: string;
  status: TaskStatus;
  priority: TaskPriority;
  assignee_id: number | null;
  sprint_id: number | null;
  labels: string;
  position: number;
  created_at: string;
  updated_at: string;
  // Joined fields
  assignee_name?: string;
  assignee_color?: string;
  sprint_name?: string;
}

export interface CreateTaskInput {
  title: string;
  description?: string;
  status?: TaskStatus;
  priority?: TaskPriority;
  assignee_id?: number | null;
  sprint_id?: number | null;
  labels?: string;
}

export interface UpdateTaskInput extends Partial<CreateTaskInput> {
  position?: number;
}

export interface CreateMemberInput {
  name: string;
  email: string;
  avatar_color?: string;
}

export interface CreateSprintInput {
  name: string;
  start_date: string;
  end_date: string;
  status?: Sprint['status'];
}

export interface UpdateSprintInput extends Partial<CreateSprintInput> {}

// Reporting types
export interface VelocityDataPoint {
  sprint_name: string;
  completed: number;
  total: number;
}

export interface AssigneeDistribution {
  name: string;
  count: number;
  color: string;
}

export interface StatusDistribution {
  status: TaskStatus;
  count: number;
}

export interface DashboardStats {
  totalTasks: number;
  openTasks: number;
  completedTasks: number;
  inProgressTasks: number;
  totalMembers: number;
  activeSprints: number;
}

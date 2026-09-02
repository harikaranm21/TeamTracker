export interface ResolveDefaultAssigneeInput {
  selectedMemberId: number | null;
  taskAssigneeId?: number | null;
  currentUserMemberId?: number | null;
  viewerMode?: boolean;
}

export function resolveDefaultAssigneeId({
  selectedMemberId,
  taskAssigneeId,
  currentUserMemberId,
  viewerMode = false,
}: ResolveDefaultAssigneeInput): number | null {
  if (taskAssigneeId != null) return taskAssigneeId;
  if (selectedMemberId != null) return selectedMemberId;
  if (viewerMode && currentUserMemberId != null) return currentUserMemberId;
  return null;
}

export interface ResolveDefaultSprintInput {
  selectedSprintId: number | null;
  taskSprintId?: number | null;
  activeSprintId?: number | null;
}

export function resolveDefaultSprintId({
  selectedSprintId,
  taskSprintId,
  activeSprintId,
}: ResolveDefaultSprintInput): number | null {
  if (taskSprintId != null) return taskSprintId;
  if (selectedSprintId != null) return selectedSprintId;
  if (activeSprintId != null) return activeSprintId;
  return null;
}

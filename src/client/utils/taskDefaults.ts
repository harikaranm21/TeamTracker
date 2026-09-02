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

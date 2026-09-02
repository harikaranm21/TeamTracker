import { describe, expect, it } from 'vitest';
import {
  resolveDefaultAssigneeId,
  resolveDefaultSprintId,
} from './taskDefaults';

describe('resolveDefaultAssigneeId', () => {
  it('uses the currently selected person when creating a new task from a filtered member view', () => {
    expect(
      resolveDefaultAssigneeId({
        selectedMemberId: 7,
        taskAssigneeId: null,
      }),
    ).toBe(7);
  });

  it('keeps the task assignee when editing an existing task', () => {
    expect(
      resolveDefaultAssigneeId({
        selectedMemberId: 7,
        taskAssigneeId: 4,
      }),
    ).toBe(4);
  });

  it('uses the current user in viewer mode when no assignee is selected', () => {
    expect(
      resolveDefaultAssigneeId({
        selectedMemberId: null,
        taskAssigneeId: null,
        currentUserMemberId: 12,
        viewerMode: true,
      }),
    ).toBe(12);
  });
});

describe('resolveDefaultSprintId', () => {
  it('uses the active month as the default for new tasks', () => {
    expect(
      resolveDefaultSprintId({
        selectedSprintId: null,
        taskSprintId: null,
        activeSprintId: 22,
      }),
    ).toBe(22);
  });

  it('keeps the task month when editing an existing task', () => {
    expect(
      resolveDefaultSprintId({
        selectedSprintId: 7,
        taskSprintId: 4,
        activeSprintId: 22,
      }),
    ).toBe(4);
  });
});

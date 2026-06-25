/**
 * CalendarView — personal month + day view calendar.
 * Each user sees and manages only their own events.
 * @module components/CalendarView
 */
import React, { useState, useEffect, useCallback } from 'react';
import {
  Box, Flex, Text, Button, Badge, Dialog,
  TextField, TextArea, Select, IconButton
} from '@radix-ui/themes';
import {
  CaretLeft, CaretRight, Plus, Trash, PencilSimple, X
} from '@phosphor-icons/react';
import type { CalendarEvent, CreateCalendarEventInput, CalendarEventType } from '../../shared/types';
import * as api from '../api';
import { useConfirm } from '../hooks/useConfirm';

// ── Constants ─────────────────────────────────────────────────────────────────

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTHS = [
  'January','February','March','April','May','June',
  'July','August','September','October','November','December'
];

const EVENT_COLORS: Record<CalendarEventType, string> = {
  meeting: '#E5484D',
  task:    '#6E56CF',
  reminder:'#F76B15',
  other:   '#46A758',
};

const EVENT_TYPE_LABELS: Record<CalendarEventType, string> = {
  meeting:  'Meeting',
  task:     'Task',
  reminder: 'Reminder',
  other:    'Other',
};

const HOURS = Array.from({ length: 24 }, (_, i) =>
  `${String(i).padStart(2, '0')}:00`
);

// ── Helpers ───────────────────────────────────────────────────────────────────

function toDateStr(year: number, month: number, day: number): string {
  return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

function getDaysInMonth(year: number, month: number): number {
  return new Date(year, month, 0).getDate();
}

function getFirstDayOfWeek(year: number, month: number): number {
  return new Date(year, month - 1, 1).getDay();
}

function todayStr(): string {
  return new Date().toISOString().slice(0, 10);
}

// ── Event Dialog ──────────────────────────────────────────────────────────────

interface EventDialogProps {
  open: boolean;
  event?: CalendarEvent;
  defaultDate?: string;
  onSave: (input: CreateCalendarEventInput) => Promise<void>;
  onClose: () => void;
}

function EventDialog({ open, event, defaultDate, onSave, onClose }: EventDialogProps): React.ReactElement {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [eventType, setEventType] = useState<CalendarEventType>('task');
  const [date, setDate] = useState('');
  const [startTime, setStartTime] = useState('');
  const [endTime, setEndTime] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (open) {
      setTitle(event?.title ?? '');
      setDescription(event?.description ?? '');
      setEventType(event?.event_type ?? 'task');
      setDate(event?.date ?? defaultDate ?? todayStr());
      setStartTime(event?.start_time ?? '');
      setEndTime(event?.end_time ?? '');
      setError('');
    }
  }, [open, event, defaultDate]);

  const handleSave = async (): Promise<void> => {
    if (!title.trim()) { setError('Title is required'); return; }
    if (!date) { setError('Date is required'); return; }
    setSaving(true);
    try {
      await onSave({
        title: title.trim(),
        description,
        event_type: eventType,
        date,
        start_time: startTime || null,
        end_time: endTime || null,
        color: EVENT_COLORS[eventType],
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Save failed');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog.Root open={open} onOpenChange={(o) => !o && onClose()}>
      <Dialog.Content style={{ maxWidth: 460 }}>
        <Dialog.Title>{event ? 'Edit Event' : 'New Event'}</Dialog.Title>
        <Flex direction="column" gap="3" mt="3">
          <Box>
            <Text as="label" size="2" weight="medium" htmlFor="ev-title">Title *</Text>
            <TextField.Root
              id="ev-title" mt="1" placeholder="Event title"
              value={title} onChange={(e) => setTitle(e.target.value)}
            />
          </Box>

          <Box>
            <Text as="label" size="2" weight="medium" htmlFor="ev-desc">Description</Text>
            <TextArea
              id="ev-desc" mt="1" placeholder="Optional notes"
              value={description} onChange={(e) => setDescription(e.target.value)} rows={2}
            />
          </Box>

          <Flex gap="3">
            <Box style={{ flex: 1 }}>
              <Text as="label" size="2" weight="medium">Type</Text>
              <Select.Root value={eventType} onValueChange={(v) => setEventType(v as CalendarEventType)}>
                <Select.Trigger mt="1" style={{ width: '100%' }} />
                <Select.Content>
                  <Select.Item value="meeting">Meeting</Select.Item>
                  <Select.Item value="task">Task</Select.Item>
                  <Select.Item value="reminder">Reminder</Select.Item>
                  <Select.Item value="other">Other</Select.Item>
                </Select.Content>
              </Select.Root>
            </Box>
            <Box style={{ flex: 1 }}>
              <Text as="label" size="2" weight="medium" htmlFor="ev-date">Date *</Text>
              <TextField.Root
                id="ev-date" mt="1" type="date"
                value={date} onChange={(e) => setDate(e.target.value)}
              />
            </Box>
          </Flex>

          <Flex gap="3">
            <Box style={{ flex: 1 }}>
              <Text as="label" size="2" weight="medium" htmlFor="ev-start">Start Time</Text>
              <TextField.Root
                id="ev-start" mt="1" type="time"
                value={startTime} onChange={(e) => setStartTime(e.target.value)}
              />
            </Box>
            <Box style={{ flex: 1 }}>
              <Text as="label" size="2" weight="medium" htmlFor="ev-end">End Time</Text>
              <TextField.Root
                id="ev-end" mt="1" type="time"
                value={endTime} onChange={(e) => setEndTime(e.target.value)}
              />
            </Box>
          </Flex>

          {error && <Text size="2" color="red">{error}</Text>}
        </Flex>

        <Flex gap="3" mt="4" justify="end">
          <Dialog.Close>
            <Button variant="soft" color="gray" onClick={onClose}>Cancel</Button>
          </Dialog.Close>
          <Button onClick={handleSave} loading={saving}>
            {event ? 'Save Changes' : 'Add Event'}
          </Button>
        </Flex>
      </Dialog.Content>
    </Dialog.Root>
  );
}

// ── Day Panel (hourly view) ───────────────────────────────────────────────────

interface DayPanelProps {
  date: string;
  events: CalendarEvent[];
  onAdd: (date: string) => void;
  onEdit: (event: CalendarEvent) => void;
  onDelete: (id: number) => void;
  onClose: () => void;
}

function DayPanel({ date, events, onAdd, onEdit, onDelete, onClose }: DayPanelProps): React.ReactElement {
  const [d, m, y] = date.split('-').reverse().map(Number); // destructure reversed for display
  const displayDate = new Date(date + 'T00:00:00').toLocaleDateString(undefined, {
    weekday: 'long', year: 'numeric', month: 'long', day: 'numeric'
  });

  // Map events to their start hour for the grid
  const eventsByHour: Record<number, CalendarEvent[]> = {};
  const allDayEvents: CalendarEvent[] = [];
  events.forEach((ev) => {
    if (!ev.start_time) {
      allDayEvents.push(ev);
    } else {
      const hour = parseInt(ev.start_time.split(':')[0], 10);
      if (!eventsByHour[hour]) eventsByHour[hour] = [];
      eventsByHour[hour].push(ev);
    }
  });

  return (
    <Box
      style={{
        width: 340,
        flexShrink: 0,
        borderLeft: '1px solid var(--gray-a4)',
        display: 'flex',
        flexDirection: 'column',
        height: '100%',
        background: 'var(--color-panel-solid)',
      }}
    >
      {/* Header */}
      <Flex justify="between" align="center" px="3" py="2" style={{ borderBottom: '1px solid var(--gray-a4)' }}>
        <Text size="2" weight="medium">{displayDate}</Text>
        <Flex gap="1">
          <Button size="1" title="Add event" onClick={() => onAdd(date)}>
            <Plus size={13} /> Add
          </Button>
          <IconButton size="1" variant="ghost" color="gray" title="Close" onClick={onClose}>
            <X size={14} />
          </IconButton>
        </Flex>
      </Flex>

      {/* All-day events */}
      {allDayEvents.length > 0 && (
        <Box px="3" py="2" style={{ borderBottom: '1px solid var(--gray-a4)' }}>
          <Text size="1" color="gray" mb="1" style={{ display: 'block' }}>All day</Text>
          <Flex direction="column" gap="1">
            {allDayEvents.map((ev) => (
              <EventChip key={ev.id} event={ev} onEdit={onEdit} onDelete={onDelete} />
            ))}
          </Flex>
        </Box>
      )}

      {/* Hourly grid */}
      <Box style={{ flex: 1, overflowY: 'auto' }}>
        {HOURS.map((hourLabel, hour) => (
          <Flex
            key={hour}
            style={{
              borderBottom: '1px solid var(--gray-a3)',
              minHeight: 52,
            }}
          >
            <Text
              size="1"
              color="gray"
              style={{
                width: 44,
                flexShrink: 0,
                padding: '4px 6px',
                textAlign: 'right',
                lineHeight: '1',
              }}
            >
              {hourLabel}
            </Text>
            <Flex direction="column" gap="1" p="1" style={{ flex: 1 }}>
              {(eventsByHour[hour] ?? []).map((ev) => (
                <EventChip key={ev.id} event={ev} onEdit={onEdit} onDelete={onDelete} />
              ))}
            </Flex>
          </Flex>
        ))}
      </Box>
    </Box>
  );
}

interface EventChipProps {
  event: CalendarEvent;
  onEdit: (event: CalendarEvent) => void;
  onDelete: (id: number) => void;
}

function EventChip({ event, onEdit, onDelete }: EventChipProps): React.ReactElement {
  return (
    <Flex
      align="center"
      gap="1"
      px="2"
      py="1"
      style={{
        borderRadius: 'var(--radius-2)',
        background: event.color + '22',
        borderLeft: `3px solid ${event.color}`,
      }}
    >
      <Box style={{ flex: 1, minWidth: 0 }}>
        <Text size="1" weight="medium" style={{ display: 'block', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
          {event.title}
        </Text>
        {event.start_time && (
          <Text size="1" color="gray">
            {event.start_time}{event.end_time ? ` – ${event.end_time}` : ''}
          </Text>
        )}
      </Box>
      <Flex gap="1" style={{ flexShrink: 0 }}>
        <IconButton size="1" variant="ghost" color="gray" title="Edit" onClick={() => onEdit(event)}>
          <PencilSimple size={11} />
        </IconButton>
        <IconButton size="1" variant="ghost" color="red" title="Delete" onClick={() => onDelete(event.id)}>
          <Trash size={11} />
        </IconButton>
      </Flex>
    </Flex>
  );
}

// ── Main CalendarView ─────────────────────────────────────────────────────────

export function CalendarView(): React.ReactElement {
  const today = new Date();
  const [year, setYear] = useState(today.getFullYear());
  const [month, setMonth] = useState(today.getMonth() + 1); // 1-indexed
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [dayEvents, setDayEvents] = useState<CalendarEvent[]>([]);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState<CalendarEvent | undefined>();
  const [dialogDate, setDialogDate] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const { confirm, ConfirmDialog } = useConfirm();

  const loadMonth = useCallback(async (): Promise<void> => {
    try {
      const data = await api.fetchCalendarMonth(year, month);
      setEvents(data);
    } catch {
      setEvents([]);
    }
  }, [year, month]);

  useEffect(() => {
    setLoading(true);
    loadMonth().finally(() => setLoading(false));
  }, [loadMonth]);

  // When selected date changes, filter events for that day
  useEffect(() => {
    if (!selectedDate) return;
    setDayEvents(events.filter((e) => e.date === selectedDate));
  }, [selectedDate, events]);

  const prevMonth = (): void => {
    if (month === 1) { setYear(y => y - 1); setMonth(12); }
    else setMonth(m => m - 1);
    setSelectedDate(null);
  };

  const nextMonth = (): void => {
    if (month === 12) { setYear(y => y + 1); setMonth(1); }
    else setMonth(m => m + 1);
    setSelectedDate(null);
  };

  const openAdd = (date: string): void => {
    setEditingEvent(undefined);
    setDialogDate(date);
    setDialogOpen(true);
  };

  const openEdit = (event: CalendarEvent): void => {
    setEditingEvent(event);
    setDialogDate(event.date);
    setDialogOpen(true);
  };

  const handleSave = async (input: CreateCalendarEventInput): Promise<void> => {
    if (editingEvent) {
      const updated = await api.updateCalendarEvent(editingEvent.id, input);
      setEvents(prev => prev.map(e => e.id === updated.id ? updated : e));
    } else {
      const created = await api.createCalendarEvent(input);
      setEvents(prev => [...prev, created]);
    }
  };

  const handleDelete = async (id: number): Promise<void> => {
    const ok = await confirm({
      title: 'Delete event',
      description: 'This event will be permanently deleted.',
      confirmLabel: 'Delete',
    });
    if (!ok) return;
    await api.deleteCalendarEvent(id);
    setEvents(prev => prev.filter(e => e.id !== id));
  };

  // Build calendar grid
  const daysInMonth = getDaysInMonth(year, month);
  const firstDow = getFirstDayOfWeek(year, month);
  const cells: (number | null)[] = [
    ...Array(firstDow).fill(null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
  ];
  // Pad to full weeks
  while (cells.length % 7 !== 0) cells.push(null);

  const eventsByDay: Record<string, CalendarEvent[]> = {};
  events.forEach((ev) => {
    if (!eventsByDay[ev.date]) eventsByDay[ev.date] = [];
    eventsByDay[ev.date].push(ev);
  });

  const today2 = todayStr();

  return (
    <Flex style={{ height: '100%', overflow: 'hidden' }} direction="column">
      {ConfirmDialog}

      {/* Header */}
      <Flex justify="between" align="center" mb="3">
        <Text size="5" weight="bold">My Calendar</Text>
        <Flex align="center" gap="2">
          <IconButton variant="ghost" color="gray" title="Previous month" onClick={prevMonth}>
            <CaretLeft size={16} />
          </IconButton>
          <Text size="3" weight="medium" style={{ minWidth: 160, textAlign: 'center' }}>
            {MONTHS[month - 1]} {year}
          </Text>
          <IconButton variant="ghost" color="gray" title="Next month" onClick={nextMonth}>
            <CaretRight size={16} />
          </IconButton>
          <Button
            size="2"
            variant="soft"
            title="Go to today"
            onClick={() => {
              setYear(today.getFullYear());
              setMonth(today.getMonth() + 1);
              setSelectedDate(today2);
            }}
          >
            Today
          </Button>
        </Flex>
      </Flex>

      <Flex style={{ flex: 1, overflow: 'hidden', gap: 0 }}>
        {/* Month grid */}
        <Box style={{ flex: 1, overflow: 'auto' }}>
          {/* Day headers */}
          <Flex mb="1">
            {DAYS.map((d) => (
              <Box key={d} style={{ flex: 1, textAlign: 'center' }}>
                <Text size="1" color="gray" weight="medium">{d}</Text>
              </Box>
            ))}
          </Flex>

          {/* Weeks */}
          {Array.from({ length: cells.length / 7 }, (_, week) => (
            <Flex key={week} style={{ marginBottom: 2 }}>
              {cells.slice(week * 7, week * 7 + 7).map((day, i) => {
                if (!day) {
                  return <Box key={i} style={{ flex: 1, minHeight: 80 }} />;
                }
                const dateStr = toDateStr(year, month, day);
                const dayEvs = eventsByDay[dateStr] ?? [];
                const isToday = dateStr === today2;
                const isSelected = dateStr === selectedDate;

                return (
                  <Box
                    key={i}
                    onClick={() => setSelectedDate(dateStr)}
                    style={{
                      flex: 1,
                      minHeight: 80,
                      border: isSelected
                        ? '2px solid var(--accent-8)'
                        : '1px solid var(--gray-a3)',
                      borderRadius: 'var(--radius-2)',
                      padding: '4px 6px',
                      cursor: 'pointer',
                      background: isSelected ? 'var(--accent-a2)' : 'var(--color-panel-solid)',
                      transition: 'background 0.1s',
                      marginRight: 2,
                    }}
                  >
                    <Flex justify="between" align="center" mb="1">
                      <Box
                        style={{
                          width: 24,
                          height: 24,
                          borderRadius: '50%',
                          background: isToday ? 'var(--accent-9)' : 'transparent',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}
                      >
                        <Text
                          size="1"
                          weight={isToday ? 'bold' : 'regular'}
                          style={{ color: isToday ? 'white' : 'inherit' }}
                        >
                          {day}
                        </Text>
                      </Box>
                      {dayEvs.length > 0 && (
                        <Badge size="1" variant="soft" color="gray">{dayEvs.length}</Badge>
                      )}
                    </Flex>

                    {/* Show up to 2 event chips */}
                    <Flex direction="column" gap="1">
                      {dayEvs.slice(0, 2).map((ev) => (
                        <Box
                          key={ev.id}
                          style={{
                            background: ev.color + '22',
                            borderLeft: `2px solid ${ev.color}`,
                            borderRadius: 2,
                            padding: '1px 4px',
                            overflow: 'hidden',
                          }}
                        >
                          <Text size="1" style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', display: 'block' }}>
                            {ev.start_time ? `${ev.start_time} ` : ''}{ev.title}
                          </Text>
                        </Box>
                      ))}
                      {dayEvs.length > 2 && (
                        <Text size="1" color="gray">+{dayEvs.length - 2} more</Text>
                      )}
                    </Flex>
                  </Box>
                );
              })}
            </Flex>
          ))}
        </Box>

        {/* Day panel — shown when a date is selected */}
        {selectedDate && (
          <DayPanel
            date={selectedDate}
            events={dayEvents}
            onAdd={openAdd}
            onEdit={openEdit}
            onDelete={handleDelete}
            onClose={() => setSelectedDate(null)}
          />
        )}
      </Flex>

      {/* Event dialog */}
      <EventDialog
        open={dialogOpen}
        event={editingEvent}
        defaultDate={dialogDate}
        onSave={handleSave}
        onClose={() => setDialogOpen(false)}
      />
    </Flex>
  );
}

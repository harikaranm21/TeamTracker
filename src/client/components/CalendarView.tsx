/**
 * CalendarView — spreadsheet-style 14-day × 24-hour personal calendar.
 * Rows = dates, Columns = hours (00–23).
 * Click-drag to select a span → dialog opens pre-filled.
 * Sleep button per row fills night hours automatically.
 * @module components/CalendarView
 */
import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  Box, Flex, Text, Button, Dialog,
  TextField, TextArea, Select, IconButton, Tooltip
} from '@radix-ui/themes';
import { CaretLeft, CaretRight, Moon, Plus, Trash, PencilSimple } from '@phosphor-icons/react';
import type { CalendarEvent, CreateCalendarEventInput, CalendarEventType } from '../../shared/types';
import * as api from '../api';
import { useConfirm } from '../hooks/useConfirm';

// ── Constants ─────────────────────────────────────────────────────────────────

const HOURS = Array.from({ length: 24 }, (_, i) => i); // 0..23
const DAYS_TO_SHOW = 14;
const CELL_WIDTH = 52;  // px per hour cell
const ROW_LABEL_WIDTH = 90; // px for date label column

const EVENT_COLORS: Record<CalendarEventType, string> = {
  meeting:  '#E5484D',
  task:     '#6E56CF',
  reminder: '#F76B15',
  other:    '#46A758',
};

const SLEEP_COLOR = '#3B82F6';

const EVENT_TYPE_LABELS: Record<CalendarEventType, string> = {
  meeting: 'Meeting', task: 'Task', reminder: 'Reminder', other: 'Other',
};

// ── Helpers ───────────────────────────────────────────────────────────────────

function addDays(base: Date, n: number): Date {
  const d = new Date(base);
  d.setDate(d.getDate() + n);
  return d;
}

function toDateStr(d: Date): string {
  return d.toISOString().slice(0, 10);
}

function todayStr(): string { return toDateStr(new Date()); }

function pad2(n: number): string { return String(n).padStart(2, '0'); }
function toTimeStr(h: number): string { return `${pad2(h)}:00`; }

function formatRowLabel(dateStr: string): { day: string; date: string; isToday: boolean; isWeekend: boolean } {
  const d = new Date(dateStr + 'T00:00:00');
  const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  return {
    day: days[d.getDay()],
    date: `${d.getDate()} ${d.toLocaleString('default', { month: 'short' })}`,
    isToday: dateStr === todayStr(),
    isWeekend: d.getDay() === 0 || d.getDay() === 6,
  };
}

/** Returns the start hour (int) and span (int) from start_time / end_time strings. */
function getSpan(ev: CalendarEvent): { startH: number; span: number } {
  if (!ev.start_time) return { startH: 0, span: 1 };
  const startH = parseInt(ev.start_time.split(':')[0], 10);
  if (!ev.end_time) return { startH, span: 1 };
  const endH = parseInt(ev.end_time.split(':')[0], 10);
  const span = Math.max(1, endH - startH);
  return { startH, span };
}

// ── Event Dialog ──────────────────────────────────────────────────────────────

interface EventDialogProps {
  open: boolean;
  event?: CalendarEvent;
  defaultDate?: string;
  defaultStart?: number;
  defaultEnd?: number;
  onSave: (input: CreateCalendarEventInput) => Promise<void>;
  onClose: () => void;
}

function EventDialog({ open, event, defaultDate, defaultStart, defaultEnd, onSave, onClose }: EventDialogProps): React.ReactElement {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [eventType, setEventType] = useState<CalendarEventType>('task');
  const [date, setDate] = useState('');
  const [startH, setStartH] = useState(9);
  const [endH, setEndH] = useState(10);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (open) {
      setTitle(event?.title ?? '');
      setDescription(event?.description ?? '');
      setEventType(event?.event_type ?? 'task');
      setDate(event?.date ?? defaultDate ?? todayStr());
      const sh = event?.start_time ? parseInt(event.start_time, 10) : (defaultStart ?? 9);
      const eh = event?.end_time   ? parseInt(event.end_time,   10) : (defaultEnd   ?? sh + 1);
      setStartH(sh);
      setEndH(Math.max(sh + 1, eh));
      setError('');
    }
  }, [open, event, defaultDate, defaultStart, defaultEnd]);

  const handleSave = async (): Promise<void> => {
    if (!title.trim()) { setError('Title is required'); return; }
    setSaving(true);
    try {
      await onSave({
        title: title.trim(), description,
        event_type: eventType, date,
        start_time: toTimeStr(startH),
        end_time: toTimeStr(endH),
        color: EVENT_COLORS[eventType],
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Save failed');
    } finally { setSaving(false); }
  };

  const hourOpts = HOURS.map(h => ({ value: h, label: toTimeStr(h) }));

  return (
    <Dialog.Root open={open} onOpenChange={o => !o && onClose()}>
      <Dialog.Content style={{ maxWidth: 440 }}>
        <Dialog.Title>{event ? 'Edit Event' : 'New Event'}</Dialog.Title>
        <Flex direction="column" gap="3" mt="3">
          <Box>
            <Text as="label" size="2" weight="medium" htmlFor="ev-title">Title *</Text>
            <TextField.Root id="ev-title" mt="1" placeholder="Event title"
              value={title} onChange={e => setTitle(e.target.value)} />
          </Box>
          <Box>
            <Text as="label" size="2" weight="medium" htmlFor="ev-desc">Description</Text>
            <TextArea id="ev-desc" mt="1" placeholder="Notes" value={description}
              onChange={e => setDescription(e.target.value)} rows={2} />
          </Box>
          <Flex gap="3">
            <Box style={{ flex: 1 }}>
              <Text as="label" size="2" weight="medium">Type</Text>
              <Select.Root value={eventType} onValueChange={v => setEventType(v as CalendarEventType)}>
                <Select.Trigger mt="1" style={{ width: '100%' }} />
                <Select.Content>
                  {(Object.keys(EVENT_TYPE_LABELS) as CalendarEventType[]).map(t => (
                    <Select.Item key={t} value={t}>{EVENT_TYPE_LABELS[t]}</Select.Item>
                  ))}
                </Select.Content>
              </Select.Root>
            </Box>
            <Box style={{ flex: 1 }}>
              <Text as="label" size="2" weight="medium" htmlFor="ev-date">Date</Text>
              <TextField.Root id="ev-date" mt="1" type="date" value={date}
                onChange={e => setDate(e.target.value)} />
            </Box>
          </Flex>
          <Flex gap="3">
            <Box style={{ flex: 1 }}>
              <Text as="label" size="2" weight="medium">Start hour</Text>
              <Select.Root value={String(startH)} onValueChange={v => { const h = Number(v); setStartH(h); if (endH <= h) setEndH(h + 1); }}>
                <Select.Trigger mt="1" style={{ width: '100%' }} />
                <Select.Content>
                  {hourOpts.map(o => <Select.Item key={o.value} value={String(o.value)}>{o.label}</Select.Item>)}
                </Select.Content>
              </Select.Root>
            </Box>
            <Box style={{ flex: 1 }}>
              <Text as="label" size="2" weight="medium">End hour</Text>
              <Select.Root value={String(endH)} onValueChange={v => setEndH(Number(v))}>
                <Select.Trigger mt="1" style={{ width: '100%' }} />
                <Select.Content>
                  {hourOpts.filter(o => o.value > startH).map(o => (
                    <Select.Item key={o.value} value={String(o.value)}>{o.label}</Select.Item>
                  ))}
                </Select.Content>
              </Select.Root>
            </Box>
          </Flex>
          <Text size="1" color="gray">
            Duration: {endH - startH} hour{endH - startH !== 1 ? 's' : ''} ({toTimeStr(startH)} – {toTimeStr(endH)})
          </Text>
          {error && <Text size="2" color="red">{error}</Text>}
        </Flex>
        <Flex gap="3" mt="4" justify="end">
          <Dialog.Close><Button variant="soft" color="gray" onClick={onClose}>Cancel</Button></Dialog.Close>
          <Button onClick={handleSave} loading={saving}>{event ? 'Save Changes' : 'Add Event'}</Button>
        </Flex>
      </Dialog.Content>
    </Dialog.Root>
  );
}

// ── Grid Row ──────────────────────────────────────────────────────────────────

interface GridRowProps {
  dateStr: string;
  events: CalendarEvent[];
  onCellClick: (date: string, hour: number) => void;
  onDragSelect: (date: string, startH: number, endH: number) => void;
  onEdit: (event: CalendarEvent) => void;
  onDelete: (id: number) => void;
  onSleep: (date: string) => void;
}

function GridRow({ dateStr, events, onCellClick, onDragSelect, onEdit, onDelete, onSleep }: GridRowProps): React.ReactElement {
  const label = formatRowLabel(dateStr);
  const dragStart = useRef<number | null>(null);
  const [dragEnd, setDragEnd] = useState<number | null>(null);

  // Build a map: hour → event that starts here (and its span)
  // Also track which hours are "occupied" by a spanning event
  const occupied: Record<number, { ev: CalendarEvent; isStart: boolean }> = {};
  events.forEach(ev => {
    const { startH, span } = getSpan(ev);
    for (let h = startH; h < Math.min(startH + span, 24); h++) {
      occupied[h] = { ev, isStart: h === startH };
    }
  });

  const isDragging = dragStart.current !== null;
  const dragMin = dragStart.current !== null && dragEnd !== null ? Math.min(dragStart.current, dragEnd) : null;
  const dragMax = dragStart.current !== null && dragEnd !== null ? Math.max(dragStart.current, dragEnd) : null;

  const handleMouseDown = (h: number): void => {
    if (occupied[h]) return; // don't drag over existing
    dragStart.current = h;
    setDragEnd(h);
  };

  const handleMouseEnter = (h: number): void => {
    if (dragStart.current === null) return;
    setDragEnd(h);
  };

  const handleMouseUp = (h: number): void => {
    if (dragStart.current === null) return;
    const sh = Math.min(dragStart.current, h);
    const eh = Math.max(dragStart.current, h) + 1;
    dragStart.current = null;
    setDragEnd(null);
    if (eh - sh < 1) { onCellClick(dateStr, sh); return; }
    onDragSelect(dateStr, sh, eh);
  };

  const cells: React.ReactElement[] = [];
  let h = 0;
  while (h < 24) {
    const slot = occupied[h];
    if (slot?.isStart) {
      const { ev } = slot;
      const { startH, span } = getSpan(ev);
      const isSleep = ev.event_type === 'other' && ev.title === 'Sleep';
      cells.push(
        <Flex
          key={h}
          align="center"
          gap="1"
          style={{
            width: CELL_WIDTH * span - 2,
            minWidth: CELL_WIDTH * span - 2,
            height: 36,
            borderRadius: 'var(--radius-2)',
            background: (isSleep ? SLEEP_COLOR : ev.color) + '28',
            borderLeft: `3px solid ${isSleep ? SLEEP_COLOR : ev.color}`,
            padding: '2px 6px',
            overflow: 'hidden',
            flexShrink: 0,
            cursor: 'pointer',
            marginRight: 2,
          }}
          onClick={() => onEdit(ev)}
        >
          {isSleep ? <Moon size={11} style={{ color: SLEEP_COLOR, flexShrink: 0 }} /> : null}
          <Text size="1" style={{
            flex: 1, overflow: 'hidden', textOverflow: 'ellipsis',
            whiteSpace: 'nowrap', color: isSleep ? SLEEP_COLOR : ev.color, fontWeight: 500,
          }}>
            {ev.title}
          </Text>
          <IconButton size="1" variant="ghost" color="red"
            style={{ flexShrink: 0, opacity: 0.6 }}
            onClick={e => { e.stopPropagation(); onDelete(ev.id); }}
            title="Delete"
          >
            <Trash size={9} />
          </IconButton>
        </Flex>
      );
      h += span;
    } else if (slot && !slot.isStart) {
      // middle of a span — skip, already rendered
      h++;
    } else {
      const inDrag = dragMin !== null && dragMax !== null && h >= dragMin && h <= dragMax;
      cells.push(
        <Box
          key={h}
          style={{
            width: CELL_WIDTH - 2,
            minWidth: CELL_WIDTH - 2,
            height: 36,
            borderRadius: 'var(--radius-1)',
            background: inDrag ? 'var(--accent-a4)' : 'transparent',
            border: inDrag ? '1px dashed var(--accent-8)' : '1px solid transparent',
            cursor: 'crosshair',
            flexShrink: 0,
            marginRight: 2,
            transition: 'background 0.08s',
          }}
          onMouseDown={() => handleMouseDown(h)}
          onMouseEnter={() => handleMouseEnter(h)}
          onMouseUp={() => handleMouseUp(h)}
          onClick={() => { if (!isDragging) onCellClick(dateStr, h); }}
        />
      );
      h++;
    }
  }

  return (
    <Flex
      align="center"
      style={{
        borderBottom: '1px solid var(--gray-a3)',
        background: label.isWeekend ? 'var(--gray-a1)' : 'transparent',
        minHeight: 44,
      }}
      onMouseLeave={() => { if (dragStart.current !== null) { dragStart.current = null; setDragEnd(null); } }}
    >
      {/* Date label */}
      <Box style={{
        width: ROW_LABEL_WIDTH, minWidth: ROW_LABEL_WIDTH, flexShrink: 0,
        padding: '4px 8px', borderRight: '1px solid var(--gray-a4)',
      }}>
        <Flex align="center" justify="between">
          <Box>
            <Text size="1" weight={label.isToday ? 'bold' : 'regular'}
              style={{ color: label.isToday ? 'var(--accent-9)' : label.isWeekend ? 'var(--red-10)' : 'inherit', display: 'block' }}>
              {label.day}
            </Text>
            <Text size="1" color="gray">{label.date}</Text>
          </Box>
          <Tooltip content="Add sleep block">
            <IconButton size="1" variant="ghost" color="blue" title="Sleep"
              onClick={() => onSleep(dateStr)}>
              <Moon size={13} />
            </IconButton>
          </Tooltip>
        </Flex>
      </Box>

      {/* Hour cells */}
      <Flex align="center" style={{ overflowX: 'visible', flex: 1, padding: '4px 2px', gap: 0 }}>
        {cells}
      </Flex>
    </Flex>
  );
}

// ── Main CalendarView ─────────────────────────────────────────────────────────

export function CalendarView(): React.ReactElement {
  // startDate = first day of the current 14-day window
  const [startDate, setStartDate] = useState<Date>(() => {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    return d;
  });

  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState<CalendarEvent | undefined>();
  const [dialogDate, setDialogDate] = useState('');
  const [dialogStartH, setDialogStartH] = useState(9);
  const [dialogEndH, setDialogEndH] = useState(10);
  const { confirm, ConfirmDialog } = useConfirm();

  // The 14 date strings in this window
  const dates = Array.from({ length: DAYS_TO_SHOW }, (_, i) => toDateStr(addDays(startDate, i)));

  const loadEvents = useCallback(async (): Promise<void> => {
    try {
      // Load both months that might appear in a 14-day window
      const months = [...new Set(dates.map(d => d.slice(0, 7)))];
      const results = await Promise.all(
        months.map(ym => {
          const [y, m] = ym.split('-').map(Number);
          return api.fetchCalendarMonth(y, m);
        })
      );
      const all = results.flat();
      // Deduplicate by id
      const seen = new Set<number>();
      setEvents(all.filter(e => { if (seen.has(e.id)) return false; seen.add(e.id); return true; }));
    } catch { setEvents([]); }
  }, [startDate]);

  useEffect(() => {
    setLoading(true);
    loadEvents().finally(() => setLoading(false));
  }, [loadEvents]);

  const prevWindow = () => setStartDate(d => addDays(d, -DAYS_TO_SHOW));
  const nextWindow = () => setStartDate(d => addDays(d, DAYS_TO_SHOW));
  const goToday = () => { const d = new Date(); d.setHours(0,0,0,0); setStartDate(d); };

  const openAdd = (date: string, startH = 9, endH = 10) => {
    setEditingEvent(undefined);
    setDialogDate(date);
    setDialogStartH(startH);
    setDialogEndH(endH);
    setDialogOpen(true);
  };

  const openEdit = (ev: CalendarEvent) => {
    setEditingEvent(ev);
    setDialogDate(ev.date);
    const { startH, span } = getSpan(ev);
    setDialogStartH(startH);
    setDialogEndH(startH + span);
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
    const ok = await confirm({ title: 'Delete event', description: 'This event will be permanently deleted.', confirmLabel: 'Delete' });
    if (!ok) return;
    await api.deleteCalendarEvent(id);
    setEvents(prev => prev.filter(e => e.id !== id));
  };

  const handleSleep = async (date: string): Promise<void> => {
    // Sleep block: 22:00 tonight → 06:00 next day — we add it as 22:00–24:00 on this date
    // and 00:00–06:00 on the next date, since SQLite events are single-day
    const alreadyHas = events.some(e => e.date === date && e.title === 'Sleep');
    if (alreadyHas) return;
    const sleepInput: CreateCalendarEventInput = {
      title: 'Sleep', description: 'Sleep block', event_type: 'other',
      date, start_time: '22:00', end_time: '24:00', color: SLEEP_COLOR,
    };
    const nextDate = toDateStr(addDays(new Date(date + 'T00:00:00'), 1));
    const morningInput: CreateCalendarEventInput = {
      title: 'Sleep', description: 'Sleep block', event_type: 'other',
      date: nextDate, start_time: '00:00', end_time: '06:00', color: SLEEP_COLOR,
    };
    const [ev1, ev2] = await Promise.all([
      api.createCalendarEvent(sleepInput),
      api.createCalendarEvent(morningInput),
    ]);
    setEvents(prev => [...prev, ev1, ev2]);
  };

  const eventsForDate = (d: string) => events.filter(e => e.date === d);

  const windowLabel = `${new Date(dates[0] + 'T00:00:00').toLocaleDateString(undefined, { month: 'short', day: 'numeric' })} – ${new Date(dates[dates.length - 1] + 'T00:00:00').toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}`;

  return (
    <Flex direction="column" style={{ height: '100%', overflow: 'hidden' }}>
      {ConfirmDialog}

      {/* Header */}
      <Flex justify="between" align="center" mb="3" style={{ flexShrink: 0 }}>
        <Text size="5" weight="bold">My Calendar</Text>
        <Flex align="center" gap="2">
          <IconButton variant="ghost" color="gray" title="Previous 2 weeks" onClick={prevWindow}><CaretLeft size={16} /></IconButton>
          <Text size="2" weight="medium" style={{ minWidth: 220, textAlign: 'center' }}>{windowLabel}</Text>
          <IconButton variant="ghost" color="gray" title="Next 2 weeks" onClick={nextWindow}><CaretRight size={16} /></IconButton>
          <Button size="2" variant="soft" onClick={goToday}>Today</Button>
          <Button size="2" onClick={() => openAdd(todayStr())}><Plus size={14} /> Add Event</Button>
        </Flex>
      </Flex>

      {/* Legend */}
      <Flex gap="3" mb="2" style={{ flexShrink: 0 }}>
        {(Object.entries(EVENT_TYPE_LABELS) as [CalendarEventType, string][]).map(([type, label]) => (
          <Flex key={type} align="center" gap="1">
            <Box style={{ width: 10, height: 10, borderRadius: 2, background: EVENT_COLORS[type] }} />
            <Text size="1" color="gray">{label}</Text>
          </Flex>
        ))}
        <Flex align="center" gap="1">
          <Moon size={10} style={{ color: SLEEP_COLOR }} />
          <Text size="1" color="gray">Sleep</Text>
        </Flex>
        <Text size="1" color="gray" style={{ marginLeft: 'auto' }}>
          Click a cell to add · Drag across hours to span · 🌙 = sleep shortcut
        </Text>
      </Flex>

      {/* Scrollable grid */}
      <Box style={{ flex: 1, overflowY: 'auto', overflowX: 'auto', border: '1px solid var(--gray-a4)', borderRadius: 'var(--radius-3)' }}>
        {/* Hour header */}
        <Flex style={{
          position: 'sticky', top: 0, zIndex: 10,
          background: 'var(--color-panel-solid)',
          borderBottom: '2px solid var(--gray-a4)',
        }}>
          <Box style={{ width: ROW_LABEL_WIDTH, minWidth: ROW_LABEL_WIDTH, flexShrink: 0, borderRight: '1px solid var(--gray-a4)' }} />
          <Flex style={{ padding: '4px 2px' }}>
            {HOURS.map(h => (
              <Box key={h} style={{ width: CELL_WIDTH, minWidth: CELL_WIDTH, textAlign: 'center', flexShrink: 0, marginRight: 2 }}>
                <Text size="1" color="gray">{pad2(h)}</Text>
              </Box>
            ))}
          </Flex>
        </Flex>

        {/* Rows */}
        {loading ? (
          <Flex align="center" justify="center" style={{ height: 200 }}>
            <Text color="gray">Loading…</Text>
          </Flex>
        ) : (
          dates.map(d => (
            <GridRow
              key={d}
              dateStr={d}
              events={eventsForDate(d)}
              onCellClick={(date, hour) => openAdd(date, hour, hour + 1)}
              onDragSelect={(date, sh, eh) => openAdd(date, sh, eh)}
              onEdit={openEdit}
              onDelete={handleDelete}
              onSleep={handleSleep}
            />
          ))
        )}
      </Box>

      <EventDialog
        open={dialogOpen}
        event={editingEvent}
        defaultDate={dialogDate}
        defaultStart={dialogStartH}
        defaultEnd={dialogEndH}
        onSave={handleSave}
        onClose={() => setDialogOpen(false)}
      />
    </Flex>
  );
}

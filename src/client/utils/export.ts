/**
 * Excel export utility for monthly calendar + tasks.
 * @module utils/export
 */
import * as XLSX from 'xlsx';
import type { CalendarEvent } from '../../shared/types';

function to12h(h: number): string {
  if (h === 0) return '12am';
  if (h === 12) return '12pm';
  return h < 12 ? `${h}am` : `${h - 12}pm`;
}

function formatTime(t: string | null | undefined): string {
  if (!t) return '';
  const h = parseInt(t, 10);
  return to12h(h);
}

/**
 * Exports the calendar events for a given month as an Excel file.
 * Sheet 1: Calendar grid (dates × hours)
 * Sheet 2: Raw event list
 */
export function exportCalendarToExcel(
  events: CalendarEvent[],
  year: number,
  month: number,
  username: string
): void {
  const MONTHS = ['January','February','March','April','May','June',
    'July','August','September','October','November','December'];
  const monthName = MONTHS[month - 1];

  const wb = XLSX.utils.book_new();

  // ── Sheet 1: Daily schedule grid ──────────────────────────────────────────
  const daysInMonth = new Date(year, month, 0).getDate();
  const dates = Array.from({ length: daysInMonth }, (_, i) => {
    const d = i + 1;
    return `${year}-${String(month).padStart(2,'0')}-${String(d).padStart(2,'0')}`;
  });

  const HOURS = Array.from({ length: 24 }, (_, i) => i);
  const headers = ['Date', ...HOURS.map(h => to12h(h))];

  const rows: (string | number)[][] = [headers];

  dates.forEach(date => {
    const dayEvents = events.filter(e => e.date === date);
    const row: (string | number)[] = [date];

    HOURS.forEach(h => {
      const ev = dayEvents.find(e => {
        if (!e.start_time) return false;
        const sh = parseInt(e.start_time, 10);
        const ep = e.end_time?.split(':') ?? [];
        const endH = ep[1] === '59' ? parseInt(ep[0], 10) + 1 : parseInt(ep[0] ?? '0', 10);
        return h >= sh && h < endH;
      });
      row.push(ev ? ev.title : '');
    });

    rows.push(row);
  });

  const ws1 = XLSX.utils.aoa_to_sheet(rows);

  // Column widths
  ws1['!cols'] = [{ wch: 12 }, ...HOURS.map(() => ({ wch: 12 }))];

  XLSX.utils.book_append_sheet(wb, ws1, 'Calendar Grid');

  // ── Sheet 2: Event list ────────────────────────────────────────────────────
  const eventHeaders = ['Date', 'Title', 'Type', 'Start', 'End', 'Description'];
  const eventRows = events
    .sort((a, b) => a.date.localeCompare(b.date) || (a.start_time ?? '').localeCompare(b.start_time ?? ''))
    .map(e => [
      e.date,
      e.title,
      e.event_type,
      formatTime(e.start_time),
      formatTime(e.end_time),
      e.description,
    ]);

  const ws2 = XLSX.utils.aoa_to_sheet([eventHeaders, ...eventRows]);
  ws2['!cols'] = [{ wch: 12 }, { wch: 30 }, { wch: 12 }, { wch: 10 }, { wch: 10 }, { wch: 40 }];
  XLSX.utils.book_append_sheet(wb, ws2, 'Event List');

  // Download
  XLSX.writeFile(wb, `${username}-calendar-${monthName}-${year}.xlsx`);
}

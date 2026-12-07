export const MISSING_TEXT = 'None';

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const TIME_PATTERN = /^\d{2}:\d{2}$/;

const date_formatter = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  timeZone: 'UTC',
});
const day_month_formatter = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric',
  month: 'short',
  timeZone: 'UTC',
});
const weekday_formatter = new Intl.DateTimeFormat('en-GB', { weekday: 'short', timeZone: 'UTC' });
const time_formatter = new Intl.DateTimeFormat('en-US', {
  hour: 'numeric',
  minute: '2-digit',
  hour12: true,
  timeZone: 'UTC',
});
const money_formatter = new Intl.NumberFormat('en-PH', { style: 'currency', currency: 'PHP' });
const number_formatter = new Intl.NumberFormat('en-US');

function parse_date(value: string | null | undefined): Date | null {
  if (!value || !DATE_PATTERN.test(value)) return null;
  const parsed = new Date(`${value}T00:00:00Z`);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

export function show(value: string | null | undefined): string {
  return value && value.trim() ? value : MISSING_TEXT;
}

export function format_date(value: string | null | undefined): string {
  const parsed = parse_date(value);
  return parsed ? date_formatter.format(parsed) : MISSING_TEXT;
}

export function format_weekday(value: string | null | undefined): string {
  const parsed = parse_date(value);
  return parsed ? weekday_formatter.format(parsed) : MISSING_TEXT;
}

export function format_date_range(from: string | null | undefined, to: string | null | undefined): string {
  const start = parse_date(from);
  const end = parse_date(to);
  if (!start || !end) return MISSING_TEXT;
  if (start.getTime() === end.getTime()) return date_formatter.format(start);
  if (start.getUTCFullYear() === end.getUTCFullYear()) {
    return `${day_month_formatter.format(start)} to ${date_formatter.format(end)}`;
  }
  return `${date_formatter.format(start)} to ${date_formatter.format(end)}`;
}

export function format_time(value: string | null | undefined): string {
  if (!value || !TIME_PATTERN.test(value)) return MISSING_TEXT;
  const parsed = new Date(`1970-01-01T${value}:00Z`);
  return Number.isNaN(parsed.getTime()) ? MISSING_TEXT : time_formatter.format(parsed);
}

export function format_time_range(start: string | null | undefined, end: string | null | undefined): string {
  return `${format_time(start)} to ${format_time(end)}`;
}

export function format_money_minor(value: number | null | undefined): string {
  if (value === null || value === undefined || !Number.isFinite(value)) return MISSING_TEXT;
  return money_formatter.format(value / 100);
}

export function format_number(value: number | null | undefined): string {
  if (value === null || value === undefined || !Number.isFinite(value)) return MISSING_TEXT;
  return number_formatter.format(value);
}

export function local_today(): string {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${now.getFullYear()}-${month}-${day}`;
}

export function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  const first = parts[0]?.charAt(0) ?? '';
  const last = parts.length > 1 ? (parts[parts.length - 1]?.charAt(0) ?? '') : '';
  return `${first}${last}`.toUpperCase();
}

export function minor_to_input(value: number | null | undefined): string {
  if (value === null || value === undefined) return '';
  return String(value / 100);
}

export function input_to_minor(text: string): number | null | undefined {
  const trimmed = text.trim();
  if (!trimmed) return null;
  const parsed = Number(trimmed);
  if (!Number.isFinite(parsed) || parsed < 0) return undefined;
  return Math.round(parsed * 100);
}

export function add_days_local(value: string, days: number): string {
  const parsed = new Date(`${value}T00:00:00Z`);
  parsed.setUTCDate(parsed.getUTCDate() + days);
  return parsed.toISOString().slice(0, 10);
}

const field_date_formatter = new Intl.DateTimeFormat('en-US', {
  month: 'short',
  day: 'numeric',
  year: 'numeric',
  timeZone: 'UTC',
});

export function format_field_date(value: string | null | undefined): string {
  const parsed = parse_date(value);
  return parsed ? field_date_formatter.format(parsed) : '';
}

export function format_field_time(value: string | null | undefined): string {
  if (!value || !TIME_PATTERN.test(value)) return '';
  return format_time(value);
}

const clock_formatter = new Intl.DateTimeFormat('en-US', { hour: 'numeric', minute: '2-digit', hour12: true });

export function format_clock(value: string | null | undefined): string {
  if (!value) return MISSING_TEXT;
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? MISSING_TEXT : clock_formatter.format(parsed);
}

import type { Role } from './types';

export function plural(count: number, one: string, many = `${one}s`): string {
  return `${count} ${count === 1 ? one : many}`;
}

const stamp_format = new Intl.DateTimeFormat('en-PH', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });

export function format_stamp(iso: string): string {
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? '' : stamp_format.format(date);
}

const date_format = new Intl.DateTimeFormat('en-PH', { month: 'long', day: 'numeric', year: 'numeric' });

export function format_date(iso: string): string {
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? '' : date_format.format(date);
}

export function format_last_seen(iso: string | null): string {
  return (iso && format_stamp(iso)) || 'Never';
}

export function role_label(role: Role): string {
  return role === 'admin' ? 'Administrator' : 'Standard User';
}

export function initial_of(name: string): string {
  const letter = name.trim().charAt(0);
  return letter ? letter.toUpperCase() : '?';
}

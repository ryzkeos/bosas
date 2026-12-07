import { ENV } from '../../config/environment.js';
import { WEEKDAYS, type Weekday } from '../constants/domain_constants.js';

export function local_today(): { date: string; weekday: Weekday } {
  const now = new Date();
  const date = new Intl.DateTimeFormat('en-CA', {
    timeZone: ENV.TIMEZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(now);
  const short = new Intl.DateTimeFormat('en-US', { timeZone: ENV.TIMEZONE, weekday: 'short' })
    .format(now)
    .toLowerCase()
    .slice(0, 3);
  const weekday = (WEEKDAYS.find((day) => day === short) ?? 'mon') as Weekday;
  return { date, weekday };
}

export function pad(value: number, length: number): string {
  return String(value).padStart(length, '0');
}

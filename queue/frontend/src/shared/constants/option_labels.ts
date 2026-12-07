import type { PatientStatus, SelectOption, Specialty, UserRole, Weekday, ConsultStatus } from '../../types';

export type StatusTone = 'neutral' | 'success' | 'warning' | 'error' | 'info';

export const SPECIALTY_OPTIONS: SelectOption[] = [
  { value: 'ear', label: 'Ear' },
  { value: 'nose', label: 'Nose' },
  { value: 'throat', label: 'Throat' },
];

export const COMPLAINTS: Record<Specialty, string[]> = {
  ear: ['Ear pain', 'Hearing loss', 'Ear discharge'],
  nose: ['Blocked nose', 'Nosebleed', 'Sinus pain'],
  throat: ['Sore throat', 'Hoarse voice', 'Swallowing pain'],
};

export const COMPLAINT_OPTIONS: SelectOption[] = (Object.keys(COMPLAINTS) as Specialty[]).flatMap((specialty) =>
  COMPLAINTS[specialty].map((complaint) => ({ value: complaint, label: `${complaint} (${specialty})` })),
);

export function specialty_of(complaint: string): Specialty | null {
  return (Object.keys(COMPLAINTS) as Specialty[]).find((specialty) => COMPLAINTS[specialty].includes(complaint)) ?? null;
}

export const STAFF_ROLE_OPTIONS: SelectOption[] = [
  { value: 'desk', label: 'Desk' },
  { value: 'cashier', label: 'Cashier' },
];

export const ROLE_LABELS: Record<UserRole, string> = { admin: 'Admin', desk: 'Information desk', cashier: 'Cashier', doctor: 'Doctor' };

export const METHOD_OPTIONS: SelectOption[] = [
  { value: 'cash', label: 'Cash' },
  { value: 'gcash', label: 'GCash' },
  { value: 'card', label: 'Card' },
];

export const WEEKDAY_OPTIONS: { value: Weekday; label: string }[] = [
  { value: 'mon', label: 'Mon' },
  { value: 'tue', label: 'Tue' },
  { value: 'wed', label: 'Wed' },
  { value: 'thu', label: 'Thu' },
  { value: 'fri', label: 'Fri' },
  { value: 'sat', label: 'Sat' },
  { value: 'sun', label: 'Sun' },
];

export const PATIENT_TABS: SelectOption[] = [
  { value: 'on_process', label: 'On process' },
  { value: 'unpaid', label: 'Unpaid' },
  { value: 'done', label: 'Done' },
];

export const PATIENT_STATUS_LABELS: Record<PatientStatus, string> = {
  unpaid: 'Unpaid',
  on_process: 'On process',
  done: 'Done',
  cancelled: 'Cancelled',
};

export const PATIENT_STATUS_TONES: Record<PatientStatus, StatusTone> = {
  unpaid: 'warning',
  on_process: 'info',
  done: 'success',
  cancelled: 'error',
};

export const CONSULT_STATUS_LABELS: Record<ConsultStatus, string> = {
  unpaid: 'Unpaid',
  waiting: 'Waiting',
  serving: 'Serving',
  done: 'Done',
  cancelled: 'Cancelled',
};

export const CONSULT_STATUS_TONES: Record<ConsultStatus, StatusTone> = {
  unpaid: 'warning',
  waiting: 'info',
  serving: 'warning',
  done: 'success',
  cancelled: 'error',
};

export function days_label(days: Weekday[]): string {
  if (days.length === 7) return 'Every day';
  return WEEKDAY_OPTIONS.filter((option) => days.includes(option.value))
    .map((option) => option.label)
    .join(', ');
}

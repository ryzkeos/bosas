export const USER_ROLES = ['admin', 'desk', 'cashier', 'doctor'] as const;
export type UserRole = (typeof USER_ROLES)[number];
export const STAFF_ROLES = ['desk', 'cashier'] as const;

export const SPECIALTIES = ['ear', 'nose', 'throat'] as const;
export type Specialty = (typeof SPECIALTIES)[number];

export const COMPLAINTS: Record<Specialty, readonly string[]> = {
  ear: ['Ear pain', 'Hearing loss', 'Ear discharge'],
  nose: ['Blocked nose', 'Nosebleed', 'Sinus pain'],
  throat: ['Sore throat', 'Hoarse voice', 'Swallowing pain'],
};

export function specialty_of_complaint(complaint: string): Specialty | null {
  for (const specialty of SPECIALTIES) {
    if (COMPLAINTS[specialty].includes(complaint)) return specialty;
  }
  return null;
}

export const PAYMENT_METHODS = ['cash', 'gcash', 'card'] as const;
export type PaymentMethod = (typeof PAYMENT_METHODS)[number];

export const WEEKDAYS = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'] as const;
export type Weekday = (typeof WEEKDAYS)[number];

export type PatientStatus = 'unpaid' | 'on_process' | 'done' | 'cancelled';
export type ConsultStatus = 'unpaid' | 'waiting' | 'serving' | 'done' | 'cancelled';

export const DEFAULT_PAGE_SIZE = 20;
export const MAX_PAGE_SIZE = 100;

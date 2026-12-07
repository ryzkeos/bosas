export type UserRole = 'admin' | 'desk' | 'cashier' | 'doctor';
export type Specialty = 'ear' | 'nose' | 'throat';
export type Weekday = 'sun' | 'mon' | 'tue' | 'wed' | 'thu' | 'fri' | 'sat';
export type PatientStatus = 'unpaid' | 'on_process' | 'done' | 'cancelled';
export type ConsultStatus = 'unpaid' | 'waiting' | 'serving' | 'done' | 'cancelled';
export type PaymentMethod = 'cash' | 'gcash' | 'card';

export interface SelectOption {
  value: string;
  label: string;
}

export interface AuthUser {
  id: number;
  username: string;
  email: string;
  full_name: string;
  role: UserRole;
  doctor: { id: number; code: string; full_name: string } | null;
}

export interface Doctor {
  id: number;
  code: string;
  full_name: string;
  specialty: Specialty;
  room: string | null;
  consult_fee_minor: number;
  note: string | null;
  schedule_days: Weekday[];
  start_time: string;
  end_time: string;
  is_active: boolean;
  on_duty_today: boolean;
  waiting_count: number;
  has_login: boolean;
}

export interface Consult {
  id: number;
  doctor_id: number;
  doctor_code: string;
  doctor_name: string;
  room: string | null;
  specialty: Specialty;
  complaint: string;
  fee_minor: number;
  status: ConsultStatus;
  position: number | null;
}

export interface Patient {
  id: number;
  number: string;
  full_name: string;
  philhealth_number: string | null;
  contact_number: string;
  address: string;
  status: PatientStatus;
  registered_at: string;
  paid_at: string | null;
  done_at: string | null;
  total_minor: number;
  consults: Consult[];
}

export interface Receipt {
  receipt_number: string;
  paid_at: string;
  method: PaymentMethod;
  reference_number: string | null;
  total_minor: number;
  tendered_minor: number;
  change_minor: number;
  cashier_name: string | null;
  patient: Patient;
}

export interface LineEntry {
  consult_id: number;
  patient_id: number;
  patient_number: string;
  patient_name: string;
  complaint: string;
}

export interface QueuedEntry extends LineEntry {
  position: number;
  is_front: boolean;
  is_rear: boolean;
}

export interface Line {
  doctor: Doctor;
  serving: LineEntry | null;
  waiting: QueuedEntry[];
  size: number;
  is_empty: boolean;
}

export interface BoardDoctor {
  id: number;
  code: string;
  full_name: string;
  specialty: Specialty;
  room: string | null;
  on_duty: boolean;
  now_serving: string | null;
  next: string[];
  waiting: number;
}

export interface Board {
  updated_at: string;
  doctors: BoardDoctor[];
  on_process: string[];
  done_recent: string[];
}

export interface Stats {
  registered: number;
  unpaid: number;
  on_process: number;
  done: number;
  waiting: number;
  serving: number;
}

export interface LogItem {
  id: number;
  at: string;
  action: string;
  text: string;
  doctor_code: string | null;
}

export interface StaffMember {
  id: number;
  username: string;
  email: string;
  full_name: string;
  role: UserRole;
  doctor_code: string | null;
  is_active: boolean;
}

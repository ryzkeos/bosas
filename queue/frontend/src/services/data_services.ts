import { api_request } from './api_service';
import type { AuthUser, Board, Doctor, Line, LineEntry, LogItem, Patient, Receipt, StaffMember, Stats } from '../types';

type Body = Record<string, unknown>;

export const auth_service = {
  me: (signal?: AbortSignal) => api_request<{ user: AuthUser }>('/auth/me', { signal }),
  login: (body: Body) => api_request<{ user: AuthUser }>('/auth/login', { method: 'POST', body }),
  logout: () => api_request<{ ok: boolean }>('/auth/logout', { method: 'POST' }),
  update_account: (body: Body) => api_request<{ user: AuthUser }>('/auth/account', { method: 'PATCH', body }),
  change_password: (body: Body) => api_request<{ ok: boolean }>('/auth/password', { method: 'POST', body }),
};

export const doctors_service = {
  list: (signal?: AbortSignal) => api_request<{ items: Doctor[] }>('/doctors', { signal }),
  create: (body: Body) => api_request<{ doctor: Doctor }>('/doctors', { method: 'POST', body }),
  update: (id: number, body: Body) => api_request<{ doctor: Doctor }>(`/doctors/${id}`, { method: 'PATCH', body }),
  remove: (id: number) => api_request<{ ok: boolean }>(`/doctors/${id}`, { method: 'DELETE' }),
};

export const staff_service = {
  list: (signal?: AbortSignal) => api_request<{ items: StaffMember[] }>('/staff', { signal }),
  create: (body: Body) => api_request<{ staff: StaffMember }>('/staff', { method: 'POST', body }),
  update: (id: number, body: Body) => api_request<{ staff: StaffMember }>(`/staff/${id}`, { method: 'PATCH', body }),
};

export const patients_service = {
  list: (query: Record<string, string | undefined>, signal?: AbortSignal) => api_request<{ items: Patient[] }>('/patients', { query, signal }),
  lookup: (number: string) => api_request<{ patient: Patient }>('/patients/lookup', { query: { number } }),
  create: (body: Body) => api_request<{ patient: Patient }>('/patients', { method: 'POST', body }),
  cancel: (id: number) => api_request<{ ok: boolean }>(`/patients/${id}`, { method: 'DELETE' }),
};

export const payments_service = {
  pay: (body: Body) => api_request<{ receipt: Receipt }>('/payments', { method: 'POST', body }),
  receipt: (patient_id: number) => api_request<{ receipt: Receipt }>(`/payments/${patient_id}/receipt`),
};

export const queues_service = {
  lines: (signal?: AbortSignal) => api_request<{ items: Line[] }>('/queues', { signal }),
  call: (doctor_id: number) => api_request<{ line: Line }>(`/queues/${doctor_id}/call`, { method: 'POST' }),
  finish: (doctor_id: number) => api_request<{ line: Line }>(`/queues/${doctor_id}/finish`, { method: 'POST' }),
  peek: (doctor_id: number) => api_request<{ next: LineEntry | null }>(`/queues/${doctor_id}/peek`),
};

export const board_service = {
  get: (signal?: AbortSignal) => api_request<Board>('/board', { signal }),
  stats: (signal?: AbortSignal) => api_request<Stats>('/stats', { signal }),
  log: (signal?: AbortSignal) => api_request<{ items: LogItem[] }>('/log', { signal }),
};

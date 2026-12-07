import { role_label } from '../lib/format';
import type { RequestStatus, Role } from '../lib/types';

const request_labels: Record<RequestStatus, string> = { pending: 'Pending', approved: 'Approved', rejected: 'Rejected', cancelled: 'Cancelled' };

export function StatusTag({ status }: { status: RequestStatus }) {
  return <span className={`role_tag status_${status}`}>{request_labels[status]}</span>;
}

export function ActiveTag({ active }: { active: boolean }) {
  return <span className={`role_tag status_${active ? 'active' : 'disabled'}`}>{active ? 'Active' : 'Disabled'}</span>;
}

export function RoleTag({ role }: { role: Role }) {
  return <span className={`role_tag${role === 'admin' ? ' role_admin' : ''}`}>{role_label(role)}</span>;
}

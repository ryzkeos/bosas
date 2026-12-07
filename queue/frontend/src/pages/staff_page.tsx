import { useState } from 'react';
import { AsyncView } from '../components/common/async_view';
import { Button } from '../components/common/button';
import { EmptyState } from '../components/common/empty_state';
import { FormModal } from '../components/common/form_modal';
import { IconButton } from '../components/common/icon_button';
import { PageHead } from '../components/common/page_head';
import { ResponsiveLabel } from '../components/common/responsive_label';
import { Row } from '../components/common/row';
import { ListSkeleton } from '../components/common/skeleton';
import { StatusTag } from '../components/common/status_tag';
import { TableWrapper } from '../components/common/table_wrapper';
import { use_toast } from '../components/common/toast';
import { ResetPasswordForm, StaffForm } from '../modules/staff/staff_forms';
import { ApiError } from '../services/api_service';
import { staff_service } from '../services/data_services';
import { ROLE_LABELS } from '../shared/constants/option_labels';
import { use_async } from '../shared/hooks/use_async';
import { format_text } from '../shared/utils/format_text';
import type { StaffMember } from '../types';

const CREATE_ID = 'staff_page_create';
const RESET_ID = 'staff_page_reset';

export function StaffPage() {
  const { notify } = use_toast();
  const state = use_async((signal) => staff_service.list(signal), []);
  const [creating, set_creating] = useState(false);
  const [reset_target, set_reset_target] = useState<StaffMember | null>(null);
  const [busy, set_busy] = useState(false);

  const create = async (body: Record<string, unknown>) => {
    await staff_service.create(body);
    notify('Staff Added');
    set_creating(false);
    state.reload();
  };

  const reset = async (body: Record<string, unknown>) => {
    if (!reset_target) return;
    await staff_service.update(reset_target.id, body);
    notify('Password Changed');
    set_reset_target(null);
  };

  const toggle = async (member: StaffMember) => {
    try {
      await staff_service.update(member.id, { is_active: !member.is_active });
      notify(member.is_active ? 'Account Turned Off' : 'Account Turned On');
      state.reload();
    } catch (error) {
      notify(error instanceof ApiError ? error.message : 'The change failed. Try again.', 'error');
    }
  };

  return (
    <div className="page_stack">
      <PageHead
        title="Staff"
        subtitle="Desk, cashier and doctor accounts"
        actions={
          <Button variant="primary" icon="plus" onClick={() => set_creating(true)}>
            <ResponsiveLabel long="Add Staff" short="Add" />
          </Button>
        }
      />
      <AsyncView state={state} skeleton={<ListSkeleton rows={5} />} is_empty={(data) => data.items.length === 0} empty={<EmptyState icon="users" title="No Staff Yet" body="Add the desk and cashier accounts here." />}>
        {(data) => (
          <TableWrapper label="Staff">
            <table className="data_table">
              <thead>
                <tr>
                  <th data-align="left">{format_text('Name')}</th>
                  <th data-align="left">{format_text('Username')}</th>
                  <th data-align="left">{format_text('Email')}</th>
                  <th data-align="center">{format_text('Role')}</th>
                  <th data-align="center">{format_text('Status')}</th>
                  <th data-align="center">{format_text('Actions')}</th>
                </tr>
              </thead>
              <tbody>
                {data.items.map((member) => (
                  <tr key={member.id}>
                    <td data-align="left" className="data_table_primary" title={member.full_name}>
                      {member.full_name}
                    </td>
                    <td data-align="left">{member.username}</td>
                    <td data-align="left" title={member.email}>
                      {member.email}
                    </td>
                    <td data-align="center">{format_text(ROLE_LABELS[member.role])}{member.doctor_code ? ` ${member.doctor_code}` : ''}</td>
                    <td data-align="center">
                      <StatusTag label={member.is_active ? 'Active' : 'Off'} tone={member.is_active ? 'success' : 'neutral'} />
                    </td>
                    <td data-align="center">
                      <Row justify="between">
                        <IconButton icon="lock" label={`Reset password for ${member.full_name}`} onClick={() => set_reset_target(member)} />
                        <IconButton icon={member.is_active ? 'close' : 'check'} tone={member.is_active ? 'danger' : 'default'} label={member.is_active ? `Turn off ${member.full_name}` : `Turn on ${member.full_name}`} onClick={() => toggle(member)} />
                      </Row>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </TableWrapper>
        )}
      </AsyncView>
      {creating ? (
        <FormModal title="Add Staff" form_id={CREATE_ID} submit_label="Add Staff" busy={busy} on_close={() => set_creating(false)}>
          <StaffForm form_id={CREATE_ID} on_submit={create} on_busy_change={set_busy} />
        </FormModal>
      ) : null}
      {reset_target ? (
        <FormModal title="Reset Password" form_id={RESET_ID} submit_label="Change Password" busy={busy} on_close={() => set_reset_target(null)}>
          <ResetPasswordForm form_id={RESET_ID} on_submit={reset} on_busy_change={set_busy} />
        </FormModal>
      ) : null}
    </div>
  );
}

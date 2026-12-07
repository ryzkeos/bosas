import { useState } from 'react';
import { AsyncView } from '../components/common/async_view';
import { Button } from '../components/common/button';
import { ConfirmDialog } from '../components/common/confirm_dialog';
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
import { DoctorForm } from '../modules/doctors/doctor_form';
import { ApiError } from '../services/api_service';
import { doctors_service } from '../services/data_services';
import { SPECIALTY_OPTIONS, days_label } from '../shared/constants/option_labels';
import { use_async } from '../shared/hooks/use_async';
import { format_text } from '../shared/utils/format_text';
import { format_money_minor, format_time_range, show } from '../shared/utils/formatters';
import type { Doctor } from '../types';

const FORM_ID = 'doctors_page_form';

export function DoctorsPage() {
  const { notify } = use_toast();
  const state = use_async((signal) => doctors_service.list(signal), []);
  const [form_target, set_form_target] = useState<Doctor | 'new' | null>(null);
  const [busy, set_busy] = useState(false);
  const [delete_target, set_delete_target] = useState<Doctor | null>(null);
  const [deleting, set_deleting] = useState(false);

  const save = async (body: Record<string, unknown>) => {
    if (form_target && form_target !== 'new') {
      await doctors_service.update(form_target.id, body);
      notify('Changes Saved');
    } else {
      await doctors_service.create(body);
      notify('Doctor Added');
    }
    set_form_target(null);
    state.reload();
  };

  const remove = async () => {
    if (!delete_target) return;
    set_deleting(true);
    try {
      await doctors_service.remove(delete_target.id);
      notify('Doctor Deleted');
      state.reload();
    } catch (error) {
      notify(error instanceof ApiError ? error.message : 'Delete failed. Try again.', 'error');
    } finally {
      set_deleting(false);
      set_delete_target(null);
    }
  };

  return (
    <div className="page_stack">
      <PageHead
        title="Doctors"
        subtitle="Specialty, fee and schedule for each doctor"
        actions={
          <Button variant="primary" icon="plus" onClick={() => set_form_target('new')}>
            <ResponsiveLabel long="Add Doctor" short="Add" />
          </Button>
        }
      />
      <AsyncView
        state={state}
        skeleton={<ListSkeleton rows={6} />}
        is_empty={(data) => data.items.length === 0}
        empty={
          <EmptyState
            icon="stethoscope"
            title="No Doctors Yet"
            body="Add the clinic doctors to start the queues."
            action={
              <Button variant="primary" icon="plus" onClick={() => set_form_target('new')}>
                Add Doctor
              </Button>
            }
          />
        }
      >
        {(data) => (
          <TableWrapper label="Doctors">
            <table className="data_table">
              <thead>
                <tr>
                  <th data-align="left">{format_text('Doctor')}</th>
                  <th data-align="left">{format_text('Specialty')}</th>
                  <th data-align="center">{format_text('Room')}</th>
                  <th data-align="center">{format_text('Fee')}</th>
                  <th data-align="left">{format_text('Days')}</th>
                  <th data-align="center">{format_text('Hours')}</th>
                  <th data-align="center">{format_text('Status')}</th>
                  <th data-align="center">{format_text('Actions')}</th>
                </tr>
              </thead>
              <tbody>
                {data.items.map((doctor) => (
                  <tr key={doctor.id}>
                    <td data-align="left" className="data_table_primary" title={doctor.full_name}>
                      {doctor.code} · {doctor.full_name}
                    </td>
                    <td data-align="left">{format_text(SPECIALTY_OPTIONS.find((option) => option.value === doctor.specialty)?.label ?? '')}</td>
                    <td data-align="center">{show(doctor.room)}</td>
                    <td data-align="center">{format_money_minor(doctor.consult_fee_minor)}</td>
                    <td data-align="left">{days_label(doctor.schedule_days)}</td>
                    <td data-align="center">{format_time_range(doctor.start_time, doctor.end_time)}</td>
                    <td data-align="center">
                      <StatusTag label={doctor.is_active ? 'Active' : 'Off'} tone={doctor.is_active ? 'success' : 'neutral'} />
                    </td>
                    <td data-align="center">
                      <Row justify="between">
                        <IconButton icon="edit" label={`Edit ${doctor.full_name}`} onClick={() => set_form_target(doctor)} />
                        <IconButton icon="trash" tone="danger" label={`Delete ${doctor.full_name}`} onClick={() => set_delete_target(doctor)} />
                      </Row>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </TableWrapper>
        )}
      </AsyncView>
      {form_target ? (
        <FormModal title={form_target === 'new' ? 'Add Doctor' : 'Edit Doctor'} form_id={FORM_ID} submit_label={form_target === 'new' ? 'Add Doctor' : 'Save Changes'} busy={busy} on_close={() => set_form_target(null)}>
          <DoctorForm form_id={FORM_ID} initial={form_target === 'new' ? null : form_target} on_submit={save} on_busy_change={set_busy} />
        </FormModal>
      ) : null}
      {delete_target ? (
        <ConfirmDialog
          title="Delete Doctor"
          message={`Delete ${delete_target.full_name}? A doctor with patient history cannot be deleted, turn the doctor off instead.`}
          confirm_label="Delete Doctor"
          loading={deleting}
          on_confirm={remove}
          on_cancel={() => set_delete_target(null)}
        />
      ) : null}
    </div>
  );
}

import { useState } from 'react';
import { AsyncView } from '../components/common/async_view';
import { Button } from '../components/common/button';
import { ConfirmDialog } from '../components/common/confirm_dialog';
import { EmptyState } from '../components/common/empty_state';
import { FormModal } from '../components/common/form_modal';
import { IconButton } from '../components/common/icon_button';
import { PageHead } from '../components/common/page_head';
import { ResponsiveLabel } from '../components/common/responsive_label';
import { SegmentedControl } from '../components/common/segmented_control';
import { ListSkeleton } from '../components/common/skeleton';
import { StatusTag } from '../components/common/status_tag';
import { TextField } from '../components/common/text_field';
import { TableWrapper } from '../components/common/table_wrapper';
import { use_toast } from '../components/common/toast';
import { Row } from '../components/common/row';
import { PatientForm } from '../modules/patients/patient_form';
import { TicketView } from '../modules/patients/ticket_view';
import { DEBOUNCE_MS, REFRESH_MS } from '../config/api_config';
import { ApiError } from '../services/api_service';
import { patients_service } from '../services/data_services';
import { CONSULT_STATUS_LABELS, PATIENT_STATUS_LABELS, PATIENT_STATUS_TONES, PATIENT_TABS } from '../shared/constants/option_labels';
import { use_async } from '../shared/hooks/use_async';
import { use_debounce } from '../shared/hooks/use_debounce';
import { use_refresh } from '../shared/hooks/use_refresh';
import { format_text } from '../shared/utils/format_text';
import { format_clock, format_money_minor } from '../shared/utils/formatters';
import type { Patient } from '../types';

const FORM_ID = 'desk_page_form';

export function DeskPage() {
  const { notify } = use_toast();
  const [tab, set_tab] = useState('on_process');
  const [search, set_search] = useState('');
  const query_text = use_debounce(search.trim(), DEBOUNCE_MS);
  const [form_open, set_form_open] = useState(false);
  const [busy, set_busy] = useState(false);
  const [ticket, set_ticket] = useState<Patient | null>(null);
  const [cancel_target, set_cancel_target] = useState<Patient | null>(null);
  const [cancelling, set_cancelling] = useState(false);
  const state = use_async((signal) => patients_service.list({ status: tab, q: query_text || undefined }, signal), [tab, query_text]);
  use_refresh(state.refresh, REFRESH_MS);

  const register = async (body: Record<string, unknown>) => {
    const result = await patients_service.create(body);
    set_form_open(false);
    set_ticket(result.patient);
    notify(`${result.patient.number} Registered`);
    state.reload();
  };

  const cancel = async () => {
    if (!cancel_target) return;
    set_cancelling(true);
    try {
      await patients_service.cancel(cancel_target.id);
      notify('Patient Cancelled');
      state.reload();
    } catch (error) {
      notify(error instanceof ApiError ? error.message : 'Cancel failed. Try again.', 'error');
    } finally {
      set_cancelling(false);
      set_cancel_target(null);
    }
  };

  return (
    <div className="page_stack">
      <PageHead
        title="Information Desk"
        subtitle="Register patients and give them a number"
        actions={
          <Button variant="primary" icon="plus" onClick={() => set_form_open(true)}>
            <ResponsiveLabel long="Register Patient" short="Register" />
          </Button>
        }
      />
      <SegmentedControl label="Show" options={PATIENT_TABS} value={tab} on_change={set_tab} />
      <TextField label="Search Name or Number" type="search" name="search" value={search} on_change={set_search} />
      <AsyncView
        state={state}
        skeleton={<ListSkeleton rows={6} />}
        is_empty={(data) => data.items.length === 0}
        empty={<EmptyState icon="clipboard" title="No Patients Here" body="Registered patients show up in this list today." />}
      >
        {(data) => (
          <TableWrapper label="Patients today">
            <table className="data_table">
              <thead>
                <tr>
                  <th data-align="left">{format_text('Number')}</th>
                  <th data-align="left">{format_text('Name')}</th>
                  <th data-align="center">{format_text('Contact')}</th>
                  <th data-align="left">{format_text('Consults')}</th>
                  <th data-align="center">{format_text('Total')}</th>
                  <th data-align="center">{format_text('Time')}</th>
                  <th data-align="center">{format_text('Status')}</th>
                  <th data-align="center">{format_text('Actions')}</th>
                </tr>
              </thead>
              <tbody>
                {data.items.map((patient) => {
                  const summary = patient.consults.map((consult) => `${consult.doctor_code} ${CONSULT_STATUS_LABELS[consult.status]}`).join(', ');
                  return (
                    <tr key={patient.id}>
                      <td data-align="left" className="data_table_primary">
                        {patient.number}
                      </td>
                      <td data-align="left" title={patient.full_name}>
                        {patient.full_name}
                      </td>
                      <td data-align="center">{patient.contact_number}</td>
                      <td data-align="left" title={summary}>
                        {summary}
                      </td>
                      <td data-align="center">{format_money_minor(patient.total_minor)}</td>
                      <td data-align="center">{format_clock(patient.registered_at)}</td>
                      <td data-align="center">
                        <StatusTag label={PATIENT_STATUS_LABELS[patient.status]} tone={PATIENT_STATUS_TONES[patient.status]} />
                      </td>
                      <td data-align="center">
                        <Row justify="between">
                          <IconButton icon="receipt" label={`Show ticket ${patient.number}`} onClick={() => set_ticket(patient)} />
                          {patient.status === 'unpaid' ? (
                            <IconButton icon="trash" tone="danger" label={`Cancel ${patient.number}`} onClick={() => set_cancel_target(patient)} />
                          ) : null}
                        </Row>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </TableWrapper>
        )}
      </AsyncView>
      {form_open ? (
        <FormModal title="Register Patient" form_id={FORM_ID} submit_label="Register" busy={busy} on_close={() => set_form_open(false)}>
          <PatientForm form_id={FORM_ID} on_submit={register} on_busy_change={set_busy} />
        </FormModal>
      ) : null}
      {ticket ? <TicketView patient={ticket} on_close={() => set_ticket(null)} /> : null}
      {cancel_target ? (
        <ConfirmDialog
          title="Cancel Patient"
          message={`Cancel ${cancel_target.number} ${cancel_target.full_name}? The ticket cannot be used after this.`}
          confirm_label="Cancel Patient"
          loading={cancelling}
          on_confirm={cancel}
          on_cancel={() => set_cancel_target(null)}
        />
      ) : null}
    </div>
  );
}

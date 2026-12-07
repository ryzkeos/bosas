import { useState, type FormEvent } from 'react';
import { AsyncView } from '../components/common/async_view';
import { Banner } from '../components/common/banner';
import { Button } from '../components/common/button';
import { EmptyState } from '../components/common/empty_state';
import { PageHead } from '../components/common/page_head';
import { Row } from '../components/common/row';
import { SectionHead } from '../components/common/section_head';
import { SegmentedControl } from '../components/common/segmented_control';
import { ListSkeleton } from '../components/common/skeleton';
import { StatusTag } from '../components/common/status_tag';
import { TableWrapper } from '../components/common/table_wrapper';
import { TextField } from '../components/common/text_field';
import { use_toast } from '../components/common/toast';
import { ReceiptView } from '../modules/payments/receipt_view';
import { REFRESH_MS } from '../config/api_config';
import { ApiError } from '../services/api_service';
import { patients_service, payments_service } from '../services/data_services';
import { METHOD_OPTIONS, PATIENT_STATUS_LABELS, PATIENT_STATUS_TONES } from '../shared/constants/option_labels';
import { use_async } from '../shared/hooks/use_async';
import { use_refresh } from '../shared/hooks/use_refresh';
import { handle_form_error, type FormErrors } from '../shared/utils/form_helpers';
import { format_text } from '../shared/utils/format_text';
import { format_clock, format_money_minor, input_to_minor, show } from '../shared/utils/formatters';
import type { Patient, Receipt } from '../types';
import './payment_page.css';

export function PaymentPage() {
  const { notify } = use_toast();
  const [number, set_number] = useState('');
  const [patient, set_patient] = useState<Patient | null>(null);
  const [finding, set_finding] = useState(false);
  const [find_error, set_find_error] = useState('');
  const [method, set_method] = useState('cash');
  const [tendered, set_tendered] = useState('');
  const [reference, set_reference] = useState('');
  const [errors, set_errors] = useState<FormErrors>({});
  const [paying, set_paying] = useState(false);
  const [receipt, set_receipt] = useState<Receipt | null>(null);
  const unpaid = use_async((signal) => patients_service.list({ status: 'unpaid' }, signal), []);
  use_refresh(unpaid.refresh, REFRESH_MS);

  const load = async (value: string) => {
    set_finding(true);
    set_find_error('');
    try {
      const result = await patients_service.lookup(value);
      set_patient(result.patient);
      set_errors({});
      set_tendered('');
      set_reference('');
    } catch (error) {
      set_patient(null);
      set_find_error(error instanceof ApiError ? error.message : 'The patient was not found. Try again.');
    } finally {
      set_finding(false);
    }
  };

  const find = (event: FormEvent) => {
    event.preventDefault();
    if (!finding) void load(number);
  };

  const total = patient?.total_minor ?? 0;
  const given = input_to_minor(tendered);
  const change = method === 'cash' && typeof given === 'number' ? Math.max(0, given - total) : 0;

  const pay = async () => {
    if (!patient || paying) return;
    set_paying(true);
    try {
      const body: Record<string, unknown> = { patient_id: patient.id, method };
      if (method === 'cash') body.tendered_minor = typeof given === 'number' ? given : total;
      else body.reference_number = reference;
      const result = await payments_service.pay(body);
      set_receipt(result.receipt);
      notify('Payment Received');
      set_patient(null);
      set_number('');
      unpaid.reload();
    } catch (error) {
      handle_form_error(error, set_errors, notify);
    } finally {
      set_paying(false);
    }
  };

  const view_receipt = async () => {
    if (!patient) return;
    try {
      const result = await payments_service.receipt(patient.id);
      set_receipt(result.receipt);
    } catch (error) {
      notify(error instanceof ApiError ? error.message : 'The receipt was not found.', 'error');
    }
  };

  return (
    <div className="page_stack">
      <PageHead title="Payment" subtitle="Find the patient number, collect the fee, print the receipt" />
      <form className="payment_find" onSubmit={find} noValidate>
        <TextField label="Patient Number" name="number" value={number} on_change={set_number} error={find_error} autocomplete="off" />
        <Button type="submit" variant="primary" icon="search" loading={finding}>
          Find
        </Button>
      </form>

      {patient ? (
        <section className="payment_card" aria-label="Patient to pay">
          <div className="payment_card_head">
            <div>
              <p className="payment_card_number">{patient.number}</p>
              <p className="payment_card_name">{patient.full_name}</p>
              <p className="payment_card_meta">
                {patient.contact_number} · PhilHealth {show(patient.philhealth_number)}
              </p>
            </div>
            <StatusTag label={PATIENT_STATUS_LABELS[patient.status]} tone={PATIENT_STATUS_TONES[patient.status]} />
          </div>
          <TableWrapper label="Consults to pay">
            <table className="data_table">
              <thead>
                <tr>
                  <th data-align="left">{format_text('Doctor')}</th>
                  <th data-align="center">{format_text('Room')}</th>
                  <th data-align="left">{format_text('Complaint')}</th>
                  <th data-align="center">{format_text('Fee')}</th>
                </tr>
              </thead>
              <tbody>
                {patient.consults.map((consult) => (
                  <tr key={consult.id}>
                    <td data-align="left" title={consult.doctor_name}>
                      {consult.doctor_code} · {consult.doctor_name}
                    </td>
                    <td data-align="center">{show(consult.room)}</td>
                    <td data-align="left" title={consult.complaint}>
                      {consult.complaint}
                    </td>
                    <td data-align="center">{format_money_minor(consult.fee_minor)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </TableWrapper>
          <p className="payment_card_total">
            <span>{format_text('Total')}</span>
            <span>{format_money_minor(total)}</span>
          </p>
          {patient.status === 'unpaid' ? (
            <div className="payment_card_form">
              <SegmentedControl label="Method" options={METHOD_OPTIONS} value={method} on_change={set_method} />
              {method === 'cash' ? (
                <TextField label="Cash Given (PHP)" name="tendered" type="number" min="0" step="0.01" value={tendered} on_change={set_tendered} error={errors.tendered_minor} />
              ) : (
                <TextField label="Reference Number" name="reference" value={reference} on_change={set_reference} error={errors.reference_number} max_length={40} />
              )}
              {method === 'cash' ? <p className="payment_card_change">{format_text('Change')}: {format_money_minor(change)}</p> : null}
              <Row justify="between">
                <Button variant="primary" icon="check" loading={paying} onClick={pay}>
                  Collect Payment
                </Button>
              </Row>
            </div>
          ) : (
            <>
              <Banner tone="info">This patient has already paid or the ticket is closed.</Banner>
              <Row justify="between">
                <Button icon="receipt" onClick={view_receipt}>
                  View Receipt
                </Button>
              </Row>
            </>
          )}
        </section>
      ) : null}

      <SectionHead title="Waiting to Pay" />
      <AsyncView
        state={unpaid}
        skeleton={<ListSkeleton rows={4} />}
        is_empty={(data) => data.items.length === 0}
        empty={<EmptyState icon="wallet" title="Nobody Is Waiting to Pay" body="New registrations from the desk appear here." />}
      >
        {(data) => (
          <TableWrapper label="Unpaid patients">
            <table className="data_table">
              <thead>
                <tr>
                  <th data-align="left">{format_text('Number')}</th>
                  <th data-align="left">{format_text('Name')}</th>
                  <th data-align="center">{format_text('Total')}</th>
                  <th data-align="center">{format_text('Time')}</th>
                  <th data-align="center">{format_text('Action')}</th>
                </tr>
              </thead>
              <tbody>
                {data.items.map((item) => (
                  <tr key={item.id}>
                    <td data-align="left" className="data_table_primary">
                      {item.number}
                    </td>
                    <td data-align="left" title={item.full_name}>
                      {item.full_name}
                    </td>
                    <td data-align="center">{format_money_minor(item.total_minor)}</td>
                    <td data-align="center">{format_clock(item.registered_at)}</td>
                    <td data-align="center">
                      <Row justify="between">
                        <Button onClick={() => void load(item.number)}>Open</Button>
                      </Row>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </TableWrapper>
        )}
      </AsyncView>
      {receipt ? <ReceiptView receipt={receipt} on_close={() => set_receipt(null)} /> : null}
    </div>
  );
}

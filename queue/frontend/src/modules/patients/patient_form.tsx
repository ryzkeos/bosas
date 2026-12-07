import { useRef, useState, type FormEvent } from 'react';
import { Button } from '../../components/common/button';
import { FormCell, FormGrid } from '../../components/common/form_grid';
import { IconButton } from '../../components/common/icon_button';
import { SelectField } from '../../components/common/select_field';
import { TextField } from '../../components/common/text_field';
import { use_toast } from '../../components/common/toast';
import { Row } from '../../components/common/row';
import { doctors_service } from '../../services/data_services';
import { COMPLAINT_OPTIONS, specialty_of } from '../../shared/constants/option_labels';
import { use_async } from '../../shared/hooks/use_async';
import { collect_errors, handle_form_error, required_error, type FormErrors } from '../../shared/utils/form_helpers';
import { format_text } from '../../shared/utils/format_text';
import type { SelectOption } from '../../types';
import './patient_form.css';

interface Line {
  key: number;
  complaint: string;
  doctor_id: string;
}

interface PatientFormProps {
  form_id: string;
  on_submit: (body: Record<string, unknown>) => Promise<void>;
  on_busy_change?: (busy: boolean) => void;
}

export function PatientForm({ form_id, on_submit, on_busy_change }: PatientFormProps) {
  const { notify } = use_toast();
  const doctors = use_async((signal) => doctors_service.list(signal), []);
  const [full_name, set_full_name] = useState('');
  const [philhealth, set_philhealth] = useState('');
  const [contact, set_contact] = useState('');
  const [address, set_address] = useState('');
  const [lines, set_lines] = useState<Line[]>([{ key: 1, complaint: '', doctor_id: '' }]);
  const [errors, set_errors] = useState<FormErrors>({});
  const next_key = useRef(2);
  const busy = useRef(false);

  const doctor_options = (complaint: string): SelectOption[] => {
    const specialty = specialty_of(complaint);
    return (doctors.data?.items ?? [])
      .filter((doctor) => doctor.is_active && doctor.on_duty_today && doctor.specialty === specialty)
      .map((doctor) => ({ value: String(doctor.id), label: `${doctor.code} ${doctor.full_name} (${doctor.waiting_count} waiting)` }));
  };

  const change_line = (key: number, patch: Partial<Line>) => {
    set_lines((current) => current.map((line) => (line.key === key ? { ...line, ...patch } : line)));
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (busy.current) return;
    const found = collect_errors({
      full_name: required_error(full_name, 'Name'),
      contact_number: required_error(contact, 'Contact number'),
      address: required_error(address, 'Address'),
      consults: lines.some((line) => !line.complaint) ? 'Pick a complaint for every consult' : undefined,
    });
    set_errors(found);
    if (Object.keys(found).length > 0) return;
    busy.current = true;
    on_busy_change?.(true);
    try {
      await on_submit({
        full_name,
        philhealth_number: philhealth,
        contact_number: contact,
        address,
        consults: lines.map((line) => ({ complaint: line.complaint, doctor_id: line.doctor_id ? Number(line.doctor_id) : null })),
      });
    } catch (error) {
      handle_form_error(error, set_errors, notify);
    } finally {
      busy.current = false;
      on_busy_change?.(false);
    }
  };

  return (
    <form id={form_id} onSubmit={submit} noValidate>
      <FormGrid>
        <FormCell full>
          <TextField label="Patient Name" name="full_name" value={full_name} on_change={set_full_name} error={errors.full_name} max_length={80} />
        </FormCell>
        <FormCell>
          <TextField label="PhilHealth Number" name="philhealth_number" value={philhealth} on_change={set_philhealth} error={errors.philhealth_number} max_length={30} />
        </FormCell>
        <FormCell>
          <TextField label="Contact Number" name="contact_number" type="tel" value={contact} on_change={set_contact} error={errors.contact_number} max_length={20} />
        </FormCell>
        <FormCell full>
          <TextField label="Address" name="address" value={address} on_change={set_address} error={errors.address} max_length={160} />
        </FormCell>
      </FormGrid>
      <fieldset className="patient_form_consults">
        <legend className="patient_form_legend">{format_text('What do you consult for?')}</legend>
        {lines.map((line, index) => (
          <div className="patient_form_line" key={line.key}>
            <span className="patient_form_index" aria-hidden="true">
              {index + 1}
            </span>
            <SelectField label="Complaint" options={COMPLAINT_OPTIONS} value={line.complaint} on_change={(complaint) => change_line(line.key, { complaint, doctor_id: '' })} />
            <SelectField
              label="Doctor (shortest line if empty)"
              options={doctor_options(line.complaint)}
              value={line.doctor_id}
              disabled={!line.complaint}
              on_change={(doctor_id) => change_line(line.key, { doctor_id })}
            />
            <IconButton
              icon="close"
              tone="danger"
              label={`Remove consult ${index + 1}`}
              disabled={lines.length === 1}
              onClick={() => set_lines((current) => current.filter((item) => item.key !== line.key))}
            />
          </div>
        ))}
        <p className="patient_form_error">{errors.consults ? format_text(errors.consults) : ''}</p>
        <Row justify="between">
          <Button
            icon="plus"
            disabled={lines.length >= 6}
            onClick={() => {
              set_lines((current) => [...current, { key: next_key.current, complaint: '', doctor_id: '' }]);
              next_key.current += 1;
            }}
          >
            Add Consult
          </Button>
        </Row>
      </fieldset>
    </form>
  );
}

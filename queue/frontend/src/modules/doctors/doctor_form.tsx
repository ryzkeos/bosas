import { useRef, useState, type FormEvent } from 'react';
import { PasswordField } from '../../components/auth/password_field';
import { Button } from '../../components/common/button';
import { FormCell, FormGrid } from '../../components/common/form_grid';
import { Row } from '../../components/common/row';
import { SegmentedControl } from '../../components/common/segmented_control';
import { SelectField } from '../../components/common/select_field';
import { TextField } from '../../components/common/text_field';
import { TimeField } from '../../components/common/time_field';
import { use_toast } from '../../components/common/toast';
import { SPECIALTY_OPTIONS, WEEKDAY_OPTIONS } from '../../shared/constants/option_labels';
import { collect_errors, handle_form_error, required_error, type FormErrors } from '../../shared/utils/form_helpers';
import { format_text } from '../../shared/utils/format_text';
import { input_to_minor, minor_to_input } from '../../shared/utils/formatters';
import type { Doctor, Weekday } from '../../types';
import './doctor_form.css';

interface DoctorFormProps {
  form_id: string;
  initial: Doctor | null;
  on_submit: (body: Record<string, unknown>) => Promise<void>;
  on_busy_change?: (busy: boolean) => void;
}

const ACTIVE_OPTIONS = [
  { value: 'yes', label: 'Active' },
  { value: 'no', label: 'Off' },
];
const LOGIN_OPTIONS = [
  { value: 'no', label: 'No login' },
  { value: 'yes', label: 'Create login' },
];

export function DoctorForm({ form_id, initial, on_submit, on_busy_change }: DoctorFormProps) {
  const { notify } = use_toast();
  const [full_name, set_full_name] = useState(initial?.full_name ?? '');
  const [specialty, set_specialty] = useState<string>(initial?.specialty ?? '');
  const [room, set_room] = useState(initial?.room ?? '');
  const [fee, set_fee] = useState(minor_to_input(initial?.consult_fee_minor));
  const [note, set_note] = useState(initial?.note ?? '');
  const [days, set_days] = useState<Weekday[]>(initial?.schedule_days ?? ['mon', 'tue', 'wed', 'thu', 'fri']);
  const [start_time, set_start_time] = useState(initial?.start_time ?? '08:00');
  const [end_time, set_end_time] = useState(initial?.end_time ?? '17:00');
  const [active, set_active] = useState(initial ? (initial.is_active ? 'yes' : 'no') : 'yes');
  const [login, set_login] = useState('no');
  const [username, set_username] = useState('');
  const [email, set_email] = useState('');
  const [password, set_password] = useState('');
  const [errors, set_errors] = useState<FormErrors>({});
  const busy = useRef(false);

  const toggle_day = (day: Weekday) => {
    set_days((current) => (current.includes(day) ? current.filter((item) => item !== day) : [...current, day]));
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (busy.current) return;
    const rate = input_to_minor(fee);
    const creating_login = !initial && login === 'yes';
    const found = collect_errors({
      full_name: required_error(full_name, 'Name'),
      specialty: specialty ? undefined : 'Pick a specialty',
      consult_fee_minor: rate === undefined || rate === null ? 'Use a valid amount' : undefined,
      schedule_days: days.length === 0 ? 'Pick at least one day' : undefined,
      start_time: required_error(start_time, 'Start time'),
      end_time: required_error(end_time, 'End time') ?? (end_time <= start_time ? 'Pick a time after the start time' : undefined),
      username: creating_login ? required_error(username, 'Username') : undefined,
      email: creating_login ? required_error(email, 'Email') : undefined,
      password: creating_login ? required_error(password, 'Password') : undefined,
    });
    set_errors(found);
    if (Object.keys(found).length > 0) return;
    const body: Record<string, unknown> = {
      full_name,
      specialty,
      room,
      consult_fee_minor: rate,
      note,
      schedule_days: WEEKDAY_OPTIONS.map((option) => option.value).filter((day) => days.includes(day)),
      start_time,
      end_time,
      is_active: active === 'yes',
    };
    if (creating_login) body.account = { username, email, password };
    busy.current = true;
    on_busy_change?.(true);
    try {
      await on_submit(body);
    } catch (error) {
      handle_form_error(error, set_errors, notify, { 'account.username': 'username' });
    } finally {
      busy.current = false;
      on_busy_change?.(false);
    }
  };

  return (
    <form id={form_id} onSubmit={submit} noValidate>
      <FormGrid>
        <FormCell full>
          <TextField label="Doctor Name" name="full_name" value={full_name} on_change={set_full_name} error={errors.full_name} max_length={80} />
        </FormCell>
        <FormCell>
          <SelectField label="Specialty (for queuing)" options={SPECIALTY_OPTIONS} value={specialty} on_change={set_specialty} error={errors.specialty} />
        </FormCell>
        <FormCell>
          <TextField label="Room" name="room" value={room} on_change={set_room} error={errors.room} max_length={40} />
        </FormCell>
        <FormCell full>
          <TextField label="Consult Fee (PHP)" name="fee" type="number" min="0" step="0.01" value={fee} on_change={set_fee} error={errors.consult_fee_minor} />
        </FormCell>
        <FormCell full>
          <fieldset className="doctor_form_days_group">
            <legend className="doctor_form_legend">{format_text('Schedule days')}</legend>
            <Row wrap fill className="doctor_form_days">
              {WEEKDAY_OPTIONS.map((option) => (
                <Button key={option.value} variant={days.includes(option.value) ? 'primary' : 'secondary'} aria-pressed={days.includes(option.value)} onClick={() => toggle_day(option.value)}>
                  {option.label}
                </Button>
              ))}
            </Row>
            <p className="doctor_form_error">{errors.schedule_days ? format_text(errors.schedule_days) : ''}</p>
          </fieldset>
        </FormCell>
        <FormCell>
          <TimeField label="Start Time" value={start_time} on_change={set_start_time} error={errors.start_time} />
        </FormCell>
        <FormCell>
          <TimeField label="End Time" value={end_time} on_change={set_end_time} error={errors.end_time} />
        </FormCell>
        <FormCell full>
          <TextField label="Note" name="note" multiline rows={3} value={note} on_change={set_note} error={errors.note} max_length={300} />
        </FormCell>
        <FormCell full>
          <SegmentedControl label="Status" options={ACTIVE_OPTIONS} value={active} on_change={set_active} />
        </FormCell>
        {initial ? null : (
          <>
            <FormCell full>
              <SegmentedControl label="Doctor login" options={LOGIN_OPTIONS} value={login} on_change={set_login} />
            </FormCell>
            {login === 'yes' ? (
              <>
                <FormCell>
                  <TextField label="Username" name="username" value={username} on_change={set_username} error={errors.username} autocomplete="off" />
                </FormCell>
                <FormCell>
                  <TextField label="Email" name="email" type="email" value={email} on_change={set_email} error={errors.email} autocomplete="off" />
                </FormCell>
                <FormCell full>
                  <PasswordField label="Password" name="password" value={password} on_change={set_password} error={errors.password} autocomplete="new-password" />
                </FormCell>
              </>
            ) : null}
          </>
        )}
      </FormGrid>
    </form>
  );
}

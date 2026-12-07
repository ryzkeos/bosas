import { z } from 'zod';
import { SPECIALTIES, WEEKDAYS } from '../../shared/constants/domain_constants.js';
import { optional_text, required_text, time_string } from '../../shared/validators/common_schema.js';
import { email_rules, password_rules, username_rules } from '../authentication/authentication_schema.js';

const doctor_fields = {
  full_name: required_text('Name', 80),
  specialty: z.enum(SPECIALTIES, { errorMap: () => ({ message: 'Pick a specialty' }) }),
  room: optional_text(40),
  consult_fee_minor: z
    .number({ required_error: 'Use a valid amount', invalid_type_error: 'Use a valid amount' })
    .int('Use a valid amount')
    .min(0, 'Use 0 or more')
    .max(10_000_000, 'Use a smaller amount'),
  note: optional_text(300),
  schedule_days: z.array(z.enum(WEEKDAYS)).min(1, 'Pick at least one day'),
  start_time: time_string,
  end_time: time_string,
  is_active: z.boolean(),
};

export const doctor_create_schema = z.object({
  ...doctor_fields,
  is_active: z.boolean().default(true),
  account: z.object({ username: username_rules, email: email_rules, password: password_rules }).optional(),
});

export const doctor_update_schema = z.object(doctor_fields).partial();

import { z } from 'zod';
import { optional_text, required_text } from '../../shared/validators/common_schema.js';

export const patient_create_schema = z.object({
  full_name: required_text('Name', 80),
  philhealth_number: optional_text(30),
  contact_number: z
    .string({ required_error: 'Contact number is required', invalid_type_error: 'Contact number is required' })
    .trim()
    .regex(/^[0-9+()\-\s]{7,20}$/, 'Use a valid contact number'),
  address: required_text('Address', 160),
  consults: z
    .array(
      z.object({
        complaint: z.string({ required_error: 'Pick a complaint' }).min(1, 'Pick a complaint'),
        doctor_id: z.number().int().positive().nullable().optional(),
      }),
    )
    .min(1, 'Add at least one consult')
    .max(6, 'Use 6 consults or fewer'),
});

export const patients_query_schema = z.object({
  status: z.enum(['unpaid', 'on_process', 'done', 'cancelled']).optional(),
  q: z.string().trim().max(80).optional(),
});

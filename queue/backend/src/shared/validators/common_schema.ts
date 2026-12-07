import { z, ZodError } from 'zod';
import { is_real_date, TIME_PATTERN } from '../utils/date_utils.js';
import { validation_error } from '../../core/errors/app_error.js';
import { DEFAULT_PAGE_SIZE, MAX_PAGE_SIZE } from '../constants/domain_constants.js';

export const date_string = z
  .string({ required_error: 'Pick a date', invalid_type_error: 'Pick a date' })
  .refine(is_real_date, 'Use a valid date');

export const time_string = z
  .string({ required_error: 'Pick a time', invalid_type_error: 'Pick a time' })
  .regex(TIME_PATTERN, 'Use a valid time');

export const required_text = (label: string, max: number) =>
  z
    .string({ required_error: `${label} is required`, invalid_type_error: `${label} is required` })
    .trim()
    .min(1, `${label} is required`)
    .max(max, `Use ${max} characters or fewer`);

export const empty_to_null = (value: unknown) =>
  typeof value === 'string' && value.trim() === '' ? null : value;

export const optional_text = (max: number) =>
  z.preprocess(
    empty_to_null,
    z.string().trim().max(max, `Use ${max} characters or fewer`).nullable().optional(),
  );

export const id_number = (label: string) =>
  z
    .number({ required_error: `Pick ${label}`, invalid_type_error: `Pick ${label}` })
    .int(`Pick ${label}`)
    .positive(`Pick ${label}`);

export const pagination_schema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  page_size: z.coerce.number().int().min(1).max(MAX_PAGE_SIZE).default(DEFAULT_PAGE_SIZE),
});

export function zod_fields(error: ZodError): Record<string, string> {
  const fields: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = String(issue.path[0] ?? 'form');
    if (!(key in fields)) fields[key] = issue.message;
  }
  return fields;
}

export function parse_input<T extends z.ZodTypeAny>(schema: T, data: unknown): z.infer<T> {
  const result = schema.safeParse(data ?? {});
  if (!result.success) {
    throw validation_error('Check the highlighted fields and try again.', zod_fields(result.error));
  }
  return result.data;
}

export const optional_email = z.preprocess(
  empty_to_null,
  z
    .string()
    .trim()
    .toLowerCase()
    .email('Use a valid email')
    .max(120, 'Use 120 characters or fewer')
    .nullable()
    .optional(),
);

export const optional_phone = z.preprocess(
  empty_to_null,
  z
    .string()
    .trim()
    .regex(/^[0-9+()\-\s]{7,20}$/, 'Use a valid phone number')
    .nullable()
    .optional(),
);

export function parse_id(params: unknown): number {
  const result = z.object({ id: z.coerce.number().int().positive() }).safeParse(params);
  if (!result.success) throw validation_error('This link is not valid.');
  return result.data.id;
}

import { z } from 'zod';
import { required_text } from '../../shared/validators/common_schema.js';

export const username_rules = z
  .string({ required_error: 'Username is required' })
  .trim()
  .toLowerCase()
  .min(3, 'Use at least 3 characters')
  .max(30, 'Use 30 characters or fewer')
  .regex(/^[a-z0-9_.]+$/, 'Use letters, numbers, dots, and underscores only');

export const email_rules = z
  .string({ required_error: 'Email is required' })
  .trim()
  .toLowerCase()
  .email('Use a valid email')
  .max(120, 'Use 120 characters or fewer');

export const password_rules = z
  .string({ required_error: 'Password is required' })
  .min(8, 'Use at least 8 characters')
  .max(72, 'Use 72 characters or fewer')
  .regex(/[A-Za-z]/, 'Add at least one letter')
  .regex(/\d/, 'Add at least one number');

export const login_schema = z.object({
  username: z.string({ required_error: 'Username or email is required' }).trim().toLowerCase().min(1, 'Username or email is required'),
  password: z.string({ required_error: 'Password is required' }).min(1, 'Password is required'),
});

export const account_schema = z.object({
  full_name: required_text('Full name', 80),
  username: username_rules,
  email: email_rules,
});

export const password_change_schema = z.object({
  current_password: z.string({ required_error: 'Current password is required' }).min(1, 'Current password is required'),
  new_password: password_rules,
});

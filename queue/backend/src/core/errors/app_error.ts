export type FieldErrors = Record<string, string>;

export class AppError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
    public fields?: FieldErrors,
  ) {
    super(message);
  }
}

export const validation_error = (message: string, fields?: FieldErrors) =>
  new AppError(400, 'validation_error', message, fields);
export const unauthorized = (message = 'Please log in to continue.') =>
  new AppError(401, 'unauthorized', message);
export const forbidden = (message = 'You do not have access to this action.') =>
  new AppError(403, 'forbidden', message);
export const not_found = (message = 'This item was not found.') =>
  new AppError(404, 'not_found', message);
export const conflict = (message: string, fields?: FieldErrors, code = 'conflict') =>
  new AppError(409, code, message, fields);

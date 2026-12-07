import type { FastifyInstance } from 'fastify';
import { ZodError } from 'zod';
import { AppError } from '../errors/app_error.js';
import { zod_fields } from '../../shared/validators/common_schema.js';

export function register_error_handling(app: FastifyInstance): void {
  app.setNotFoundHandler((_request, reply) => {
    reply.status(404).send({ error: { code: 'not_found', message: 'This page was not found.' } });
  });

  app.setErrorHandler((error: unknown, request, reply) => {
    if (error instanceof AppError) {
      return reply
        .status(error.status)
        .send({ error: { code: error.code, message: error.message, fields: error.fields } });
    }
    if (error instanceof ZodError) {
      return reply.status(400).send({
        error: {
          code: 'validation_error',
          message: 'Check the highlighted fields and try again.',
          fields: zod_fields(error),
        },
      });
    }
    const status = (error as { statusCode?: number }).statusCode;
    if (status && status >= 400 && status < 500) {
      return reply
        .status(status)
        .send({ error: { code: 'bad_request', message: 'This request could not be read.' } });
    }
    request.log.error(error);
    return reply
      .status(500)
      .send({ error: { code: 'server_error', message: 'Something went wrong on our side. Try again soon.' } });
  });
}

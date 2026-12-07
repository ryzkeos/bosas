import type { FastifyInstance } from 'fastify';
import { parse_id } from '../../shared/validators/common_schema.js';
import { require_user } from '../../core/middleware/authentication_middleware.js';
import { get_doctor_row } from '../doctors/doctors_service.js';
import { all_lines, call_next, finish_current, line_view, peek_next } from './queues_service.js';

export async function queues_routes(app: FastifyInstance): Promise<void> {
  app.get('/queues', async (request) => all_lines(require_user(request)));

  app.get('/queues/:id', async (request) => {
    require_user(request);
    return { line: line_view(get_doctor_row(parse_id(request.params))) };
  });

  app.get('/queues/:id/peek', async (request) => {
    require_user(request);
    return peek_next(parse_id(request.params));
  });

  app.post('/queues/:id/call', async (request) => ({ line: call_next(parse_id(request.params), require_user(request)) }));

  app.post('/queues/:id/finish', async (request) => ({ line: finish_current(parse_id(request.params), require_user(request)) }));
}

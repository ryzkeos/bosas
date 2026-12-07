import type { FastifyInstance } from 'fastify';
import { parse_id, parse_input } from '../../shared/validators/common_schema.js';
import { require_role, require_user } from '../../core/middleware/authentication_middleware.js';
import { doctor_create_schema, doctor_update_schema } from './doctors_schema.js';
import { create_doctor, delete_doctor, list_doctors, update_doctor } from './doctors_service.js';

export async function doctors_routes(app: FastifyInstance): Promise<void> {
  app.get('/doctors', async (request) => {
    require_user(request);
    return list_doctors();
  });

  app.post('/doctors', async (request, reply) => {
    require_role(request, 'admin');
    reply.status(201);
    return { doctor: await create_doctor(parse_input(doctor_create_schema, request.body)) };
  });

  app.patch('/doctors/:id', async (request) => {
    require_role(request, 'admin');
    const id = parse_id(request.params);
    return { doctor: update_doctor(id, parse_input(doctor_update_schema, request.body)) };
  });

  app.delete('/doctors/:id', async (request) => {
    require_role(request, 'admin');
    delete_doctor(parse_id(request.params));
    return { ok: true };
  });
}

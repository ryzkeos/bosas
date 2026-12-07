import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { parse_id, parse_input } from '../../shared/validators/common_schema.js';
import { require_role, require_user } from '../../core/middleware/authentication_middleware.js';
import { patient_create_schema, patients_query_schema } from './patients_schema.js';
import { cancel_patient, create_patient, get_patient_row, list_patients, lookup_patient, patient_view } from './patients_service.js';

const lookup_schema = z.object({ number: z.string({ required_error: 'Type the patient number' }).trim().min(1, 'Type the patient number') });

export async function patients_routes(app: FastifyInstance): Promise<void> {
  app.get('/patients', async (request) => {
    require_user(request);
    return list_patients(parse_input(patients_query_schema, request.query));
  });

  app.get('/patients/lookup', async (request) => {
    require_role(request, 'admin', 'cashier', 'desk');
    return { patient: lookup_patient(parse_input(lookup_schema, request.query).number) };
  });

  app.get('/patients/:id', async (request) => {
    require_user(request);
    return { patient: patient_view(get_patient_row(parse_id(request.params))) };
  });

  app.post('/patients', async (request, reply) => {
    const user = require_role(request, 'admin', 'desk');
    reply.status(201);
    return { patient: create_patient(parse_input(patient_create_schema, request.body), user) };
  });

  app.delete('/patients/:id', async (request) => {
    require_role(request, 'admin', 'desk');
    cancel_patient(parse_id(request.params));
    return { ok: true };
  });
}

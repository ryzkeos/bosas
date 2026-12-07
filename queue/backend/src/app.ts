import Fastify from 'fastify';
import cors from '@fastify/cors';
import cookie from '@fastify/cookie';
import { register_authentication } from './core/middleware/authentication_middleware.js';
import { register_error_handling } from './core/middleware/error_middleware.js';
import { authentication_routes } from './modules/authentication/authentication_routes.js';
import { board_routes } from './modules/board/board_module.js';
import { doctors_routes } from './modules/doctors/doctors_routes.js';
import { patients_routes } from './modules/patients/patients_routes.js';
import { payments_routes } from './modules/payments/payments_module.js';
import { queues_routes } from './modules/queues/queues_routes.js';
import { staff_routes } from './modules/staff/staff_module.js';

export async function build_app() {
  const app = Fastify({ logger: true, trustProxy: true });
  await app.register(cors, { origin: true, credentials: true, methods: ['GET', 'POST', 'PATCH', 'PUT', 'DELETE', 'OPTIONS'] });
  await app.register(cookie);
  register_error_handling(app);
  register_authentication(app);
  app.get('/api/health', async () => ({ ok: true }));
  await app.register(
    async (api) => {
      await api.register(authentication_routes);
      await api.register(doctors_routes);
      await api.register(staff_routes);
      await api.register(patients_routes);
      await api.register(payments_routes);
      await api.register(queues_routes);
      await api.register(board_routes);
    },
    { prefix: '/api' },
  );
  return app;
}

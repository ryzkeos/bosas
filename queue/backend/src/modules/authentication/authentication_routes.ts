import type { FastifyInstance } from 'fastify';
import { parse_input } from '../../shared/validators/common_schema.js';
import { SESSION_COOKIE_NAME } from '../../config/environment.js';
import { require_user } from '../../core/middleware/authentication_middleware.js';
import { account_schema, login_schema, password_change_schema } from './authentication_schema.js';
import { change_password, end_session, get_me, login, start_session, update_account } from './authentication_service.js';

export async function authentication_routes(app: FastifyInstance): Promise<void> {
  app.post('/auth/login', async (request, reply) => {
    const user = await login(parse_input(login_schema, request.body));
    start_session(request, reply, user.id);
    return get_me(user);
  });

  app.post('/auth/logout', async (request, reply) => {
    end_session(request, reply);
    return { ok: true };
  });

  app.get('/auth/me', async (request) => get_me(require_user(request)));

  app.patch('/auth/account', async (request) => {
    const user = require_user(request);
    return get_me(update_account(user, parse_input(account_schema, request.body)));
  });

  app.post('/auth/password', async (request) => {
    const user = require_user(request);
    await change_password(user, request.cookies[SESSION_COOKIE_NAME], parse_input(password_change_schema, request.body));
    return { ok: true };
  });
}

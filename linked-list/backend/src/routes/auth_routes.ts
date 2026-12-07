import { clear_session_cookie, create_token, is_https, login_limiter, session_cookie, signup_limiter } from '../auth.js';
import { HttpError, send_empty, send_json } from '../http_utils.js';
import type { Router } from '../router.js';
import { insert_activity, touch_last_login } from '../queries.js';
import { check_credentials, create_account, to_public_user } from '../users.js';

export function register_auth_routes(router: Router): void {
  router.add(
    'GET',
    '/api/auth/me',
    async ({ res, user }) => {
      send_json(res, 200, { user });
    },
    { public: true },
  );

  router.add(
    'POST',
    '/api/auth/login',
    async ({ req, res, body }) => {
      const ip = req.socket.remoteAddress ?? 'unknown';
      const email = typeof body.email === 'string' ? body.email.trim().toLowerCase().slice(0, 120) : '';
      const email_key = `email:${email}`;
      if (!login_limiter.is_allowed(ip) || !login_limiter.is_allowed(email_key)) throw new HttpError(429, 'too many attempts. try again later.');
      const password = typeof body.password === 'string' ? body.password : '';
      const matched = email && password ? await check_credentials(email, password) : null;
      if (!matched) {
        login_limiter.record(ip);
        login_limiter.record(email_key);
        throw new HttpError(401, 'invalid email or password');
      }
      login_limiter.clear(ip);
      login_limiter.clear(email_key);
      if (matched.active !== 1) throw new HttpError(403, 'this account is disabled. contact an admin.');
      touch_last_login(matched.id);
      insert_activity(matched.id, matched.name, 'login', '');
      res.setHeader('Set-Cookie', session_cookie(create_token(matched.id), is_https(req)));
      send_json(res, 200, { user: to_public_user({ ...matched, last_login_at: new Date().toISOString() }) });
    },
    { public: true },
  );

  router.add(
    'POST',
    '/api/auth/signup',
    async ({ req, res, body }) => {
      const ip = req.socket.remoteAddress ?? 'unknown';
      if (!signup_limiter.is_allowed(ip)) throw new HttpError(429, 'too many attempts. try again later.');
      signup_limiter.record(ip);
      const created = await create_account(body, 'user');
      touch_last_login(created.id);
      insert_activity(created.id, created.name, 'create_user', 'self sign up');
      res.setHeader('Set-Cookie', session_cookie(create_token(created.id), is_https(req)));
      send_json(res, 201, { user: to_public_user({ ...created, last_login_at: new Date().toISOString() }) });
    },
    { public: true },
  );

  router.add(
    'POST',
    '/api/auth/logout',
    async ({ req, res }) => {
      res.setHeader('Set-Cookie', clear_session_cookie(is_https(req)));
      send_empty(res);
    },
    { public: true, body: false },
  );
}

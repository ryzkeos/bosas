import { createServer, type IncomingMessage, type Server, type ServerResponse } from 'node:http';
import { cookie_name, verify_token } from './auth.js';
import { config } from './config.js';
import { apply_cors } from './cors.js';
import { HttpError, parse_cookies, read_json_body, send_json, set_security_headers } from './http_utils.js';
import { find_user_by_id } from './queries.js';
import { register_admin_routes } from './routes/admin_routes.js';
import { register_auth_routes } from './routes/auth_routes.js';
import { register_catalog_routes } from './routes/catalog_routes.js';
import { register_profile_routes } from './routes/profile_routes.js';
import { register_queue_routes } from './routes/queue_routes.js';
import { register_request_routes } from './routes/request_routes.js';
import { Router } from './router.js';
import { serve_static } from './static_files.js';
import { to_public_user } from './users.js';

const router = new Router();
register_auth_routes(router);
register_queue_routes(router);
register_catalog_routes(router);
register_profile_routes(router);
register_request_routes(router);
register_admin_routes(router);

async function handle_api(req: IncomingMessage, res: ServerResponse, pathname: string): Promise<void> {
  const match = router.find(req.method ?? 'GET', pathname);
  if (!match) throw new HttpError(404, 'not found');
  const user_id = verify_token(parse_cookies(req.headers.cookie)[cookie_name]);
  const found = user_id === null ? undefined : find_user_by_id(user_id);
  const user = found && found.active === 1 ? to_public_user(found) : null;
  if (!match.route.is_public && !user) throw new HttpError(401, 'log in first');
  if (match.route.role && user?.role !== match.route.role) throw new HttpError(403, 'admin access is required for this action');
  const body = match.route.has_body ? await read_json_body(req, match.route.max_body ?? config.max_body_bytes) : {};
  await match.route.handler({ req, res, params: match.params, body, user });
}

export function create_server(): Server {
  return createServer(async (req, res) => {
    set_security_headers(res);
    try {
      const { pathname } = new URL(req.url ?? '/', 'http://localhost');
      if (pathname.startsWith('/api/')) {
        if (apply_cors(req, res)) return;
        await handle_api(req, res, pathname);
      } else if (req.method === 'GET' || req.method === 'HEAD') {
        await serve_static(req, res, pathname);
      } else {
        throw new HttpError(405, 'method not allowed');
      }
    } catch (error) {
      if (res.headersSent) {
        res.end();
        return;
      }
      if (error instanceof HttpError) {
        send_json(res, error.status, { error: error.message });
        return;
      }
      console.error('unhandled error', error);
      send_json(res, 500, { error: 'something went wrong. please try again.' });
    }
  });
}

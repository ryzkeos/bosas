import { ENV } from './config/environment.js';
import './infrastructure/database/database_connection.js';
import { build_app } from './app.js';
import { ensure_admin } from './modules/authentication/authentication_service.js';

const app = await build_app();
if (await ensure_admin()) app.log.warn(`admin created: ${ENV.ADMIN_EMAIL}. change the password in .env`);

try {
  await app.listen({ port: ENV.PORT, host: ENV.HOST });
} catch (error) {
  app.log.error(error);
  process.exit(1);
}

import { ENV } from '../../config/environment.js';
import { ensure_admin } from '../../modules/authentication/authentication_service.js';

const created = await ensure_admin();
console.log(created ? `admin created: ${ENV.ADMIN_NAME}\nlog in with ${ENV.ADMIN_EMAIL} (or admin) and the password ${ENV.ADMIN_PASSWORD}` : 'an admin already exists, nothing to do');

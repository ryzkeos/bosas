import { ENV } from '../../config/environment.js';
import { db } from './database_connection.js';

db.pragma('foreign_keys = OFF');
for (const table of ['operation_log', 'payments', 'consults', 'patients', 'sessions', 'users', 'doctors', 'counters']) {
  db.exec(`DELETE FROM ${table}`);
}
db.exec('DELETE FROM sqlite_sequence');
db.pragma('foreign_keys = ON');
db.exec('VACUUM');
console.log(`database wiped: ${ENV.DATABASE_PATH}\nstop the backend before running this. run npm run seed to create the admin again.`);

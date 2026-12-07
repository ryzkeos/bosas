import { config } from './config.js';
import { close_database, db } from './database.js';
import { seed_sample_data } from './seed_data.js';
import { ensure_admin } from './users.js';

const mode = process.argv[2];
const is_forced = process.argv.includes('--force');

function refuse_in_production(): void {
  if (config.is_production && !is_forced) {
    console.error('refused in production. add --force to continue.');
    process.exit(1);
  }
}

async function seed_admin(): Promise<void> {
  const created = await ensure_admin();
  console.log(created ? 'admin account created' : 'admin account already exists');
  console.log(`  email:    ${config.admin_email}`);
  console.log(`  password: ${config.admin_password}`);
}

async function seed_info(): Promise<void> {
  await seed_admin();
  const songs = seed_sample_data();
  if (songs === null) {
    console.log('the database already has a queue. run npm run seed:reset first to start over.');
    return;
  }
  console.log(`sample queue added with ${songs} songs. the first song is the head, now playing.`);
}

function reset_all(): void {
  refuse_in_production();
  db.exec('DELETE FROM songs; DELETE FROM queues; DELETE FROM song_requests; DELETE FROM activity; DELETE FROM users; DELETE FROM sqlite_sequence;');
  console.log('all data deleted: queues, songs, requests, activity and users');
  console.log('run npm run seed to create the admin account again');
}

try {
  if (mode === 'admin') await seed_admin();
  else if (mode === 'info') await seed_info();
  else if (mode === 'reset') reset_all();
  else {
    console.error('usage: seed.ts admin | info | reset');
    process.exitCode = 1;
  }
} finally {
  close_database();
}

import { db } from './database_connection.js';
import { admin_user, ensure_admin, insert_user } from '../../modules/authentication/authentication_service.js';
import { create_doctor } from '../../modules/doctors/doctors_service.js';
import { pay } from '../../modules/payments/payments_module.js';
import { create_patient } from '../../modules/patients/patients_service.js';
import { call_next, finish_current } from '../../modules/queues/queues_service.js';
import { hash_password } from '../../shared/utils/password_utils.js';

await ensure_admin();
if (db.prepare('SELECT 1 FROM doctors LIMIT 1').get()) {
  console.log('sample information already exists, run npm run seed:reset first');
  process.exit(0);
}
const admin = admin_user();
const all_days = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'] as const;

const doctors = [
  { name: 'Dr. Maria Santos', specialty: 'ear', room: 'Room 101', fee: 50000, start: '08:00', end: '17:00' },
  { name: 'Dr. Paolo Reyes', specialty: 'ear', room: 'Room 102', fee: 60000, start: '13:00', end: '20:00' },
  { name: 'Dr. Ana Lim', specialty: 'nose', room: 'Room 103', fee: 55000, start: '08:00', end: '17:00' },
  { name: 'Dr. Jun Cruz', specialty: 'nose', room: 'Room 104', fee: 65000, start: '13:00', end: '20:00' },
  { name: 'Dr. Liza Tan', specialty: 'throat', room: 'Room 105', fee: 50000, start: '08:00', end: '17:00' },
  { name: 'Dr. Marco Uy', specialty: 'throat', room: 'Room 106', fee: 70000, start: '13:00', end: '20:00' },
] as const;

for (const [index, doctor] of doctors.entries()) {
  await create_doctor({
    full_name: doctor.name,
    specialty: doctor.specialty,
    room: doctor.room,
    consult_fee_minor: doctor.fee,
    note: `${doctor.specialty} specialist`,
    schedule_days: [...all_days],
    start_time: doctor.start,
    end_time: doctor.end,
    is_active: true,
    account: { username: `dr${index + 1}`, email: `dr${index + 1}@local.com`, password: 'doctor777' },
  });
}
insert_user({ username: 'desk', email: 'desk@local.com', password_hash: await hash_password('desk7777'), full_name: 'Rhea Dela Cruz', role: 'desk' });
insert_user({ username: 'cashier', email: 'cashier@local.com', password_hash: await hash_password('cashier777'), full_name: 'Ben Alvarez', role: 'cashier' });

const patients: [string, string, string, string[]][] = [
  ['Dina Lim', '0917 555 0101', 'Valenzuela City', ['Ear pain']],
  ['Eman Tan', '0917 555 0102', 'Caloocan City', ['Blocked nose']],
  ['Faye Uy', '0917 555 0103', 'Malabon City', ['Sore throat']],
  ['Gina Go', '0917 555 0104', 'Valenzuela City', ['Ear pain', 'Blocked nose']],
  ['Hector Ramos', '0917 555 0105', 'Quezon City', ['Ear pain', 'Sinus pain', 'Sore throat']],
  ['Iris Cruz', '0917 555 0106', 'Navotas City', ['Hearing loss']],
  ['Jose Villar', '0917 555 0107', 'Valenzuela City', ['Nosebleed']],
  ['Karla Mendoza', '0917 555 0108', 'Marilao, Bulacan', ['Hoarse voice']],
  ['Leo Santos', '0917 555 0109', 'Valenzuela City', ['Ear discharge', 'Sore throat']],
  ['Mia Torres', '0917 555 0110', 'Caloocan City', ['Sinus pain']],
  ['Nina Aquino', '0917 555 0111', 'Malabon City', ['Ear pain']],
  ['Oscar Pena', '0917 555 0112', 'Valenzuela City', ['Blocked nose']],
];

const created = patients.map(([full_name, contact_number, address, complaints]) =>
  create_patient({ full_name, contact_number, address, consults: complaints.map((complaint) => ({ complaint })) }, admin),
);
const methods = ['cash', 'gcash', 'card'] as const;
for (const [index, patient] of created.slice(0, 10).entries()) {
  const method = methods[index % 3] as (typeof methods)[number];
  pay(method === 'cash' ? { patient_id: patient.id, method, tendered_minor: 200000 } : { patient_id: patient.id, method, reference_number: `REF${1000 + index}` }, admin);
}

const step = (doctor_id: number, finish: boolean) => {
  try {
    call_next(doctor_id, admin);
    if (finish) finish_current(doctor_id, admin);
  } catch {
    return;
  }
};
step(1, true);
step(1, false);
step(3, true);
step(5, true);
step(2, false);
step(4, false);

console.log('sample information added: 6 doctors, 12 patients, payments and queue lines');
console.log('logins: admin@local.com / admin777, desk@local.com / desk7777, cashier@local.com / cashier777, dr1@local.com to dr6@local.com / doctor777');

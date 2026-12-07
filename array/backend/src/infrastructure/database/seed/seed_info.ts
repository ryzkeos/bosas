import bcrypt from "bcryptjs";
import { query_one, run, with_transaction } from "../database_connection";
import { add_rooms, create_room_type, save_hotel } from "../../../modules/hotel/hotel_service";
import { check_out, create_booking } from "../../../modules/bookings/bookings_service";
import { seed_admin } from "./seed_admin";

export const MOCK_USERS = [{ full_name: "Maria Santos", username: "msantos", email: "guest@local.com", phone: "0917 555 0102", role: "customer", password: "customer777" }] as const;

const TYPES: [string, string, number, number][] = [
  ["Standard", "Queen bed, fan and private bath.", 180000, 2],
  ["Deluxe", "King bed, air conditioning and city view.", 320000, 3],
  ["Suite", "Bedroom, living area and a balcony.", 550000, 4],
];
const STAYS: [number, string, string, number, number, number][] = [
  [1, "Ana Reyes", "0917 555 0111", 2, 0, 3],
  [2, "Gio Ramos", "0917 555 0112", 2, 1, 2],
  [4, "Ben Cruz", "0917 555 0113", 3, 0, 4],
  [10, "Carla Santos", "0917 555 0114", 4, 2, 3],
];
const PAST: [number, string, string][] = [[0, "Dina Lopez", "0917 555 0115"], [5, "Eli Torres", "0917 555 0116"], [8, "Faye Navarro", "0917 555 0117"]];

const day = (offset: number) => new Date(Date.now() + offset * 86400000).toISOString().slice(0, 10);

export function seed_info() {
  const admin = seed_admin();
  with_transaction(() => {
    for (const u of MOCK_USERS) run("INSERT OR IGNORE INTO users (full_name, username, email, phone, role, password_hash) VALUES (?,?,?,?,?,?)", u.full_name, u.username, u.email, u.phone, u.role, bcrypt.hashSync(u.password, 12));
    if (query_one("SELECT id FROM rooms LIMIT 1")) return;
    save_hotel({ name: "Sunrise Grand Hotel", tagline: "Rest well in the heart of the city", address: "25 Rizal Avenue", city: "Valenzuela City", contact_number: "02 8123 4567", email: "stay@sunrisegrand.example", description: "A small hotel with twelve rooms, a quiet lobby and a front desk that is open all day.", check_in_time: "14:00", check_out_time: "12:00" });
    const type_ids = TYPES.map(([name, description, price, capacity], order) => create_room_type({ name, description, price_cents: price, capacity, sort_order: order }));
    type_ids.forEach((id) => add_rooms(4, id));
    const admin_id = query_one<{ id: number }>("SELECT id FROM users WHERE email = ?", admin.email)!.id;
    for (const [index, name, phone] of PAST) {
      const { booking } = create_booking({ room_index: index, guest_name: name, contact_number: phone, email: null, address: "10 Mabini Street, Valenzuela City", guests: 1, check_in: day(0), check_out: day(1) }, null);
      check_out((booking as { reference: string }).reference, admin_id);
    }
    for (const [index, name, phone, guests, in_offset, nights] of STAYS) {
      create_booking({ room_index: index, guest_name: name, contact_number: phone, email: null, address: "10 Mabini Street, Valenzuela City", guests, check_in: day(in_offset), check_out: day(in_offset + nights) }, null);
    }
  });
  const count = (table: string) => query_one<{ n: number }>(`SELECT COUNT(*) n FROM ${table}`)!.n;
  return { admin, users: MOCK_USERS, counts: { room_types: count("room_types"), rooms: count("rooms"), bookings: count("bookings") } };
}

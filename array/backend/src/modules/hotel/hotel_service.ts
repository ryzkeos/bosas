import { query_all, query_one, run, with_transaction } from "../../infrastructure/database/database_connection";
import { bad_request, conflict, not_found } from "../../core/errors/application_error";
import { MAX_ROOMS } from "../../shared/constants/user_roles";

export interface RoomRow {
  id: number; index: number; room_no: string; type_id: number; type_name: string; price_cents: number; capacity: number;
  status: string; note: string | null; reference: string | null; guest_name: string | null; check_in: string | null; check_out: string | null;
}

const ROOM_SELECT = `SELECT r.id, r.slot_index AS "index", r.room_no, r.type_id, t.name AS type_name, t.price_cents, t.capacity, r.status, r.note,
  b.reference, b.guest_name, b.check_in, b.check_out
  FROM rooms r JOIN room_types t ON t.id = r.type_id LEFT JOIN bookings b ON b.room_id = r.id AND b.status = 'booked'`;

export function write_operation(operation: string, message: string, user_id: number | null): string {
  run("INSERT INTO operation_logs (user_id, operation, message) VALUES (?,?,?)", user_id, operation, message);
  return message;
}

export function list_operations(limit: number) {
  return query_all("SELECT id, operation, message, created_at FROM operation_logs ORDER BY id DESC LIMIT ?", limit);
}

export function get_hotel() {
  const settings = query_one("SELECT name, tagline, address, city, contact_number, email, description, check_in_time, check_out_time FROM hotel_settings WHERE id = 1") ?? null;
  const room_types = query_all("SELECT t.id, t.name, t.description, t.price_cents, t.capacity, t.sort_order, (SELECT COUNT(*) FROM rooms r WHERE r.type_id = t.id) AS room_count FROM room_types t ORDER BY t.sort_order, t.name");
  return { settings, room_types };
}

export function save_hotel(input: Record<string, string | null>) {
  run(
    `INSERT INTO hotel_settings (id, name, tagline, address, city, contact_number, email, description, check_in_time, check_out_time, updated_at) VALUES (1,?,?,?,?,?,?,?,?,?,?)
     ON CONFLICT(id) DO UPDATE SET name = excluded.name, tagline = excluded.tagline, address = excluded.address, city = excluded.city, contact_number = excluded.contact_number,
       email = excluded.email, description = excluded.description, check_in_time = excluded.check_in_time, check_out_time = excluded.check_out_time, updated_at = excluded.updated_at`,
    input.name, input.tagline, input.address, input.city, input.contact_number, input.email, input.description, input.check_in_time, input.check_out_time, new Date().toISOString(),
  );
}

export function list_rooms(include_guest: boolean): RoomRow[] {
  const rows = query_all<RoomRow>(`${ROOM_SELECT} ORDER BY r.slot_index`);
  return include_guest ? rows : rows.map((row) => ({ ...row, reference: null, guest_name: null, check_in: null, check_out: null }));
}

export function room_by_index(index: number): RoomRow {
  const row = query_one<RoomRow>(`${ROOM_SELECT} WHERE r.slot_index = ?`, index);
  if (!row) throw not_found(`Room At Index ${index}`);
  return row;
}

export function create_room_type(input: { name: string; description: string | null; price_cents: number; capacity: number; sort_order: number }): number {
  return run("INSERT INTO room_types (name, description, price_cents, capacity, sort_order) VALUES (?,?,?,?,?)", input.name, input.description, input.price_cents, input.capacity, input.sort_order).id;
}

export function update_room_type(id: number, input: Partial<{ name: string; description: string | null; price_cents: number; capacity: number; sort_order: number }>) {
  const current = query_one<{ name: string; description: string | null; price_cents: number; capacity: number; sort_order: number }>("SELECT name, description, price_cents, capacity, sort_order FROM room_types WHERE id = ?", id);
  if (!current) throw not_found("Room Type");
  run("UPDATE room_types SET name = ?, description = ?, price_cents = ?, capacity = ?, sort_order = ? WHERE id = ?", input.name ?? current.name, input.description === undefined ? current.description : input.description, input.price_cents ?? current.price_cents, input.capacity ?? current.capacity, input.sort_order ?? current.sort_order, id);
}

export function delete_room_type(id: number) {
  if (!query_one("SELECT id FROM room_types WHERE id = ?", id)) throw not_found("Room Type");
  if (query_one("SELECT id FROM rooms WHERE type_id = ? LIMIT 1", id)) throw conflict("Rooms still use this type. Move them to another type first", "type_in_use");
  run("DELETE FROM room_types WHERE id = ?", id);
}

export function add_rooms(count: number, type_id: number): number[] {
  if (!query_one("SELECT id FROM room_types WHERE id = ?", type_id)) throw bad_request("Room Type Not Found", { type_id: "Choose A Valid Type" });
  return with_transaction(() => {
    const total = query_one<{ n: number }>("SELECT COUNT(*) n FROM rooms")?.n ?? 0;
    if (total + count > MAX_ROOMS) throw bad_request(`The hotel can have at most ${MAX_ROOMS} rooms`, { count: `Use ${MAX_ROOMS - total} Or Less` });
    const last = query_one<{ room_no: string }>("SELECT room_no FROM rooms ORDER BY slot_index DESC LIMIT 1")?.room_no;
    let next = (parseInt(last ?? "", 10) || 100) + 1;
    const indexes: number[] = [];
    for (let i = 0; i < count; i++) {
      while (query_one("SELECT id FROM rooms WHERE room_no = ?", String(next))) next += 1;
      run("INSERT INTO rooms (slot_index, room_no, type_id) VALUES (?,?,?)", total + i, String(next), type_id);
      indexes.push(total + i);
      next += 1;
    }
    return indexes;
  });
}

export function remove_last_room(): { index: number; room_no: string } {
  return with_transaction(() => {
    const last = query_one<{ id: number; slot_index: number; room_no: string; status: string }>("SELECT id, slot_index, room_no, status FROM rooms ORDER BY slot_index DESC LIMIT 1");
    if (!last) throw not_found("Room");
    if (last.status !== "vacant") throw conflict(`Room ${last.room_no} is not vacant, so it cannot be removed`, "room_in_use");
    run("UPDATE bookings SET room_id = NULL WHERE room_id = ?", last.id);
    run("DELETE FROM rooms WHERE id = ?", last.id);
    return { index: last.slot_index, room_no: last.room_no };
  });
}

export function update_room(index: number, input: { room_no?: string; type_id?: number }) {
  const room = room_by_index(index);
  if (input.type_id !== undefined && !query_one("SELECT id FROM room_types WHERE id = ?", input.type_id)) throw bad_request("Room Type Not Found", { type_id: "Choose A Valid Type" });
  run("UPDATE rooms SET room_no = ?, type_id = ? WHERE id = ?", input.room_no ?? room.room_no, input.type_id ?? room.type_id, room.id);
}

export function set_maintenance(index: number, on: boolean, note: string | null) {
  const room = room_by_index(index);
  if (on && room.status !== "vacant") throw conflict(`Room ${room.room_no} must be vacant before maintenance`, "room_in_use");
  if (!on && room.status !== "maintenance") throw conflict(`Room ${room.room_no} is not under maintenance`, "not_maintenance");
  run("UPDATE rooms SET status = ?, note = ? WHERE id = ?", on ? "maintenance" : "vacant", on ? note : null, room.id);
  return room;
}

export function linear_search(name: string) {
  const rooms = list_rooms(true);
  const needle = name.trim().toLowerCase();
  let checks = 0;
  for (const room of rooms) {
    checks += 1;
    if (room.status === "occupied" && room.guest_name?.toLowerCase().includes(needle)) return { found: true, index: room.index, checks, total: rooms.length, room };
  }
  return { found: false, index: null, checks, total: rooms.length, room: null };
}

export function traverse() {
  const rooms = list_rooms(false);
  const count = { visited: 0, vacant: 0, occupied: 0, maintenance: 0 };
  for (const room of rooms) {
    count.visited += 1;
    if (room.status === "vacant") count.vacant += 1;
    else if (room.status === "occupied") count.occupied += 1;
    else count.maintenance += 1;
  }
  return count;
}

export type UserRole = "admin" | "customer";
export type RoomStatus = "vacant" | "occupied" | "maintenance";
export type BookingStatus = "booked" | "checked_out" | "cancelled";

export interface Profile {
  id: number; full_name: string; username: string; email: string; phone: string | null; role: UserRole;
  last_login_at: string | null; created_at: string; avatar_version: string | null;
}
export interface UserRecord extends Profile { is_active: number }
export interface Room {
  id: number; index: number; room_no: string; type_id: number; type_name: string; price_cents: number; capacity: number;
  status: RoomStatus; note: string | null; reference: string | null; guest_name: string | null; check_in: string | null; check_out: string | null;
}
export interface RoomType { id: number; name: string; description: string | null; price_cents: number; capacity: number; sort_order: number; room_count: number }
export interface HotelSettings {
  name: string; tagline: string | null; address: string; city: string; contact_number: string; email: string | null;
  description: string | null; check_in_time: string; check_out_time: string;
}
export interface HotelInfo { settings: HotelSettings | null; room_types: RoomType[] }
export interface Booking {
  id: number; reference: string; room_index: number; room_no: string; type_name: string; price_cents: number; guest_name: string;
  contact_number: string; email: string | null; address: string; guests: number; check_in: string; check_out: string; nights: number;
  total_cents: number; status: BookingStatus; created_at: string; checked_out_at: string | null; cancelled_at: string | null; user_id: number | null;
}
export interface TraverseResult { visited: number; vacant: number; occupied: number; maintenance: number }
export interface SearchResult { found: boolean; index: number | null; checks: number; total: number; room: Room | null }
export interface OperationEntry { id: number; operation: string; message: string; created_at: string }
export interface BookingSummary { bookings: number; revenue_cents: number; active: number; checked_out: number; cancelled: number }
export interface AuditEntry {
  id: number; action: string; entity: string; entity_id: number | null; details: string | null;
  ip_address: string | null; created_at: string; user_name: string | null; user_role: UserRole | null;
}
export interface Paged<T> { data: T[]; meta: { page: number; page_size: number; total: number } }

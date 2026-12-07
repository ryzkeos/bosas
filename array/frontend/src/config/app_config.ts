import type { UserRole } from "@/types/api";

export const APP_NAME = "Hotel Booking";
export const APP_TAGLINE = "Comfortable rooms, simple booking, and a front desk that keeps every stay on track.";

export type NavRole = UserRole | "guest";
export interface NavItem { href: string; label: string; icon: string; roles: NavRole[] }

export const NAV_ITEMS: NavItem[] = [
  { href: "/", label: "Rooms", icon: "bed", roles: ["guest", "customer", "admin"] },
  { href: "/bookings", label: "My Bookings", icon: "receipt", roles: ["customer"] },
  { href: "/admin", label: "Front Desk", icon: "grid", roles: ["admin"] },
  { href: "/admin/bookings", label: "Bookings", icon: "receipt", roles: ["admin"] },
  { href: "/admin/hotel", label: "Hotel Info", icon: "layers", roles: ["admin"] },
  { href: "/admin/room_types", label: "Room Types", icon: "tag", roles: ["admin"] },
  { href: "/admin/rooms", label: "Manage Rooms", icon: "bed", roles: ["admin"] },
  { href: "/users", label: "Users", icon: "users", roles: ["admin"] },
  { href: "/audit_logs", label: "Activity", icon: "clock", roles: ["admin"] },
];

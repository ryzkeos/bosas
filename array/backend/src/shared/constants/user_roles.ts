export const USER_ROLES = ["admin", "customer"] as const;
export type UserRole = (typeof USER_ROLES)[number];
export const ROOM_STATUSES = ["vacant", "occupied", "maintenance"] as const;
export type RoomStatus = (typeof ROOM_STATUSES)[number];
export const BOOKING_STATUSES = ["booked", "checked_out", "cancelled"] as const;
export type BookingStatus = (typeof BOOKING_STATUSES)[number];
export const MAX_NIGHTS = 60;
export const MAX_ROOMS = 200;

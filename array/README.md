# Hotel Booking

Room booking and front desk system for small hotels.

## About

Hotel Booking lets guests browse rooms, book a stay and get a receipt with a reference number like BK1001. The reference number is used to find or cancel a booking, and other guests' names are never shown.

The front desk sees every room with its status (available, occupied, maintenance) and can book, edit a guest name, check out, search for a guest, move a guest to another room and set maintenance. Admins also set up the hotel information, room types, prices and the number of rooms. Every account has a profile page with an editable name, email, phone, password and photo.

Recent activity is shown on each screen, newest first. Rooms are kept in a fixed list internally, and each room is shown by its room number.

## Usage

1. Follow `INSTALLATION.md` to install and start the backend and frontend.
2. `npm run seed` creates the admin account.
3. `npm run seed:info` loads a mock hotel with twelve rooms.
4. `npm run seed:reset` wipes everything.

## Credits

Author: ryzkeos
Published: 2026-12-03

## Version History

### v0.2 (2026-12-07)

- Refreshed design with a hotel hero, room cards, status filters and a recent activity feed.
- Plain room and guest wording on every screen and in the activity messages.
- Shared room browser and stats used by the guest and front desk screens.
- Removed unused styles.

### v0.1 (2026-12-03)

- First version with the guest screen, the admin front desk, the receipt, the room and price setup, and the operation log.

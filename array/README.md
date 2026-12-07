# Hotel Booking

Hotel booking system where every room is an item in an array.

## About

Hotel Booking helps the front desk view rooms, book and check out guests, and find a guest's room. The hotel has a fixed number of rooms, so the rooms are kept in an array, and each room has its own index starting at 0.

The array operations are shown on the screen. Access views a room by its index, update assigns a guest to a vacant room, delete checks a guest out and marks the room vacant, search checks the rooms one by one to find a guest, and traverse visits all rooms to count the vacant ones. Every action is written to an operation log, newest first.

The guest screen shows the room availability without showing the names of other guests. A guest picks a vacant room, enters the complete details, the check-in date and until when the guest will stay, and gets a receipt with a reference number like BK1001. The reference number is used to find or cancel the booking.

The admin screen shows the guests by room and has the book, edit guest name, check out, search guest, transfer guest and set maintenance operations. The admin inputs the hotel information, adjusts the number of rooms and the price, and connects each room to a room type. Every account has a profile page with an editable name, email, phone, a password change and a photo.

The database starts empty. `npm run seed` creates the admin account, `npm run seed:info` loads a mock hotel with twelve rooms, and `npm run seed:reset` wipes everything. The setup steps are in `INSTALLATION.md`.

## Credits

Author: ryzkeos
Published: 2026-12-03

## Version History

### v0.1 (2026-12-03)

- First version with the guest screen, the admin front desk, the receipt, the room and price setup, and the operation log.

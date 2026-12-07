# Next Patient

An ear, nose and throat clinic where every doctor serves patients in the order they arrived.

## About

Next Patient runs the waiting line of an ENT clinic. A patient registers at the information desk, pays at the cashier, and then joins the line of the doctor who handles the complaint. When the doctor is ready, one press of Call next patient takes the person at the front of the line, and the patient number shows up on the waiting board in the lobby.

Every doctor has their own line, and each line is a first in, first out queue written for this project as a linked list. Patients join at the rear, the front patient is served first, and the system has no emergency priority. The queue supports enqueue, dequeue, peek, is empty and size, and the page shows them as Call next patient, Peek next and Queue status. Each step is also written to an operation log, newest first.

A patient can have more than one consult, for example an ear complaint and a throat complaint. Each consult goes to the line of a doctor with the matching specialty who is on duty today, and the line with the fewest waiting patients is picked unless the desk chooses a doctor. A patient is never called by two doctors at the same time. If the front patient is with another doctor, that patient keeps their place and the next one is called.

The roles are:

- admin: adds doctors with their specialty, fee and schedule, and creates the desk and cashier accounts
- information desk: registers patients and their consults and hands out the patient number
- cashier: finds a patient by number, collects the payment and prints the receipt, which places the patient in the lines
- doctor: sees their own line, calls the next patient and finishes the consult

The waiting board at `/board` needs no login. It shows the number being served and the next numbers for each doctor, plus an On process and a Done column, and refreshes by itself.

The shared pieces (logo, fields, tables, rows, popovers, toasts) come from the earlier queue project and are listed in `docs/queue/SHARED_RESOURCES.md`. How to run it is in `docs/queue/INSTALLATION.md`.

## Credits

Author: ryzkeos
Published: 2026-12-03

## Version history

### v0.2 (2026-12-07)

- Added the On process and Done columns to the waiting board.

### v0.1 (2026-12-03)

- Added the admin pages for doctors and staff, the information desk, the payment desk and the receipt.
- Added one first in, first out line per doctor with call next, peek, finish, queue status and the operation log.
- Added the public waiting board and the demo information for the presentation.

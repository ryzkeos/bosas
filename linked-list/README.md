# Mic Queue

Karaoke Songs System

## About

Mic Queue manages karaoke song reservations with a singly linked list. Every reserved song is a node that holds its own data and one link to the next song. The queue remembers only its head, the song now playing, so songs are added or removed by changing links without shifting the other songs.

- Reserve: adds a song at the end of the list
- Priority: adds a song right after the head so it plays next
- Finish Or Skip: deletes the head
- Cancel: deletes a song by title
- Search: finds a song by title
- Traverse: visits the songs in order
- Catalog: songs are grouped by artist and can be filtered by genre, then chosen or dropped into the queue
- Now Playing: a player card with the current song, time on stage and who is up next, with an idle state when the stage is free
- Catalog tab: browse every song with search and genre filters
- Profile tab: everyone can upload a profile photo (edit icon on the avatar), edit their name and email, change their password, see their stats and manage their song requests
- Song requests: standard users request a song from the catalog or the queue, and can cancel it while it is pending
- Admin tab: admin only, split into Overview, Requests, Accounts and Activity. Rename or clear the queue, approve (or play next) and reject requests, create, edit, disable and delete accounts, reset passwords and search the activity log
- Roles: admins manage everything, standard users view the queue and send requests

## Usage

1. Log in with the admin account, or press Sign Up to create a standard user account. Admins can add more accounts from the Admin tab.
2. Choose a song in the catalog, or drag it onto the queue. To add a song that is not in the catalog, type its title and fill in the artist and genre.
3. Enter the singer, then press Reserve or Priority.
4. Type or select a song title to Search or Cancel it.
5. Press Finish Or Skip when the current song is done, or Traverse to walk the list.
6. Standard users press Request A Song. Admins review it in Admin, Requests.
7. Open My Profile from the name menu to update details or change the password.

Setup, seed commands and ports are in [INSTALLATION.md](../docs/linked-list/INSTALLATION.md).

## Credits

Author: ryzkeos
Published: December 5, 2026
Built with React, TypeScript, Vite, Node.js and SQLite. Song titles, artists and singers are made up. The backend and shared components come from the Creamline Deck project.

## Version History

- v0.1: first release with auth, song catalog, queue operations, memory view and guide
- v0.2: roles with admin only queue changes, admin tab, catalog tab, new now playing player, cleaner labels, memory and guide removed
- v0.3: profile page, song requests, admin console tabs, account edit, disable and password reset, searchable activity log
- v0.4: profile photo upload
- v0.5: sign up page for standard user accounts
- v0.6: admins can reserve songs that are not in the catalog

# Shared resources

## Backend (`linked-list/backend/src`)

- `linked_list.ts`: the only place that changes `queues.head_id` and `songs.next_id`. Exports get_queue, traverse, insert_song (tail or after a song), remove_song, search_song, verify_queue. Every change runs in a transaction and returns a pointer `trace`
- `database.ts`: the only place that opens sqlite, with migrations by `PRAGMA user_version`
- `queries.ts`: every sql statement, including users, roles and the activity log
- `router.ts`: route options `public`, `body` and `role`. Use `role: 'admin'` for any route that changes data
- `validate.ts`: req_text, opt_text, opt_int, req_int, parse_id, check_song_input, check_placement
- `routes/queue_routes.ts`: GET /api/queue, POST /api/queue/songs, finish, search, cancel (changes are admin only and are logged). Exports current_queue_id and queue_payload
- `routes/admin_routes.ts`: admin only overview, paged activity with action and text filters, users (create, edit name, email, role and active, reset password, delete), song request inbox (approve with optional play next, reject), queue rename and clear
- `routes/profile_routes.ts`: GET and PATCH /api/profile, POST /api/profile/password (rate limited, needs the current password)
- `avatar_utils.ts`: decode_avatar checks a jpeg, png or webp data url (magic bytes, 150 KB). Photos live in `users.avatar`, the public user only exposes `avatar_updated_at`, and the image is served by GET /api/users/:id/avatar
- `routes/request_routes.ts`: any logged in user lists, creates and cancels their own song requests (five pending at most)
- `seed.ts`, `seed_data.ts`: `seed`, `seed:info`, `seed:reset`

## Frontend (`linked-list/frontend/src`)

- `lib/api.ts`: the only place that calls fetch
- `lib/catalog.ts`: song catalog and genre labels
- `context/ui_context.tsx`: notify (toasts) and confirm. Never use window.alert or window.confirm
- `context/workspace_context.tsx`: the queue payload and the chosen song title
- `components/node_chain.tsx`: the chain of song nodes, drop targets and traverse highlight
- `components/catalog_sidebar.tsx`: genre filter and draggable catalog
- `components/now_playing.tsx`: the player card, with live and idle states
- `components/button.tsx`: Button labels sit in `.button_label` so they can collapse to icon only
- `pages/catalog_view.tsx`, `pages/admin_view.tsx`, `pages/profile_view.tsx`: the Catalog, Admin and Profile pages
- `hooks/use_remote.ts`: loads data with loading, error and quiet reload states. Use it with `components/remote_boundary.tsx`
- `components/admin/*`: overview, requests, accounts and activity panels, plus the account and reset password modals
- `components/request_table.tsx`, `request_song_modal.tsx`: shared by the profile, the catalog, the queue and the admin inbox
- `components/segmented_tabs.tsx`, `pager.tsx`, `stat_card.tsx`, `status_tag.tsx`, `avatar.tsx`, `profile_forms.tsx`: small shared pieces
- `lib/activity.ts`: activity action labels
- `lib/image.ts`, `components/photo_modal.tsx`: crops a chosen picture to a 256 px square in the browser before upload. Use `avatar_url` and `Avatar` to show a photo

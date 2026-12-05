# Shared resources

## Backend (`linked-list/backend/src`)

- `linked_list.ts`: the only place that changes `queues.head_id` and `songs.next_id`. Exports get_queue, traverse, insert_song (tail or after a song), remove_song, search_song, verify_queue. Every change runs in a transaction and returns a pointer `trace`
- `database.ts`: the only place that opens sqlite, with migrations by `PRAGMA user_version`
- `queries.ts`: every sql statement
- `validate.ts`: req_text, opt_text, opt_int, req_int, parse_id, check_song_input, check_placement
- `routes/queue_routes.ts`: GET /api/queue, POST /api/queue/songs, finish, search, cancel
- `seed.ts`, `seed_data.ts`: `seed`, `seed:info`, `seed:reset`

## Frontend (`linked-list/frontend/src`)

- `lib/api.ts`: the only place that calls fetch
- `lib/catalog.ts`: song catalog and genre labels
- `context/ui_context.tsx`: notify (toasts) and confirm. Never use window.alert or window.confirm
- `context/workspace_context.tsx`: the queue payload and the chosen song title
- `components/node_chain.tsx`: the chain of song nodes, drop targets and traverse highlight
- `components/catalog_sidebar.tsx`: genre filter and draggable catalog

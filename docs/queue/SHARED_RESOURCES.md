# Next Patient shared resources

Reuse these before writing new ones.

## Frontend (`queue/frontend/src`)

- Tokens and base styles: `styles/tokens.css`, `styles/base.css`
- Common components: `button`, `icon_button`, `icon`, `logo`, `text_field`, `select_field`, `segmented_control`, `time_field`, `popover`, `form_grid`, `form_modal`, `modal`, `confirm_dialog`, `toast`, `banner`, `table_wrapper`, `row` (with `fill` and `equal`), `page_head`, `section_head`, `status_tag`, `marquee`, `responsive_label`, `skeleton`, `empty_state`, `error_state`, `async_view`, `avatar`
- Auth and navigation: `auth_card`, `password_field`, `auth_showcase`, `app_header`, `section_nav`, `profile_menu`
- Domain parts: `patient_form`, `ticket_view`, `receipt_view`, `doctor_lane`, `doctor_form`, `staff_forms`, `account_form`, `password_form`
- Hooks: `use_async` (with a silent `refresh`), `use_refresh`, `use_debounce`
- Utils: `format_text`, `formatters`, `form_helpers`
- Services: `api_service`, `data_services`

## Backend (`queue/backend/src`)

- Queue data structure: `shared/data_structures/queue.ts` (linked list with `dequeue_first_match`)
- Validation and errors: `shared/validators/common_schema.ts`, `core/errors/app_error.ts`
- Auth: `core/middleware/authentication_middleware.ts`, `modules/authentication`
- Database helpers: `next_counter` and `write_log` in `infrastructure/database/database_connection.ts`

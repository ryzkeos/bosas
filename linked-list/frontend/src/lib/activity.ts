export const action_labels: Record<string, string> = {
  login: 'Logged In',
  reserve: 'Reserved A Song',
  priority: 'Added A Priority Song',
  finish: 'Finished A Song',
  cancel: 'Cancelled A Song',
  rename_queue: 'Renamed The Queue',
  clear_queue: 'Cleared The Queue',
  create_user: 'Created An Account',
  update_user: 'Updated An Account',
  change_role: 'Changed A Role',
  delete_user: 'Deleted An Account',
  reset_password: 'Reset A Password',
  update_profile: 'Updated Profile',
  change_password: 'Changed Password',
  request_song: 'Requested A Song',
  cancel_request: 'Cancelled A Request',
  approve_request: 'Approved A Request',
  reject_request: 'Rejected A Request',
  add_catalog_song: 'Added A Catalog Song',
  remove_catalog_song: 'Removed A Catalog Song',
};

export const action_options: { value: string; label: string }[] = [{ value: '', label: 'All Actions' }, ...Object.entries(action_labels).map(([value, label]) => ({ value, label }))];

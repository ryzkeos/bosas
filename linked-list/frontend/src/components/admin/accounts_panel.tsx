import { useState } from 'react';
import { use_auth } from '../../context/auth_context';
import { use_ui } from '../../context/ui_context';
import { use_remote } from '../../hooks/use_remote';
import { api, error_message } from '../../lib/api';
import { format_last_seen } from '../../lib/format';
import type { User } from '../../lib/types';
import { Button, IconButton } from '../button';
import { RemoteBoundary } from '../remote_boundary';
import { ActiveTag, RoleTag } from '../status_tag';
import { AccountModal } from './account_modal';
import { ResetPasswordModal } from './reset_password_modal';

export function AccountsPanel({ onChanged }: { onChanged: () => void }) {
  const { user } = use_auth();
  const { notify, confirm } = use_ui();
  const { state, reload, retry } = use_remote(async () => (await api.admin_users()).users);
  const [editor, set_editor] = useState<User | 'new' | null>(null);
  const [resetting, set_resetting] = useState<User | null>(null);
  const [busy, set_busy] = useState<number | null>(null);

  const refresh = async () => {
    await reload();
    onChanged();
  };

  const remove = async (target: User) => {
    const approved = await confirm({ title: 'Delete Account', message: `${target.name} will no longer be able to log in. Their song requests are deleted too.`, confirm_label: 'Delete', danger: true });
    if (!approved) return;
    set_busy(target.id);
    try {
      await api.delete_user(target.id);
      notify('success', 'Account Deleted');
    } catch (error) {
      notify('error', error_message(error));
    } finally {
      await refresh();
      set_busy(null);
    }
  };

  return (
    <section className="panel" aria-labelledby="accounts_title">
      <header className="panel_head">
        <div className="panel_heading">
          <h2 id="accounts_title" className="section_title">
            Accounts
          </h2>
          <p className="panel_sub">Edit Details, Roles And Access, Or Reset A Password</p>
        </div>
        <Button variant="primary" icon="plus" onClick={() => set_editor('new')}>
          Add Account
        </Button>
      </header>
      <RemoteBoundary state={state} title="Accounts" onRetry={retry} skeleton_height="12rem">
        {(users) => (
          <div className="table_wrap">
            <table className="data_table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Role</th>
                  <th>Status</th>
                  <th>Last Login</th>
                  <th className="align_center">Actions</th>
                </tr>
              </thead>
              <tbody>
                {users.map((item) => {
                  const is_self = item.id === user?.id;
                  return (
                    <tr key={item.id}>
                      <td className="cell_truncate" title={item.name}>
                        {item.name}
                        {is_self ? <span className="role_tag you_tag">You</span> : null}
                      </td>
                      <td className="cell_truncate" title={item.email}>
                        {item.email}
                      </td>
                      <td>
                        <RoleTag role={item.role} />
                      </td>
                      <td>
                        <ActiveTag active={item.active} />
                      </td>
                      <td className="nowrap">{format_last_seen(item.last_login_at)}</td>
                      <td className="align_center">
                        <span className="row_actions">
                          <IconButton icon="edit" label={`Edit ${item.name}`} disabled={busy !== null} onClick={() => set_editor(item)} />
                          <IconButton icon="key" label={`Reset Password For ${item.name}`} disabled={busy !== null} onClick={() => set_resetting(item)} />
                          <IconButton icon="trash" label={`Delete ${item.name}`} disabled={busy !== null || is_self} onClick={() => void remove(item)} />
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </RemoteBoundary>

      {editor ? (
        <AccountModal
          account={editor === 'new' ? null : editor}
          is_self={editor !== 'new' && editor.id === user?.id}
          onClose={() => set_editor(null)}
          onSaved={(message) => {
            set_editor(null);
            notify('success', message);
            void refresh();
          }}
        />
      ) : null}

      {resetting ? (
        <ResetPasswordModal
          account={resetting}
          onClose={() => set_resetting(null)}
          onDone={() => {
            set_resetting(null);
            notify('success', 'Password Reset');
            onChanged();
          }}
        />
      ) : null}
    </section>
  );
}

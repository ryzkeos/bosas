import { useCallback, useEffect, useState } from 'react';
import { Button, IconButton } from '../components/button';
import { PasswordField, SelectField, TextField } from '../components/fields';
import { Icon, type IconName } from '../components/icons';
import { Modal } from '../components/modal';
import { Skeleton, StatePanel } from '../components/state_panel';
import { use_auth } from '../context/auth_context';
import { use_ui } from '../context/ui_context';
import { use_workspace } from '../context/workspace_context';
import { api, error_message } from '../lib/api';
import { format_stamp, plural } from '../lib/format';
import type { AdminOverview, Role, User } from '../lib/types';

const capabilities: { icon: IconName; title: string; text: string }[] = [
  { icon: 'list', title: 'Run The Queue', text: 'Reserve songs, give priority, search, cancel, traverse and finish or skip the playing song.' },
  { icon: 'edit', title: 'Rename The Queue', text: 'Change the name shown at the top of the queue.' },
  { icon: 'trash', title: 'Clear The Queue', text: 'Remove every reserved song at once to start a fresh session.' },
  { icon: 'users', title: 'Create Accounts', text: 'Add admin or standard user accounts with their own login.' },
  { icon: 'shield', title: 'Manage Roles', text: 'Promote or demote accounts. At least one admin always remains.' },
  { icon: 'clock', title: 'Review Activity', text: 'See who changed the queue or the accounts, and when.' },
];

const role_options: { value: Role; label: string }[] = [
  { value: 'user', label: 'Standard User' },
  { value: 'admin', label: 'Administrator' },
];

const action_labels: Record<string, string> = {
  login: 'Logged In',
  reserve: 'Reserved A Song',
  priority: 'Added A Priority Song',
  finish: 'Finished A Song',
  cancel: 'Cancelled A Song',
  rename_queue: 'Renamed The Queue',
  clear_queue: 'Cleared The Queue',
  create_user: 'Created An Account',
  change_role: 'Changed A Role',
  delete_user: 'Deleted An Account',
};

type Remote<T> = { status: 'loading' } | { status: 'error'; message: string } | { status: 'ready'; data: T };

export function AdminView() {
  const { user } = use_auth();
  const { notify, confirm } = use_ui();
  const { queue, apply } = use_workspace();
  const [overview, set_overview] = useState<Remote<AdminOverview>>({ status: 'loading' });
  const [users, set_users] = useState<User[]>([]);
  const [queue_name, set_queue_name] = useState('');
  const [busy, set_busy] = useState<string | null>(null);
  const [adding, set_adding] = useState(false);

  const load = useCallback(async () => {
    try {
      const [next_overview, next_users] = await Promise.all([api.admin_overview(), api.admin_users()]);
      set_overview({ status: 'ready', data: next_overview });
      set_users(next_users.users);
    } catch (error) {
      set_overview({ status: 'error', message: error_message(error) });
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    if (queue.status === 'ready') set_queue_name(queue.data.queue.title);
  }, [queue]);

  if (user?.role !== 'admin') {
    return (
      <section className="panel">
        <StatePanel kind="error" title="Admin Access Only" message="Your account does not have permission to open this page." />
      </section>
    );
  }

  const act = async (key: string, work: () => Promise<void>, success: string) => {
    set_busy(key);
    try {
      await work();
      notify('success', success);
      await load();
    } catch (error) {
      notify('error', error_message(error));
    } finally {
      set_busy(null);
    }
  };

  const rename = () => {
    const title = queue_name.trim();
    if (!title) {
      notify('error', 'Enter A Queue Name');
      return;
    }
    void act('rename', async () => apply(await api.rename_queue(title)), 'Queue Renamed');
  };

  const clear = async () => {
    const approved = await confirm({ title: 'Clear The Queue', message: 'Every reserved song will be removed. This cannot be undone.', confirm_label: 'Clear Queue', danger: true });
    if (approved) void act('clear', async () => apply(await api.clear_queue()), 'Queue Cleared');
  };

  const change_role = (target: User, role: Role) => void act(`role_${target.id}`, async () => void (await api.change_role(target.id, role)), `${target.name} Is Now ${role === 'admin' ? 'An Administrator' : 'A Standard User'}`);

  const remove = async (target: User) => {
    const approved = await confirm({ title: 'Delete Account', message: `${target.name} will no longer be able to log in.`, confirm_label: 'Delete', danger: true });
    if (approved) void act(`delete_${target.id}`, () => api.delete_user(target.id), 'Account Deleted');
  };

  return (
    <div className="admin_stack">
      <section className="panel" aria-labelledby="admin_title">
        <header className="panel_head">
          <div className="panel_heading">
            <h1 id="admin_title" className="panel_title">
              Admin Console
            </h1>
            <p className="panel_sub">Manage The Queue, Accounts And Activity</p>
          </div>
        </header>
        <ul className="capability_grid">
          {capabilities.map((item) => (
            <li key={item.title} className="capability_card">
              <span className="capability_icon">
                <Icon name={item.icon} size={20} />
              </span>
              <strong>{item.title}</strong>
              <span className="capability_text">{item.text}</span>
            </li>
          ))}
        </ul>
      </section>

      {overview.status === 'loading' ? (
        <section className="panel" aria-busy="true">
          <Skeleton height="5rem" />
          <Skeleton height="12rem" />
        </section>
      ) : overview.status === 'error' ? (
        <section className="panel">
          <StatePanel kind="error" title="Could Not Load Admin Data" message={overview.message} action={<Button variant="primary" onClick={() => void load()}>Try Again</Button>} />
        </section>
      ) : (
        <>
          <section className="stat_grid" aria-label="Overview">
            <Stat label="Songs In Queue" value={String(overview.data.song_count)} />
            <Stat label="Now Playing" value={overview.data.now_playing ?? 'Nothing'} />
            <Stat label="Accounts" value={`${overview.data.user_count} (${overview.data.admin_count} Admin)`} />
            <Stat label="Queue Health" value={overview.data.integrity.ok ? 'Healthy' : 'Needs Attention'} good={overview.data.integrity.ok} />
          </section>

          <section className="panel" aria-labelledby="queue_controls_title">
            <h2 id="queue_controls_title" className="section_title">
              Queue Controls
            </h2>
            <div className="inline_form">
              <TextField name="queue_name" label="Queue Name" value={queue_name} onChange={set_queue_name} max_length={60} />
              <Button icon="save" onClick={rename} loading={busy === 'rename'} loading_label="Saving..." disabled={busy !== null}>
                Rename
              </Button>
              <Button variant="danger" icon="trash" onClick={() => void clear()} loading={busy === 'clear'} loading_label="Clearing..." disabled={busy !== null || overview.data.song_count === 0}>
                Clear Queue
              </Button>
            </div>
          </section>

          <section className="panel" aria-labelledby="accounts_title">
            <div className="panel_head">
              <h2 id="accounts_title" className="section_title">
                Accounts
              </h2>
              <Button variant="primary" icon="plus" onClick={() => set_adding(true)}>
                Add Account
              </Button>
            </div>
            <div className="table_wrap">
              <table className="data_table">
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Email</th>
                    <th>Role</th>
                    <th className="align_center">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {users.map((item) => (
                    <tr key={item.id}>
                      <td className="cell_truncate" title={item.name}>
                        {item.name}
                        {item.id === user.id ? <span className="role_tag you_tag">You</span> : null}
                      </td>
                      <td className="cell_truncate" title={item.email}>
                        {item.email}
                      </td>
                      <td>
                        <select className="table_select" aria-label={`Role For ${item.name}`} value={item.role} disabled={busy !== null || item.id === user.id} onChange={(event) => change_role(item, event.target.value as Role)}>
                          {role_options.map((option) => (
                            <option key={option.value} value={option.value}>
                              {option.label}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="align_center">
                        <IconButton icon="trash" label={`Delete ${item.name}`} disabled={busy !== null || item.id === user.id} onClick={() => void remove(item)} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <section className="panel" aria-labelledby="activity_title">
            <h2 id="activity_title" className="section_title">
              Recent Activity
            </h2>
            {overview.data.activity.length === 0 ? (
              <StatePanel kind="empty" title="No Activity Yet" message="Changes to the queue and accounts will appear here." />
            ) : (
              <div className="table_wrap">
                <table className="data_table">
                  <thead>
                    <tr>
                      <th>When</th>
                      <th>Who</th>
                      <th>Action</th>
                      <th>Details</th>
                    </tr>
                  </thead>
                  <tbody>
                    {overview.data.activity.map((item) => (
                      <tr key={item.id}>
                        <td className="nowrap">{format_stamp(item.created_at)}</td>
                        <td className="cell_truncate" title={item.user_name}>
                          {item.user_name}
                        </td>
                        <td className="nowrap">{action_labels[item.action] ?? 'Updated Data'}</td>
                        <td className="cell_truncate" title={item.detail}>
                          {item.detail || '-'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            <p className="panel_note">Showing the latest {plural(overview.data.activity.length, 'Entry', 'Entries')}.</p>
          </section>
        </>
      )}

      {adding ? (
        <AddAccountModal
          onClose={() => set_adding(false)}
          onCreated={() => {
            set_adding(false);
            notify('success', 'Account Created');
            void load();
          }}
        />
      ) : null}
    </div>
  );
}

function Stat({ label, value, good }: { label: string; value: string; good?: boolean }) {
  return (
    <div className="stat_card">
      <span className="stat_label">{label}</span>
      <strong className={`stat_value${good === undefined ? '' : good ? ' stat_good' : ' stat_bad'}`} title={value}>
        {value}
      </strong>
    </div>
  );
}

function AddAccountModal({ onClose, onCreated }: { onClose: () => void; onCreated: () => void }) {
  const [form, set_form] = useState<{ name: string; email: string; password: string; role: Role }>({ name: '', email: '', password: '', role: 'user' });
  const [errors, set_errors] = useState<{ name?: string; email?: string; password?: string; form?: string }>({});
  const [show, set_show] = useState(false);
  const [busy, set_busy] = useState(false);

  const submit = async () => {
    const next: typeof errors = {};
    if (!form.name.trim()) next.name = 'Name Is Required';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) next.email = 'Enter A Valid Email';
    if (form.password.length < 8) next.password = 'Use At Least 8 Characters';
    set_errors(next);
    if (Object.keys(next).length > 0) return;
    set_busy(true);
    try {
      await api.create_user({ ...form, name: form.name.trim(), email: form.email.trim() });
      onCreated();
    } catch (error) {
      set_errors({ form: error_message(error) });
      set_busy(false);
    }
  };

  return (
    <Modal
      title="Add Account"
      onClose={onClose}
      size="small"
      footer={
        <>
          <Button onClick={onClose} disabled={busy}>
            Cancel
          </Button>
          <Button variant="primary" icon="check" onClick={() => void submit()} loading={busy} loading_label="Creating...">
            Create
          </Button>
        </>
      }
    >
      <div className="form_grid">
        {errors.form ? (
          <p className="form_error" role="alert">
            <Icon name="alert" size={16} />
            {errors.form}
          </p>
        ) : null}
        <TextField name="name" label="Full Name" value={form.name} onChange={(value) => set_form((current) => ({ ...current, name: value }))} error={errors.name} max_length={60} />
        <TextField name="email" label="Email" type="email" input_mode="email" autocomplete="off" value={form.email} onChange={(value) => set_form((current) => ({ ...current, email: value }))} error={errors.email} />
        <PasswordField name="password" label="Password" autocomplete="new-password" value={form.password} onChange={(value) => set_form((current) => ({ ...current, password: value }))} error={errors.password} hint="At least 8 characters" show={show} onToggle={() => set_show((value) => !value)} />
        <SelectField name="role" label="Role" value={form.role} options={role_options} onChange={(value) => set_form((current) => ({ ...current, role: value }))} />
      </div>
    </Modal>
  );
}

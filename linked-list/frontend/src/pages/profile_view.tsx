import { useState } from 'react';
import { Avatar } from '../components/avatar';
import { PhotoModal } from '../components/photo_modal';
import { Button, IconButton } from '../components/button';
import { DetailsForm, PasswordForm } from '../components/profile_forms';
import { RemoteBoundary } from '../components/remote_boundary';
import { RequestSongModal } from '../components/request_song_modal';
import { RequestTable } from '../components/request_table';
import { StatCard } from '../components/stat_card';
import { RoleTag } from '../components/status_tag';
import { StatePanel } from '../components/state_panel';
import { use_auth } from '../context/auth_context';
import { use_ui } from '../context/ui_context';
import { use_remote } from '../hooks/use_remote';
import { action_labels } from '../lib/activity';
import { api, avatar_url, error_message } from '../lib/api';
import { format_date, format_last_seen, format_stamp } from '../lib/format';
import type { SongRequest } from '../lib/types';

export function ProfileView() {
  const { user } = use_auth();
  const { notify, confirm } = use_ui();
  const profile = use_remote(api.profile);
  const requests = use_remote(async () => (await api.my_requests()).requests);
  const [requesting, set_requesting] = useState(false);
  const [editing_photo, set_editing_photo] = useState(false);
  const [busy, set_busy] = useState<number | null>(null);

  if (!user) return null;

  const refresh = () => {
    void profile.reload();
    void requests.reload();
  };

  const cancel = async (item: SongRequest) => {
    const approved = await confirm({ title: 'Cancel Request', message: `Cancel your request for "${item.title}"?`, confirm_label: 'Cancel Request', danger: true });
    if (!approved) return;
    set_busy(item.id);
    try {
      await api.cancel_request(item.id);
      notify('success', 'Request Cancelled');
    } catch (error) {
      notify('error', error_message(error));
    } finally {
      refresh();
      set_busy(null);
    }
  };

  return (
    <div className="page_stack">
      <section className="panel" aria-labelledby="profile_title">
        <div className="profile_hero">
          <div className="avatar_edit">
            <Avatar name={user.name} src={avatar_url(user)} size="large" />
            <IconButton icon="edit" size={16} label="Change Profile Photo" className="avatar_edit_button" onClick={() => set_editing_photo(true)} />
          </div>
          <div className="profile_hero_text">
            <div className="profile_name_row">
              <h1 id="profile_title" className="panel_title">
                {user.name}
              </h1>
              <RoleTag role={user.role} />
            </div>
            <p className="profile_meta">{user.email}</p>
            <p className="profile_meta">
              Member Since {format_date(user.created_at)}. Last Login {format_last_seen(user.last_login_at)}.
            </p>
          </div>
        </div>
        <RemoteBoundary state={profile.state} title="Your Stats" onRetry={profile.retry} skeleton_height="4rem">
          {(data) => (
            <div className="stat_grid" aria-label="Your Stats">
              <StatCard label="Logins" value={String(data.stats.logins)} />
              <StatCard label="Actions Taken" value={String(data.stats.actions)} />
              <StatCard label="Requests Sent" value={String(Object.values(data.stats.requests).reduce((sum, count) => sum + count, 0))} />
              <StatCard label="Pending" value={String(data.stats.requests.pending)} />
              <StatCard label="Approved" value={String(data.stats.requests.approved)} />
            </div>
          )}
        </RemoteBoundary>
      </section>

      <div className="profile_grid">
        <DetailsForm onSaved={refresh} />
        <PasswordForm onChanged={refresh} />
      </div>

      <section className="panel" aria-labelledby="my_requests_title">
        <header className="panel_head">
          <div className="panel_heading">
            <h2 id="my_requests_title" className="section_title">
              My Song Requests
            </h2>
            <p className="panel_sub">Requests Wait For An Admin To Approve Them</p>
          </div>
          <Button variant="primary" icon="plus" onClick={() => set_requesting(true)}>
            Request A Song
          </Button>
        </header>
        <RemoteBoundary state={requests.state} title="Requests" onRetry={requests.retry}>
          {(list) =>
            list.length === 0 ? (
              <StatePanel kind="empty" title="No Requests Yet" message="Pick a song you want to hear and send a request." />
            ) : (
              <RequestTable
                requests={list}
                actions={(item) =>
                  item.status === 'pending' ? <IconButton icon="close" label={`Cancel Request For ${item.title}`} disabled={busy !== null} onClick={() => void cancel(item)} /> : <span className="cell_sub">-</span>
                }
              />
            )
          }
        </RemoteBoundary>
      </section>

      <section className="panel" aria-labelledby="recent_title">
        <h2 id="recent_title" className="section_title">
          Recent Activity
        </h2>
        <RemoteBoundary state={profile.state} title="Activity" onRetry={profile.retry} skeleton_height="6rem">
          {(data) =>
            data.activity.length === 0 ? (
              <StatePanel kind="empty" title="No Activity Yet" message="Your actions will appear here." />
            ) : (
              <ul className="activity_list">
                {data.activity.map((item) => (
                  <li key={item.id} className="activity_item">
                    <strong>{action_labels[item.action] ?? 'Updated Data'}</strong>
                    {item.detail ? <span className="cell_sub">{item.detail}</span> : null}
                    <span className="activity_when">{format_stamp(item.created_at)}</span>
                  </li>
                ))}
              </ul>
            )
          }
        </RemoteBoundary>
      </section>

      {editing_photo ? (
        <PhotoModal
          user={user}
          onClose={() => set_editing_photo(false)}
          onSaved={(message) => {
            set_editing_photo(false);
            notify('success', message);
            void profile.reload();
          }}
        />
      ) : null}

      {requesting ? (
        <RequestSongModal
          onClose={() => set_requesting(false)}
          onSent={() => {
            set_requesting(false);
            notify('success', 'Request Sent. An Admin Will Review It.');
            refresh();
          }}
        />
      ) : null}
    </div>
  );
}

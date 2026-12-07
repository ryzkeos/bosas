import { useState } from 'react';
import { ActivityPanel } from '../components/admin/activity_panel';
import { AccountsPanel } from '../components/admin/accounts_panel';
import { OverviewPanel } from '../components/admin/overview_panel';
import { RequestsPanel } from '../components/admin/requests_panel';
import { SongsPanel } from '../components/admin/songs_panel';
import { RemoteBoundary } from '../components/remote_boundary';
import { SegmentedTabs } from '../components/segmented_tabs';
import { StatePanel } from '../components/state_panel';
import { use_auth } from '../context/auth_context';
import { use_remote } from '../hooks/use_remote';
import { api } from '../lib/api';

type Tab = 'overview' | 'requests' | 'songs' | 'accounts' | 'activity';

export function AdminView() {
  const { user } = use_auth();
  if (user?.role !== 'admin') {
    return (
      <section className="panel">
        <StatePanel kind="error" title="Admin Access Only" message="Your account does not have permission to open this page." />
      </section>
    );
  }
  return <AdminConsole />;
}

function AdminConsole() {
  const [tab, set_tab] = useState<Tab>('overview');
  const { state, reload, retry } = use_remote(api.admin_overview);
  const pending = state.status === 'ready' ? state.data.pending_requests : 0;

  return (
    <div className="page_stack">
      <section className="panel" aria-labelledby="admin_title">
        <header className="panel_head">
          <div className="panel_heading">
            <h1 id="admin_title" className="panel_title">
              Admin Console
            </h1>
            <p className="panel_sub">Manage The Queue, Requests, Songs, Accounts And Activity</p>
          </div>
        </header>
        <SegmentedTabs
          id="admin_tabs"
          label="Admin Sections"
          value={tab}
          onChange={set_tab}
          tabs={[
            { value: 'overview', label: 'Overview', icon: 'home' },
            { value: 'requests', label: 'Requests', icon: 'music', badge: pending },
            { value: 'songs', label: 'Songs', icon: 'mic' },
            { value: 'accounts', label: 'Accounts', icon: 'users' },
            { value: 'activity', label: 'Activity', icon: 'clock' },
          ]}
        />
      </section>

      <div id="admin_tabs_panel" role="tabpanel" aria-labelledby={`admin_tabs_${tab}`} className="page_stack">
        {tab === 'overview' ? (
          <RemoteBoundary state={state} title="Admin Data" onRetry={retry} skeleton_height="10rem">
            {(overview) => <OverviewPanel overview={overview} onChanged={() => void reload()} />}
          </RemoteBoundary>
        ) : null}
        {tab === 'requests' ? <RequestsPanel onChanged={() => void reload()} /> : null}
        {tab === 'songs' ? <SongsPanel /> : null}
        {tab === 'accounts' ? <AccountsPanel onChanged={() => void reload()} /> : null}
        {tab === 'activity' ? <ActivityPanel /> : null}
      </div>
    </div>
  );
}

import { useState } from 'react';
import { use_debounced } from '../../hooks/use_debounced';
import { use_remote } from '../../hooks/use_remote';
import { action_labels, action_options } from '../../lib/activity';
import { api } from '../../lib/api';
import { format_stamp, plural } from '../../lib/format';
import { SelectField, TextField } from '../fields';
import { Pager } from '../pager';
import { RemoteBoundary } from '../remote_boundary';
import { StatePanel } from '../state_panel';

export function ActivityPanel() {
  const [action, set_action] = useState('');
  const [query, set_query] = useState('');
  const [page, set_page] = useState(1);
  const search = use_debounced(query.trim());
  const { state, retry } = use_remote(() => api.admin_activity({ page, action, q: search }), `${page}|${action}|${search}`);

  return (
    <section className="panel" aria-labelledby="activity_title">
      <header className="panel_head">
        <div className="panel_heading">
          <h2 id="activity_title" className="section_title">
            Activity Log
          </h2>
          <p className="panel_sub">Who Changed The Queue, Accounts Or Requests, And When</p>
        </div>
      </header>
      <div className="filter_row">
        <SelectField name="activity_action" label="Action" value={action} options={action_options} onChange={(value) => { set_action(value); set_page(1); }} />
        <TextField name="activity_search" label="Search Name Or Details" value={query} onChange={(value) => { set_query(value); set_page(1); }} max_length={60} />
      </div>
      <RemoteBoundary state={state} title="Activity" onRetry={retry} skeleton_height="12rem">
        {(data) =>
          data.total === 0 ? (
            <StatePanel kind="empty" title="No Activity Found" message="Try a different action or search." />
          ) : (
            <>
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
                    {data.items.map((item) => (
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
              <Pager page={data.page} pages={data.pages} onChange={set_page} />
              <p className="panel_note">{plural(data.total, 'Entry', 'Entries')} Found.</p>
            </>
          )
        }
      </RemoteBoundary>
    </section>
  );
}

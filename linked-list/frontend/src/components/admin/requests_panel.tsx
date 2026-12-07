import { useState } from 'react';
import { Button, IconButton } from '../button';
import { SelectField, TextField } from '../fields';
import { Modal } from '../modal';
import { RemoteBoundary } from '../remote_boundary';
import { RequestTable } from '../request_table';
import { StatePanel } from '../state_panel';
import { use_ui } from '../../context/ui_context';
import { use_workspace } from '../../context/workspace_context';
import { use_remote } from '../../hooks/use_remote';
import { api, error_message } from '../../lib/api';
import { plural } from '../../lib/format';
import type { RequestStatus, SongRequest } from '../../lib/types';

type Filter = RequestStatus | 'all';

const filter_options: { value: Filter; label: string }[] = [
  { value: 'pending', label: 'Pending' },
  { value: 'approved', label: 'Approved' },
  { value: 'rejected', label: 'Rejected' },
  { value: 'cancelled', label: 'Cancelled' },
  { value: 'all', label: 'All Requests' },
];

export function RequestsPanel({ onChanged }: { onChanged: () => void }) {
  const { notify } = use_ui();
  const { apply } = use_workspace();
  const [filter, set_filter] = useState<Filter>('pending');
  const { state, reload, retry } = use_remote(() => api.admin_requests(filter === 'all' ? undefined : filter), filter);
  const [busy, set_busy] = useState<number | null>(null);
  const [rejecting, set_rejecting] = useState<SongRequest | null>(null);

  const refresh = async () => {
    await reload();
    onChanged();
  };

  const approve = async (item: SongRequest, priority: boolean) => {
    set_busy(item.id);
    try {
      apply(await api.approve_request(item.id, priority));
      notify('success', priority ? `"${item.title}" Will Play Next` : `"${item.title}" Added To The Queue`);
    } catch (error) {
      notify('error', error_message(error));
    } finally {
      await refresh();
      set_busy(null);
    }
  };

  return (
    <section className="panel" aria-labelledby="requests_title">
      <header className="panel_head">
        <div className="panel_heading">
          <h2 id="requests_title" className="section_title">
            Song Requests
          </h2>
          <p className="panel_sub">Approve A Request To Reserve It, Or Reject It With A Note</p>
        </div>
      </header>
      <div className="filter_row">
        <SelectField name="request_filter" label="Show" value={filter} options={filter_options} onChange={set_filter} />
      </div>
      <RemoteBoundary state={state} title="Requests" onRetry={retry}>
        {(data) =>
          data.requests.length === 0 ? (
            <StatePanel kind="empty" title="No Requests" message={filter === 'pending' ? 'New song requests from users will appear here.' : 'Nothing matches this filter.'} />
          ) : (
            <>
              <RequestTable
                requests={data.requests}
                show_user
                actions={(item) =>
                  item.status === 'pending' ? (
                    <span className="row_actions">
                      <IconButton icon="check" label={`Approve ${item.title}`} disabled={busy !== null} onClick={() => void approve(item, false)} />
                      <IconButton icon="arrow_right" label={`Approve ${item.title} To Play Next`} disabled={busy !== null} onClick={() => void approve(item, true)} />
                      <IconButton icon="close" label={`Reject ${item.title}`} disabled={busy !== null} onClick={() => set_rejecting(item)} />
                    </span>
                  ) : (
                    <span className="cell_sub">-</span>
                  )
                }
              />
              <p className="panel_note">
                Showing {plural(data.requests.length, 'Request')}. The Arrow Approves A Song To Play Right After The Current One.
              </p>
            </>
          )
        }
      </RemoteBoundary>

      {rejecting ? (
        <RejectModal
          request={rejecting}
          onClose={() => set_rejecting(null)}
          onDone={() => {
            set_rejecting(null);
            notify('success', 'Request Rejected');
            void refresh();
          }}
        />
      ) : null}
    </section>
  );
}

function RejectModal({ request, onClose, onDone }: { request: SongRequest; onClose: () => void; onDone: () => void }) {
  const [note, set_note] = useState('');
  const [error, set_error] = useState('');
  const [busy, set_busy] = useState(false);

  const submit = async () => {
    set_busy(true);
    try {
      await api.reject_request(request.id, note.trim());
      onDone();
    } catch (failure) {
      set_error(error_message(failure));
      set_busy(false);
    }
  };

  return (
    <Modal
      title="Reject Request"
      size="small"
      onClose={onClose}
      footer={
        <>
          <Button onClick={onClose} disabled={busy}>
            Cancel
          </Button>
          <Button variant="danger" icon="close" onClick={() => void submit()} loading={busy} loading_label="Rejecting...">
            Reject
          </Button>
        </>
      }
    >
      <div className="form_grid">
        <p className="modal_text">
          Reject "{request.title}" requested by {request.user_name}?
        </p>
        <TextField name="note" label="Note For The User (Optional)" value={note} onChange={(value) => { set_note(value); set_error(''); }} error={error} max_length={120} />
      </div>
    </Modal>
  );
}

import { useEffect, useState } from 'react';
import { Button } from '../button';
import { TextField } from '../fields';
import { Icon } from '../icons';
import { StatCard } from '../stat_card';
import { use_ui } from '../../context/ui_context';
import { use_workspace } from '../../context/workspace_context';
import { api, error_message } from '../../lib/api';
import type { AdminOverview } from '../../lib/types';

export function OverviewPanel({ overview, onChanged }: { overview: AdminOverview; onChanged: () => void }) {
  const { notify, confirm } = use_ui();
  const { queue, apply } = use_workspace();
  const [queue_name, set_queue_name] = useState(overview.queue_title);
  const [busy, set_busy] = useState<string | null>(null);

  useEffect(() => {
    if (queue.status === 'ready') set_queue_name(queue.data.queue.title);
  }, [queue]);

  const act = async (key: string, work: () => Promise<void>, success: string) => {
    set_busy(key);
    try {
      await work();
      notify('success', success);
      onChanged();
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

  const accounts = `${overview.user_count} (${overview.admin_count} Admin${overview.disabled_count > 0 ? `, ${overview.disabled_count} Disabled` : ''})`;

  return (
    <>
      <section className="stat_grid" aria-label="Overview">
        <StatCard label="Songs In Queue" value={String(overview.song_count)} />
        <StatCard label="Now Playing" value={overview.now_playing ?? 'Nothing'} />
        <StatCard label="Pending Requests" value={String(overview.pending_requests)} />
        <StatCard label="Accounts" value={accounts} />
        <StatCard label="Queue Health" value={overview.integrity.ok ? 'Healthy' : 'Needs Attention'} good={overview.integrity.ok} />
      </section>

      {overview.integrity.ok ? null : (
        <section className="panel" aria-labelledby="problems_title">
          <h2 id="problems_title" className="section_title">
            Queue Problems
          </h2>
          <ul className="problem_list">
            {overview.integrity.problems.map((problem) => (
              <li key={problem}>
                <Icon name="alert" size={16} />
                <span>{problem}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="panel" aria-labelledby="queue_controls_title">
        <h2 id="queue_controls_title" className="section_title">
          Queue Controls
        </h2>
        <div className="inline_form">
          <TextField name="queue_name" label="Queue Name" value={queue_name} onChange={set_queue_name} max_length={60} />
          <Button icon="save" onClick={rename} loading={busy === 'rename'} loading_label="Saving..." disabled={busy !== null}>
            Rename
          </Button>
          <Button variant="danger" icon="trash" onClick={() => void clear()} loading={busy === 'clear'} loading_label="Clearing..." disabled={busy !== null || overview.song_count === 0}>
            Clear Queue
          </Button>
        </div>
      </section>
    </>
  );
}

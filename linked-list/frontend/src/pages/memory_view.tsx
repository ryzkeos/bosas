import { Button } from '../components/button';
import { Icon } from '../components/icons';
import { ChainSkeleton, Skeleton, StatePanel } from '../components/state_panel';
import { use_workspace } from '../context/workspace_context';
import { address, plural } from '../lib/format';
import { genre_label } from '../lib/catalog';

export function MemoryView() {
  const { queue, reload } = use_workspace();
  if (queue.status === 'loading') {
    return (
      <section className="panel" aria-busy="true">
        <Skeleton height="2.2rem" width="40%" />
        <ChainSkeleton />
      </section>
    );
  }
  if (queue.status === 'error') {
    return (
      <section className="panel">
        <StatePanel kind="error" title="Could Not Load The Queue" message={queue.message} action={<Button variant="primary" onClick={() => void reload()}>Try Again</Button>} />
      </section>
    );
  }

  const { queue: info, songs, integrity } = queue.data;
  const by_address = [...songs].sort((a, b) => a.id - b.id);
  const walk = songs.map((song) => address(song.id));

  return (
    <section className="panel" aria-labelledby="memory_title">
      <header className="panel_head">
        <div className="panel_heading">
          <h1 id="memory_title" className="panel_title">
            Memory View
          </h1>
          <p className="panel_sub">{info.title}: Every Song Is A Node With An Address And A Next Pointer</p>
        </div>
      </header>

      <div className="memory_summary">
        <div className="summary_card">
          <span className="summary_label">Head Pointer</span>
          <strong className="summary_value">{address(info.head_id)}</strong>
        </div>
        <div className="summary_card">
          <span className="summary_label">Nodes</span>
          <strong className="summary_value">{info.length}</strong>
        </div>
        <div className={`summary_card summary_${integrity.ok ? 'good' : 'bad'}`}>
          <span className="summary_label">Integrity</span>
          <strong className="summary_value">
            <Icon name={integrity.ok ? 'check' : 'alert'} size={18} />
            {integrity.ok ? 'Healthy' : 'Broken'}
          </strong>
        </div>
      </div>

      {!integrity.ok ? (
        <ul className="problem_list" role="alert">
          {integrity.problems.map((problem) => (
            <li key={problem}>{problem}</li>
          ))}
        </ul>
      ) : null}

      <h2 className="section_title">Nodes By Address</h2>
      {songs.length === 0 ? (
        <StatePanel kind="empty" title="Nothing In Memory" message="The head points to NULL, so there are no nodes yet." />
      ) : (
        <div className="table_wrap">
          <table className="data_table">
            <thead>
              <tr>
                <th className="align_center">Address</th>
                <th>Song Title</th>
                <th>Singer</th>
                <th className="align_center">Genre</th>
                <th className="align_center">Next</th>
                <th className="align_center">Position</th>
                <th className="align_center">Role</th>
              </tr>
            </thead>
            <tbody>
              {by_address.map((song) => {
                const is_head = song.id === info.head_id;
                const is_tail = song.next_id === null;
                return (
                  <tr key={song.id} className={is_head ? 'row_head' : undefined}>
                    <td className="align_center mono">{address(song.id)}</td>
                    <td className="cell_truncate" title={song.title}>
                      {song.title}
                    </td>
                    <td>{song.singer}</td>
                    <td className="align_center">{genre_label(song.genre)}</td>
                    <td className="align_center mono">{address(song.next_id)}</td>
                    <td className="align_center">{song.position + 1}</td>
                    <td className="align_center">
                      <span className={`role_tag role_${is_head ? 'head' : is_tail ? 'tail' : 'link'}`}>
                        <Icon name={is_head ? 'star' : is_tail ? 'check' : 'link'} size={14} />
                        {is_head && is_tail ? 'Playing And Last' : is_head ? 'Playing' : is_tail ? 'Last' : 'Linked'}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <h2 className="section_title">Walk From The Head</h2>
      <ol className="walk" aria-label="Walk From The Head">
        <li className="walk_pointer">head</li>
        {walk.map((item, index) => (
          <li key={`${item}_${index}`} className="walk_node">
            <Icon name="arrow_right" size={16} />
            <span>{item}</span>
          </li>
        ))}
        <li className="walk_node walk_end">
          <Icon name="arrow_right" size={16} />
          <span>NULL</span>
        </li>
      </ol>
      <p className="panel_note">Reaching the last song takes {plural(Math.max(songs.length - 1, 0), 'hop')} because the list can only follow next pointers. Addresses are not positions: a song keeps its address while the pointers around it change.</p>
    </section>
  );
}

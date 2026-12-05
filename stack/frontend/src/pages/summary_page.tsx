import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AsyncView } from '../components/async_view';
import { BackButton } from '../components/back_button';
import { EmptyState } from '../components/empty_state';
import { TrashIcon } from '../components/icons';
import { PageHead } from '../components/page_head';
import { CardGridSkeleton } from '../components/skeleton';
import { use_picks } from '../context/picks_context';
import { use_ui } from '../context/ui_context';
import { use_async } from '../hooks/use_async';
import { use_document_title } from '../hooks/use_document_title';
import { api } from '../lib/api';
import { format_date, format_money, plural } from '../lib/format';
import { load_saved, store_saved, type SavedSummary } from '../lib/saved_summaries';

export function SummaryPage() {
  const navigate = useNavigate();
  const { notify, confirm } = use_ui();
  const { picks, toggle, set_qty, replace, clear } = use_picks();
  const [saved, set_saved] = useState<SavedSummary[]>(() => load_saved());
  const ids = Object.keys(picks);
  const state = use_async(() => (ids.length === 0 ? Promise.resolve([]) : api.get_summary(ids)), [ids.join(',')]);
  use_document_title('Summary');

  const save = () => {
    set_saved(store_saved([{ id: crypto.randomUUID(), saved_at: new Date().toISOString(), picks }, ...saved]));
    notify('Saved', 'success');
  };

  const remove_saved = async (entry: SavedSummary) => {
    if (!(await confirm({ title: 'Delete Saved Summary', message: 'Delete this saved summary?', confirm_label: 'Delete' }))) return;
    set_saved(store_saved(saved.filter((item) => item.id !== entry.id)));
    notify('Summary Deleted', 'success');
  };

  return (
    <>
      <BackButton />
      <PageHead title="Summary" subtitle="Your event plan, grouped by theme." />
      <AsyncView state={state} skeleton={<CardGridSkeleton count={2} />}>
        {(inclusions) => {
          if (inclusions.length === 0) {
            return (
              <EmptyState
                title="Nothing Picked"
                message="Star some inclusions on the plan board first."
                action={<button type="button" className="button button_primary" onClick={() => navigate('/browse')}>Go To Board</button>}
              />
            );
          }
          const line = (id: string, price: number) => price * (picks[id] ?? 1);
          const total = inclusions.reduce((sum, inclusion) => sum + line(inclusion.id, inclusion.price_php), 0);
          const groups = [...new Set(inclusions.map((inclusion) => inclusion.theme_id))];
          return (
            <>
              <ol className="summary_list">
                {groups.map((theme_id) => {
                  const rows = inclusions.filter((inclusion) => inclusion.theme_id === theme_id);
                  const first = rows[0]!;
                  const subtotal = rows.reduce((sum, inclusion) => sum + line(inclusion.id, inclusion.price_php), 0);
                  return (
                    <li key={theme_id} className="summary_group">
                      <div className="summary_group_head">
                        <Link to={`/themes/${theme_id}`}>{first.theme_name}</Link>
                        <span className="summary_group_meta">{`${first.category_name} · ${format_money(subtotal)}`}</span>
                      </div>
                      <ul className="summary_lines">
                        {rows.map((inclusion) => (
                          <li key={inclusion.id} className="summary_line">
                            <Link to={`/inclusions/${inclusion.id}`} className="summary_line_name" title={inclusion.name}>{inclusion.name}</Link>
                            <label className="board_qty">
                              <span className="visually_hidden">{`Quantity of ${inclusion.name}`}</span>
                              <input type="number" inputMode="numeric" min={1} max={999} value={picks[inclusion.id]} onChange={(event) => set_qty(inclusion.id, Number(event.target.value))} />
                              <span aria-hidden="true">{inclusion.unit}</span>
                            </label>
                            <span className="summary_line_total">{format_money(line(inclusion.id, inclusion.price_php))}</span>
                            <button type="button" className="icon_button" aria-label={`Remove ${inclusion.name}`} onClick={() => toggle(inclusion.id)}>
                              <TrashIcon />
                            </button>
                          </li>
                        ))}
                      </ul>
                    </li>
                  );
                })}
              </ol>
              <dl className="info_grid">
                <div className="info_item"><dt>Themes</dt><dd>{groups.length}</dd></div>
                <div className="info_item"><dt>Inclusions</dt><dd>{inclusions.length}</dd></div>
                <div className="info_item"><dt>Total</dt><dd>{format_money(total)}</dd></div>
              </dl>
              <div className="page_actions summary_actions">
                <button type="button" className="button button_primary" onClick={save}>Save</button>
                <button type="button" className="button" onClick={clear}>Clear Picks</button>
              </div>
            </>
          );
        }}
      </AsyncView>

      <section className="section" aria-labelledby="saved_heading">
        <h2 id="saved_heading" className="section_title">Saved</h2>
        {saved.length === 0 ? (
          <EmptyState title="Nothing Saved" message="Press Save to keep a copy on this device." />
        ) : (
          <ul className="saved_list">
            {saved.map((entry) => (
              <li key={entry.id} className="saved_row">
                <span className="saved_main">
                  <strong>{format_date(entry.saved_at)}</strong>
                  <span className="saved_sub">{plural(Object.keys(entry.picks).length, 'inclusion')}</span>
                </span>
                <button type="button" className="button" onClick={() => replace(entry.picks)}>Open</button>
                <button type="button" className="icon_button" aria-label="Delete saved summary" onClick={() => void remove_saved(entry)}>
                  <TrashIcon />
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}

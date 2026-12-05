import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { AsyncView } from '../components/async_view';
import { EmptyState } from '../components/empty_state';
import { ArrowRightIcon, StarIcon } from '../components/icons';
import { PageHead } from '../components/page_head';
import { CardGridSkeleton } from '../components/skeleton';
import { StackTrail } from '../components/stack_trail';
import { use_auth } from '../context/auth_context';
import { use_picks } from '../context/picks_context';
import { use_async } from '../hooks/use_async';
import { use_document_title } from '../hooks/use_document_title';
import { api } from '../lib/api';
import { format_money, plural } from '../lib/format';

export function BoardPage() {
  const navigate = useNavigate();
  const [params, set_params] = useSearchParams();
  const { is_admin } = use_auth();
  const { picks, count, has, toggle, set_qty, clear } = use_picks();
  const state = use_async(() => api.get_board(), []);
  use_document_title('Plan Board');

  return (
    <>
      <StackTrail levels={[{ label: 'Plan Board' }]} />
      <PageHead title="Plan Board" subtitle="Choose an event type, star the inclusions you want, then press OK." />
      <AsyncView state={state} skeleton={<CardGridSkeleton />}>
        {({ categories, themes, inclusions }) => {
          if (categories.length === 0) {
            return (
              <EmptyState
                title="No Event Types Yet"
                message={is_admin ? 'Press Next to add the first category, theme and inclusions.' : 'Nothing has been added yet. Please check back later.'}
              />
            );
          }
          const selected = categories.find((category) => category.id === params.get('category')) ?? categories[0]!;
          const columns = themes.filter((theme) => theme.category_id === selected.id);
          return (
            <>
              <div className="chip_row" role="group" aria-label="Event type">
                {categories.map((category) => (
                  <button
                    key={category.id}
                    type="button"
                    className={`button chip${category.id === selected.id ? ' chip_active' : ''}`}
                    aria-pressed={category.id === selected.id}
                    onClick={() => set_params(category.id === categories[0]!.id ? {} : { category: category.id })}
                  >
                    {category.name}
                  </button>
                ))}
              </div>
              <h2 className="section_title">
                <Link to={`/categories/${selected.id}`}>{selected.name}</Link>
              </h2>
              {columns.length === 0 ? (
                <EmptyState title="No Themes Yet" message={is_admin ? 'Press Next to add a theme.' : 'No themes have been added yet.'} />
              ) : (
                <ul className="board">
                  {columns.map((theme) => (
                    <li key={theme.id} className="board_column">
                      <Link to={`/themes/${theme.id}`} className="board_head" title={theme.name}>
                        <span className="board_head_name">{theme.name}</span>
                        <span className="board_head_meta">{plural(theme.inclusion_count, 'inclusion')}</span>
                      </Link>
                      <ul className="board_items">
                        {inclusions
                          .filter((inclusion) => inclusion.theme_id === theme.id)
                          .map((inclusion) => (
                            <li key={inclusion.id} className={`board_item${has(inclusion.id) ? ' board_item_picked' : ''}`}>
                              <button
                                type="button"
                                className="board_pick"
                                aria-pressed={has(inclusion.id)}
                                aria-label={`${has(inclusion.id) ? 'Remove' : 'Pick'} ${inclusion.name}`}
                                onClick={() => toggle(inclusion.id)}
                              >
                                <StarIcon filled={has(inclusion.id)} />
                              </button>
                              <Link to={`/inclusions/${inclusion.id}`} className="board_item_main" title={inclusion.name}>
                                <span className="board_item_name">{inclusion.name}</span>
                                <span className="board_item_sub">{`${format_money(inclusion.price_php)} per ${inclusion.unit}`}</span>
                              </Link>
                              {has(inclusion.id) && (
                                <label className="board_qty">
                                  <span className="visually_hidden">{`Quantity of ${inclusion.name}`}</span>
                                  <input
                                    type="number"
                                    inputMode="numeric"
                                    min={1}
                                    max={999}
                                    value={picks[inclusion.id]}
                                    onChange={(event) => set_qty(inclusion.id, Number(event.target.value))}
                                  />
                                  <span aria-hidden="true">{inclusion.unit}</span>
                                </label>
                              )}
                            </li>
                          ))}
                      </ul>
                    </li>
                  ))}
                </ul>
              )}
            </>
          );
        }}
      </AsyncView>
      <div className="board_bar" role="region" aria-label="Your picks">
        <span className="board_bar_count" aria-live="polite">{plural(count, 'inclusion')} picked</span>
        <div className="board_bar_actions">
          {count > 0 && (
            <button type="button" className="button" onClick={clear}>Clear</button>
          )}
          <button type="button" className="button button_primary" disabled={count === 0} onClick={() => navigate('/summary')}>OK</button>
          {is_admin && (
            <button type="button" className="button" onClick={() => navigate('/input')}>
              Next
              <ArrowRightIcon />
            </button>
          )}
        </div>
      </div>
    </>
  );
}

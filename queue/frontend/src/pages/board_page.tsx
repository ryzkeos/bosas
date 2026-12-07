import { Link } from 'react-router-dom';
import { AsyncView } from '../components/common/async_view';
import { EmptyState } from '../components/common/empty_state';
import { Icon } from '../components/common/icon';
import { IconButton } from '../components/common/icon_button';
import { Logo } from '../components/common/logo';
import { Row } from '../components/common/row';
import { ListSkeleton } from '../components/common/skeleton';
import { APP_NAME } from '../config/api_config';
import { board_service } from '../services/data_services';
import { SPECIALTY_OPTIONS } from '../shared/constants/option_labels';
import { use_async } from '../shared/hooks/use_async';
import { use_refresh } from '../shared/hooks/use_refresh';
import { format_text } from '../shared/utils/format_text';
import { format_clock, show } from '../shared/utils/formatters';
import { use_theme } from '../state/theme_context';
import './board_page.css';

export function BoardPage() {
  const { theme, toggle_theme } = use_theme();
  const state = use_async((signal) => board_service.get(signal), []);
  use_refresh(state.refresh, 4000);

  return (
    <div className="board_page">
      <header className="board_header">
        <div className="board_brand">
          <Logo />
          <span className="board_brand_name">{APP_NAME}</span>
        </div>
        <h1 className="board_title">{format_text('Now serving')}</h1>
        <div className="board_tools">
          <span className="board_clock">{state.data ? format_clock(state.data.updated_at) : ''}</span>
          <IconButton icon={theme === 'dark' ? 'sun' : 'moon'} label={theme === 'dark' ? 'Use Light Theme' : 'Use Dark Theme'} onClick={toggle_theme} />
          <Link to="/" className="board_link" aria-label="Staff sign in" title="Staff sign in">
            <Icon name="user" />
          </Link>
        </div>
      </header>
      <main className="board_main" id="main_content">
        <AsyncView
          state={state}
          skeleton={<ListSkeleton rows={5} />}
          is_empty={(data) => data.doctors.length === 0}
          empty={<EmptyState icon="stethoscope" title="No Doctors Yet" body="The board fills in when the admin adds doctors." />}
        >
          {(data) => (
            <>
              <Row wrap fill equal justify="between" className="board_tiles">
                {data.doctors.map((doctor) => (
                  <section className="board_tile" data-off={doctor.on_duty ? undefined : ''} key={doctor.id} aria-label={`${doctor.code} now serving`}>
                    <p className="board_tile_code">
                      {doctor.code} · {format_text(SPECIALTY_OPTIONS.find((option) => option.value === doctor.specialty)?.label ?? '')} · {show(doctor.room)}
                    </p>
                    <p className="board_tile_number">{doctor.now_serving ?? '-'}</p>
                    <p className="board_tile_next">
                      {doctor.on_duty ? (doctor.next.length ? `${format_text('Next')}: ${doctor.next.join('  ')}` : format_text('Nobody waiting')) : format_text('Off duty today')}
                    </p>
                    <p className="board_tile_waiting">{doctor.waiting} waiting</p>
                  </section>
                ))}
              </Row>
              <div className="board_status">
                <section className="board_column" aria-label="On process">
                  <h2 className="board_column_title">{format_text('On process')}</h2>
                  <p className="board_column_list">{data.on_process.length ? data.on_process.join('  ') : 'none'}</p>
                </section>
                <section className="board_column" aria-label="Done">
                  <h2 className="board_column_title">{format_text('Done')}</h2>
                  <p className="board_column_list">{data.done_recent.length ? data.done_recent.join('  ') : 'none yet'}</p>
                </section>
              </div>
            </>
          )}
        </AsyncView>
      </main>
    </div>
  );
}

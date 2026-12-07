import { AsyncView } from '../components/common/async_view';
import { EmptyState } from '../components/common/empty_state';
import { PageHead } from '../components/common/page_head';
import { Row } from '../components/common/row';
import { SectionHead } from '../components/common/section_head';
import { ListSkeleton } from '../components/common/skeleton';
import { DoctorLane } from '../modules/queues/doctor_lane';
import { REFRESH_MS } from '../config/api_config';
import { board_service, queues_service } from '../services/data_services';
import { use_async } from '../shared/hooks/use_async';
import { use_refresh } from '../shared/hooks/use_refresh';
import { format_clock } from '../shared/utils/formatters';
import { use_auth } from '../state/auth_context';
import './queues_page.css';

export function QueuesPage() {
  const { user } = use_auth();
  const lines = use_async((signal) => queues_service.lines(signal), []);
  const log = use_async((signal) => board_service.log(signal), []);
  use_refresh(lines.refresh, REFRESH_MS);
  use_refresh(log.refresh, REFRESH_MS);

  const changed = () => {
    lines.refresh();
    log.refresh();
  };

  return (
    <div className="page_stack">
      <PageHead title="Doctor Queues" subtitle="First in, first out for every doctor" />
      <AsyncView
        state={lines}
        skeleton={<ListSkeleton rows={5} />}
        is_empty={(data) => data.items.length === 0}
        empty={<EmptyState icon="stethoscope" title="No Doctors Yet" body="The admin adds doctors on the Doctors page." />}
      >
        {(data) => (
          <Row wrap fill equal justify="between" className="queues_lanes">
            {data.items.map((line) => (
              <DoctorLane key={line.doctor.id} line={line} can_operate={user?.role === 'admin' || user?.doctor?.id === line.doctor.id} on_changed={changed} />
            ))}
          </Row>
        )}
      </AsyncView>
      <SectionHead title="Operation Log" note="Newest first" />
      <AsyncView state={log} skeleton={<ListSkeleton rows={4} />} is_empty={(data) => data.items.length === 0} empty={<EmptyState icon="clipboard" title="No Operations Yet" body="Enqueue and dequeue steps are listed here." />}>
        {(data) => (
          <ol className="plain_list queues_log">
            {data.items.map((item, index) => (
              <li className="queues_log_item" data-latest={index === 0 ? '' : undefined} key={item.id}>
                <span className="queues_log_index">{index + 1}.</span>
                <span className="queues_log_text">{item.text}</span>
                <span className="queues_log_time">{format_clock(item.at)}</span>
              </li>
            ))}
          </ol>
        )}
      </AsyncView>
    </div>
  );
}

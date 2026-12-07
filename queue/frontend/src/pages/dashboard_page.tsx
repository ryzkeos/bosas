import { AsyncView } from '../components/common/async_view';
import { EmptyState } from '../components/common/empty_state';
import { PageHead } from '../components/common/page_head';
import { Row } from '../components/common/row';
import { SectionHead } from '../components/common/section_head';
import { CardSkeleton, ListSkeleton } from '../components/common/skeleton';
import { StatusTag } from '../components/common/status_tag';
import { TableWrapper } from '../components/common/table_wrapper';
import { REFRESH_MS } from '../config/api_config';
import { board_service, queues_service } from '../services/data_services';
import { SPECIALTY_OPTIONS } from '../shared/constants/option_labels';
import { use_async } from '../shared/hooks/use_async';
import { use_refresh } from '../shared/hooks/use_refresh';
import { format_text } from '../shared/utils/format_text';
import { format_date, format_number, local_today, show } from '../shared/utils/formatters';
import type { Stats } from '../types';
import './dashboard_page.css';

const STAT_CARDS: { key: keyof Stats; label: string }[] = [
  { key: 'registered', label: 'Registered today' },
  { key: 'unpaid', label: 'Unpaid' },
  { key: 'on_process', label: 'On process' },
  { key: 'done', label: 'Done' },
  { key: 'waiting', label: 'Waiting' },
  { key: 'serving', label: 'Being served' },
];

export function DashboardPage() {
  const stats = use_async((signal) => board_service.stats(signal), []);
  const lines = use_async((signal) => queues_service.lines(signal), []);
  use_refresh(stats.refresh, REFRESH_MS);
  use_refresh(lines.refresh, REFRESH_MS);

  return (
    <div className="page_stack">
      <PageHead title="Dashboard" subtitle={format_date(local_today())} />
      <AsyncView state={stats} skeleton={<CardSkeleton count={6} />} is_empty={() => false} empty={null}>
        {(data) => (
          <Row as="ul" justify="between" wrap fill className="dashboard_stats">
            {STAT_CARDS.map((card) => (
              <li className="dashboard_stat" key={card.key}>
                <span className="dashboard_stat_label">{format_text(card.label)}</span>
                <span className="dashboard_stat_value">{format_number(data[card.key])}</span>
              </li>
            ))}
          </Row>
        )}
      </AsyncView>
      <SectionHead title="Doctors Today" />
      <AsyncView
        state={lines}
        skeleton={<ListSkeleton rows={6} />}
        is_empty={(data) => data.items.length === 0}
        empty={<EmptyState icon="stethoscope" title="No Doctors Yet" body="The admin adds doctors on the Doctors page." />}
      >
        {(data) => (
          <TableWrapper label="Doctors today">
            <table className="data_table">
              <thead>
                <tr>
                  <th data-align="left">{format_text('Doctor')}</th>
                  <th data-align="left">{format_text('Specialty')}</th>
                  <th data-align="center">{format_text('Room')}</th>
                  <th data-align="center">{format_text('Now serving')}</th>
                  <th data-align="center">{format_text('Waiting')}</th>
                  <th data-align="center">{format_text('Status')}</th>
                </tr>
              </thead>
              <tbody>
                {data.items.map((line) => (
                  <tr key={line.doctor.id}>
                    <td data-align="left" className="data_table_primary" title={line.doctor.full_name}>
                      {line.doctor.code} · {line.doctor.full_name}
                    </td>
                    <td data-align="left">{format_text(SPECIALTY_OPTIONS.find((option) => option.value === line.doctor.specialty)?.label ?? '')}</td>
                    <td data-align="center">{show(line.doctor.room)}</td>
                    <td data-align="center">{line.serving ? line.serving.patient_number : 'None'}</td>
                    <td data-align="center">{format_number(line.size)}</td>
                    <td data-align="center">
                      <StatusTag label={line.doctor.on_duty_today ? 'On duty' : 'Off duty'} tone={line.doctor.on_duty_today ? 'success' : 'neutral'} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </TableWrapper>
        )}
      </AsyncView>
    </div>
  );
}

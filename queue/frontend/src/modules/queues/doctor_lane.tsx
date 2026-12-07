import { Fragment, useState } from 'react';
import { Button } from '../../components/common/button';
import { Icon } from '../../components/common/icon';
import { Marquee } from '../../components/common/marquee';
import { ResponsiveLabel } from '../../components/common/responsive_label';
import { Row } from '../../components/common/row';
import { StatusTag } from '../../components/common/status_tag';
import { use_toast } from '../../components/common/toast';
import { ApiError } from '../../services/api_service';
import { queues_service } from '../../services/data_services';
import { SPECIALTY_OPTIONS } from '../../shared/constants/option_labels';
import { format_text } from '../../shared/utils/format_text';
import { show } from '../../shared/utils/formatters';
import type { Line } from '../../types';
import './doctor_lane.css';

interface DoctorLaneProps {
  line: Line;
  can_operate: boolean;
  on_changed: () => void;
}

function box_tag(entry: Line['waiting'][number]): string {
  if (entry.is_front && entry.is_rear) return 'FRONT · REAR';
  if (entry.is_front) return 'FRONT';
  if (entry.is_rear) return 'REAR';
  return `#${entry.position}`;
}

export function DoctorLane({ line, can_operate, on_changed }: DoctorLaneProps) {
  const { notify } = use_toast();
  const [working, set_working] = useState(false);
  const { doctor } = line;
  const specialty = SPECIALTY_OPTIONS.find((option) => option.value === doctor.specialty)?.label ?? '';

  const run = async (action: () => Promise<unknown>, message: string) => {
    if (working) return;
    set_working(true);
    try {
      await action();
      notify(message);
      on_changed();
    } catch (error) {
      notify(error instanceof ApiError ? error.message : 'The action failed. Try again.', 'error');
    } finally {
      set_working(false);
    }
  };

  const peek = async () => {
    try {
      const result = await queues_service.peek(doctor.id);
      notify(result.next ? `Next is ${result.next.patient_number} ${result.next.patient_name} for ${result.next.complaint}.` : 'Nobody is next.', 'info');
    } catch (error) {
      notify(error instanceof ApiError ? error.message : 'Peek failed. Try again.', 'error');
    }
  };

  const status = () => {
    const next = line.waiting[0];
    notify(`${doctor.code}: ${line.size} waiting. Empty: ${line.is_empty ? 'yes' : 'no'}.${next ? ` Next is ${next.patient_number}.` : ''}`, 'info');
  };

  return (
    <section className="doctor_lane" aria-label={`${doctor.code} line`}>
      <div className="doctor_lane_head">
        <div className="doctor_lane_title">
          <h2 className="doctor_lane_name">
            <Marquee>{`${doctor.code} · ${doctor.full_name}`}</Marquee>
          </h2>
          <p className="doctor_lane_meta">
            <Marquee>{`${format_text(specialty)} · ${show(doctor.room)}`}</Marquee>
          </p>
        </div>
        <StatusTag label={doctor.on_duty_today ? 'On duty' : 'Off duty'} tone={doctor.on_duty_today ? 'success' : 'neutral'} />
      </div>

      <div className="doctor_lane_serving" data-active={line.serving ? '' : undefined}>
        <span className="doctor_lane_caption">NOW SERVING</span>
        {line.serving ? (
          <>
            <span className="doctor_lane_serving_name">
              {line.serving.patient_number} · {line.serving.patient_name}
            </span>
            <span className="doctor_lane_caption">{line.serving.complaint}</span>
          </>
        ) : (
          <span className="doctor_lane_serving_name doctor_lane_none">{format_text('Nobody yet')}</span>
        )}
      </div>

      {line.is_empty ? (
        <p className="doctor_lane_empty">{format_text('The line is empty.')}</p>
      ) : (
        <ol className="plain_list doctor_lane_boxes" aria-label="Waiting line">
          {line.waiting.map((entry, index) => (
            <Fragment key={entry.consult_id}>
              {index > 0 ? (
                <li className="doctor_lane_arrow" aria-hidden="true">
                  <Icon name="arrow_left" />
                </li>
              ) : null}
              <li className="doctor_lane_box" data-front={entry.is_front ? '' : undefined}>
                <span className="doctor_lane_caption">{box_tag(entry)}</span>
                <span className="doctor_lane_box_number">{entry.patient_number}</span>
                <span className="doctor_lane_box_name">{entry.patient_name}</span>
                <span className="doctor_lane_caption">{entry.complaint}</span>
              </li>
            </Fragment>
          ))}
        </ol>
      )}
      <p className="doctor_lane_hint">{format_text('Patients leave from the front and join at the rear.')}</p>

      <Row wrap fill className="doctor_lane_actions">
        {can_operate ? (
          <>
            <Button variant="primary" icon="user_plus" loading={working} disabled={line.is_empty || Boolean(line.serving)} onClick={() => run(() => queues_service.call(doctor.id), 'Patient Called')}>
              <ResponsiveLabel long="Call next patient" short="Call next" />
            </Button>
            <Button icon="check" disabled={!line.serving || working} onClick={() => run(() => queues_service.finish(doctor.id), 'Consult Finished')}>
              Finish
            </Button>
          </>
        ) : null}
        <Button icon="eye" onClick={peek}>
          <ResponsiveLabel long="Peek next" short="Peek" />
        </Button>
        <Button icon="info" onClick={status}>
          <ResponsiveLabel long="Queue status" short="Status" />
        </Button>
      </Row>
    </section>
  );
}

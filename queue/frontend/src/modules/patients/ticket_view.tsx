import { Button } from '../../components/common/button';
import { Modal } from '../../components/common/modal';
import { APP_NAME } from '../../config/api_config';
import { format_text } from '../../shared/utils/format_text';
import { format_clock, format_money_minor } from '../../shared/utils/formatters';
import type { Patient } from '../../types';
import '../payments/print.css';
import './ticket_view.css';

interface TicketViewProps {
  patient: Patient;
  on_close: () => void;
}

export function TicketView({ patient, on_close }: TicketViewProps) {
  return (
    <Modal
      title="Patient Ticket"
      on_close={on_close}
      footer={
        <>
          <Button icon="printer" onClick={() => window.print()}>
            Print
          </Button>
          <Button variant="primary" onClick={on_close}>
            Done
          </Button>
        </>
      }
    >
      <div className="ticket_view print_area">
        <p className="ticket_view_brand">{APP_NAME}</p>
        <p className="ticket_view_number">{patient.number}</p>
        <p className="ticket_view_name">{patient.full_name}</p>
        <p className="ticket_view_meta">{format_clock(patient.registered_at)}</p>
        <ul className="plain_list ticket_view_lines">
          {patient.consults.map((consult) => (
            <li className="ticket_view_line" key={consult.id}>
              <span>
                <strong>{consult.doctor_code}</strong> {consult.doctor_name}
                <br />
                <span className="ticket_view_meta">{consult.complaint}</span>
              </span>
              <span>{format_money_minor(consult.fee_minor)}</span>
            </li>
          ))}
        </ul>
        <p className="ticket_view_total">
          <span>{format_text('Total to pay')}</span>
          <span>{format_money_minor(patient.total_minor)}</span>
        </p>
        <p className="ticket_view_meta">{format_text('Go to the payment desk with this number.')}</p>
      </div>
    </Modal>
  );
}

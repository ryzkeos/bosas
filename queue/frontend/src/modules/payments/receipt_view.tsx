import { Button } from '../../components/common/button';
import { Modal } from '../../components/common/modal';
import { APP_NAME } from '../../config/api_config';
import { METHOD_OPTIONS } from '../../shared/constants/option_labels';
import { format_text } from '../../shared/utils/format_text';
import { format_clock, format_date, format_money_minor, show } from '../../shared/utils/formatters';
import type { Receipt } from '../../types';
import './print.css';
import './receipt_view.css';

interface ReceiptViewProps {
  receipt: Receipt;
  on_close: () => void;
}

export function ReceiptView({ receipt, on_close }: ReceiptViewProps) {
  const method = METHOD_OPTIONS.find((option) => option.value === receipt.method)?.label ?? receipt.method;
  return (
    <Modal
      title="Receipt"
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
      <div className="receipt_view print_area">
        <p className="receipt_view_brand">{APP_NAME}</p>
        <p className="receipt_view_meta">{format_text('Official receipt')}</p>
        <p className="receipt_view_number">{receipt.receipt_number}</p>
        <p className="receipt_view_meta">
          {format_date(receipt.paid_at.slice(0, 10))} · {format_clock(receipt.paid_at)}
        </p>
        <p className="receipt_view_patient">
          {receipt.patient.number} · {receipt.patient.full_name}
        </p>
        <ul className="plain_list receipt_view_lines">
          {receipt.patient.consults.map((consult) => (
            <li className="receipt_view_line" key={consult.id}>
              <span>
                <strong>{consult.doctor_code}</strong> {consult.doctor_name}
                <br />
                <span className="receipt_view_meta">
                  {consult.complaint}
                  {consult.position ? ` · position ${consult.position} in line` : ''}
                </span>
              </span>
              <span>{format_money_minor(consult.fee_minor)}</span>
            </li>
          ))}
        </ul>
        <dl className="receipt_view_totals">
          <div>
            <dt>{format_text('Total')}</dt>
            <dd>{format_money_minor(receipt.total_minor)}</dd>
          </div>
          <div>
            <dt>{method}</dt>
            <dd>{format_money_minor(receipt.tendered_minor)}</dd>
          </div>
          <div>
            <dt>{format_text('Change')}</dt>
            <dd>{format_money_minor(receipt.change_minor)}</dd>
          </div>
        </dl>
        <p className="receipt_view_meta">
          {format_text('Cashier')}: {show(receipt.cashier_name)}
          {receipt.reference_number ? ` · Ref ${receipt.reference_number}` : ''}
        </p>
        <p className="receipt_view_meta">{format_text('Watch the board for your number. Thank you.')}</p>
      </div>
    </Modal>
  );
}

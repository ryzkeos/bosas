import Link from "next/link";
import { Button } from "@/components/common/button";
import { Row } from "@/components/common/row";
import { StatusTag } from "@/components/common/status_tag";
import { TableWrapper } from "@/components/common/table_wrapper";
import { display_date } from "@/shared/utils/calendar_utils";
import { format_money } from "@/shared/utils/formatters";
import type { Booking } from "@/types/api";

interface Props { rows: Booking[]; admin: boolean; onCheckOut?: (booking: Booking) => void; onCancel?: (booking: Booking) => void }

export function BookingsTable({ rows, admin, onCheckOut, onCancel }: Props) {
  return (
    <TableWrapper label="Bookings">
      <table className="data_table" style={{ minWidth: "56rem" }}>
        <thead><tr><th data-align="left">Reference</th><th data-align="left">Guest</th><th>Room</th><th>Check-In</th><th>Until</th><th>Nights</th><th>Total</th><th>Status</th><th>Actions</th></tr></thead>
        <tbody>
          {rows.map((b) => (
            <tr key={b.id}>
              <td data-align="left">{b.reference}</td><td data-align="left" title={b.guest_name}>{b.guest_name}</td>
              <td>{b.room_no} <span className="muted">[{b.room_index}]</span></td><td>{display_date(b.check_in)}</td><td>{display_date(b.check_out)}</td><td>{b.nights}</td><td>{format_money(b.total_cents)}</td>
              <td><StatusTag status={b.status} /></td>
              <td><Row justify="center"><Link href={`/receipt/${b.reference}`} className="button button_secondary">Receipt</Link>{b.status === "booked" && admin && onCheckOut && <Button onClick={() => onCheckOut(b)}>Check Out</Button>}{b.status === "booked" && !admin && onCancel && <Button variant="danger" onClick={() => onCancel(b)}>Cancel</Button>}</Row></td>
            </tr>
          ))}
        </tbody>
      </table>
    </TableWrapper>
  );
}

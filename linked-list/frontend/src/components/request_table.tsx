import type { ReactNode } from 'react';
import { genre_label } from '../lib/catalog';
import { format_stamp } from '../lib/format';
import type { SongRequest } from '../lib/types';
import { StatusTag } from './status_tag';

interface RequestTableProps {
  requests: SongRequest[];
  show_user?: boolean;
  actions?: (request: SongRequest) => ReactNode;
}

export function RequestTable({ requests, show_user = false, actions }: RequestTableProps) {
  return (
    <div className="table_wrap">
      <table className="data_table">
        <thead>
          <tr>
            <th>Sent</th>
            {show_user ? <th>Requested By</th> : null}
            <th>Song</th>
            <th>Singer</th>
            <th>Status</th>
            {actions ? <th className="align_center">Actions</th> : null}
          </tr>
        </thead>
        <tbody>
          {requests.map((item) => (
            <tr key={item.id}>
              <td className="nowrap">{format_stamp(item.created_at)}</td>
              {show_user ? (
                <td className="cell_truncate" title={item.user_name}>
                  {item.user_name}
                </td>
              ) : null}
              <td className="cell_truncate" title={`${item.title} by ${item.artist} (${genre_label(item.genre)})`}>
                {item.title}
                <span className="cell_sub">{item.artist}</span>
              </td>
              <td className="cell_truncate" title={item.singer}>
                {item.singer}
              </td>
              <td>
                <StatusTag status={item.status} />
                {item.note ? (
                  <span className="cell_sub" title={item.note}>
                    {item.note}
                  </span>
                ) : null}
              </td>
              {actions ? <td className="align_center">{actions(item)}</td> : null}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

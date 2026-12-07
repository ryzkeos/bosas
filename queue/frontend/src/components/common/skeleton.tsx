import { Row } from './row';
import './skeleton.css';

interface SkeletonProps {
  width?: string;
  height?: string;
}

export function Skeleton({ width = '100%', height = '1rem' }: SkeletonProps) {
  return <span className="skeleton" style={{ width, height }} aria-hidden="true" />;
}

interface ListSkeletonProps {
  rows?: number;
  label?: string;
}

export function ListSkeleton({ rows = 6, label = 'Loading' }: ListSkeletonProps) {
  return (
    <div className="list_skeleton" role="status" aria-label={label}>
      {Array.from({ length: rows }, (_, index) => (
        <div className="list_skeleton_row" key={index}>
          <Skeleton width="28%" />
          <Skeleton width="18%" />
          <Skeleton width="12%" />
          <Skeleton width="16%" />
        </div>
      ))}
    </div>
  );
}

export function CardSkeleton({ count = 4 }: { count?: number }) {
  return (
    <Row wrap fill justify="between" label="Loading" className="card_skeleton">
      {Array.from({ length: count }, (_, index) => (
        <div className="card_skeleton_item" key={index}>
          <Skeleton width="45%" height="0.875rem" />
          <Skeleton width="30%" height="1.75rem" />
        </div>
      ))}
    </Row>
  );
}

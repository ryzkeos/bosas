import './logo.css';

interface LogoProps {
  size?: 'small' | 'large';
}

export function Logo({ size = 'small' }: LogoProps) {
  return (
    <svg className={`logo logo_${size}`} viewBox="0 0 32 32" aria-hidden="true" focusable="false">
      <rect className="logo_badge" width="32" height="32" rx="8" />
      <path className="logo_mark" d="M13 6h6v5h5v6h-5v5h-6v-5H8v-6h5z" />
      <circle className="logo_dot_filled" cx="11" cy="27" r="1.5" />
      <circle className="logo_dot" cx="16" cy="27" r="1.4" />
      <circle className="logo_dot" cx="21" cy="27" r="1.4" />
    </svg>
  );
}

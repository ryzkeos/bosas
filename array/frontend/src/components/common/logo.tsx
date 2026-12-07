import { APP_NAME } from "@/config/app_config";

interface LogoProps { size?: number; name?: boolean; className?: string }

const WINDOWS = [[18, 15], [26, 15], [18, 22], [26, 22]] as const;

export function LogoMark({ size = 32 }: { size?: number }) {
  return (
    <svg className="logo_mark" width={size} height={size} viewBox="0 0 48 48" aria-hidden="true" focusable="false">
      <rect className="logo_bg" width="48" height="48" rx="12" />
      <rect className="logo_drop" x="13" y="9" width="22" height="30" rx="3" />
      {WINDOWS.map(([x, y]) => <rect key={`${x}_${y}`} className="logo_window" x={x} y={y} width="4" height="4" rx="1" />)}
      <rect className="logo_window" x="21" y="30" width="6" height="9" rx="1" />
    </svg>
  );
}

export function Logo({ size = 32, name = true, className }: LogoProps) {
  const [first, ...rest] = APP_NAME.split(" ");
  return (
    <span className={`logo ${className ?? ""}`}>
      <LogoMark size={size} />
      {name && <span className="logo_name">{first} <span className="logo_accent">{rest.join(" ")}</span></span>}
    </span>
  );
}

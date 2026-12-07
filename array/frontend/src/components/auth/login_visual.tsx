import { Logo } from "@/components/common/logo";

const COLS = 4;
const ROWS = 3;
const WIN_W = 84;
const WIN_H = 70;
const GAP = 16;
const LEFT = (560 - (COLS * WIN_W + (COLS - 1) * GAP)) / 2;
const TOP = 70;
const LIT = new Set([1, 2, 4, 10]);
const LIVE = 6;

export function LoginVisual() {
  return (
    <aside className="login_visual" aria-hidden="true">
      <Logo size={52} className="login_logo" />
      <svg className="visual_art" viewBox="0 0 560 420" role="presentation" focusable="false">
        <rect className="hotel_wall" x={LEFT - 24} y="30" width={COLS * WIN_W + (COLS - 1) * GAP + 48} height={ROWS * WIN_H + (ROWS - 1) * GAP + 150} rx="18" />
        <rect className="hotel_sign" x="190" y="46" width="180" height="14" rx="7" />
        {Array.from({ length: COLS * ROWS }, (_, index) => {
          const x = LEFT + (index % COLS) * (WIN_W + GAP);
          const y = TOP + Math.floor(index / COLS) * (WIN_H + GAP);
          const cls = index === LIVE ? "hotel_window hotel_window_live" : LIT.has(index) ? "hotel_window hotel_window_lit" : "hotel_window";
          return <rect key={index} className={cls} x={x} y={y} width={WIN_W} height={WIN_H} rx="10" />;
        })}
        <rect className="hotel_door" x="250" y="330" width="60" height="76" rx="10" />
        <rect className="hotel_door_glass" x="259" y="341" width="42" height="40" rx="6" />
      </svg>
    </aside>
  );
}

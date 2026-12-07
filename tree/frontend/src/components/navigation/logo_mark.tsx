import styles from "./logo_mark.module.css";

export function LogoMark() {
  return (
    <svg className={styles.mark} viewBox="0 0 64 64" aria-hidden="true" focusable="false">
      <rect className={styles.bg} width="64" height="64" rx="14" />
      <g className={styles.glyph}>
        <path d="M16 32C26 32 24 17 40 17 M16 32H44 M16 32C26 32 24 47 40 47" strokeWidth="3.4" fill="none" />
        <circle className={styles.hub} cx="15" cy="32" r="6" />
        <circle cx="45" cy="17" r="5" />
        <circle cx="48" cy="32" r="5" />
        <circle cx="45" cy="47" r="5" />
      </g>
    </svg>
  );
}

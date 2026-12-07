import { initial_of } from '../lib/format';

export function Avatar({ name, src, size = 'medium' }: { name: string; src?: string; size?: 'medium' | 'large' }) {
  return (
    <span className={`avatar${size === 'large' ? ' avatar_large' : ''}`} aria-hidden="true">
      {src ? <img src={src} alt="" /> : initial_of(name)}
    </span>
  );
}

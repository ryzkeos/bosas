import { initial_of } from '../lib/format';

export function Avatar({ name, size = 'medium' }: { name: string; size?: 'medium' | 'large' }) {
  return (
    <span className={`avatar${size === 'large' ? ' avatar_large' : ''}`} aria-hidden="true">
      {initial_of(name)}
    </span>
  );
}

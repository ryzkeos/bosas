import { useEffect, useState } from 'react';
import { API_BASE_URL } from '../../config/api_config';
import { initials } from '../../shared/utils/formatters';
import './avatar.css';

interface AvatarProps {
  name: string;
  src?: string | null;
  size?: 'small' | 'medium' | 'large';
}

export function Avatar({ name, src, size = 'small' }: AvatarProps) {
  const [failed, set_failed] = useState(false);

  useEffect(() => {
    set_failed(false);
  }, [src]);

  return (
    <span className={`avatar avatar_${size}`} role="img" aria-label={name}>
      {src && !failed ? (
        <img className="avatar_image" src={`${API_BASE_URL}${src}`} alt="" onError={() => set_failed(true)} />
      ) : (
        <span className="avatar_initials" aria-hidden="true">
          {initials(name)}
        </span>
      )}
    </span>
  );
}

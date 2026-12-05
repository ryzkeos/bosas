import { useEffect } from 'react';

export function use_document_title(title: string | null): void {
  useEffect(() => {
    document.title = title ? `${title} · Gala Plan` : 'Gala Plan';
  }, [title]);
}

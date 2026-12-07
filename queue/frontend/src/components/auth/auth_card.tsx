import type { ReactNode } from 'react';
import { format_text } from '../../shared/utils/format_text';
import './auth_card.css';

interface AuthCardProps {
  title: string;
  subtitle: string;
  children: ReactNode;
  footer: ReactNode;
}

export function AuthCard({ title, subtitle, children, footer }: AuthCardProps) {
  return (
    <section className="auth_card">
      <h1 className="auth_card_title">{format_text(title)}</h1>
      <p className="auth_card_subtitle">{format_text(subtitle)}</p>
      <div className="auth_card_body">{children}</div>
      <div className="auth_card_footer">{footer}</div>
    </section>
  );
}

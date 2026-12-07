import type { FormEvent, ReactNode, RefObject } from 'react';
import { ThemeToggle } from './app_header';
import { Icon, type IconName } from './icons';
import { Logo } from './logo';

const chain = ['Now Playing', 'Up Next', 'Reserved', 'Reserved'];

const points: { icon: IconName; text: string }[] = [
  { icon: 'music', text: 'Browse The Catalog By Genre' },
  { icon: 'plus', text: 'Reserve, Prioritize And Cancel' },
  { icon: 'shield', text: 'Admins Manage, Users View' },
];

interface AuthLayoutProps {
  label: string;
  title: string;
  subtitle: string;
  form_ref: RefObject<HTMLFormElement | null>;
  on_submit: (event: FormEvent) => void;
  children: ReactNode;
}

export function AuthLayout({ label, title, subtitle, form_ref, on_submit, children }: AuthLayoutProps) {
  return (
    <main className="auth_page">
      <section className="auth_brand">
        <Logo size="large" />
        <div className="auth_story">
          <h2 className="auth_headline">Karaoke Reservations, Linked One Song At A Time</h2>
          <p className="auth_lead">Reserve Songs, Add Priority Picks And Keep The Whole Queue In Order</p>
          <ol className="auth_chain" aria-hidden="true">
            {chain.map((name, index) => (
              <li key={`${name}_${index}`} className="auth_chain_node" style={{ animationDelay: `${index * 0.6}s` }}>
                {index === 0 ? <em className="auth_chain_tag">Head</em> : null}
                <span>{name}</span>
                <i />
              </li>
            ))}
          </ol>
        </div>
        <ul className="auth_points">
          {points.map((point) => (
            <li key={point.text}>
              <Icon name={point.icon} size={18} />
              <span>{point.text}</span>
            </li>
          ))}
        </ul>
      </section>
      <section className="auth_panel" aria-label={label}>
        <div className="auth_tools">
          <ThemeToggle />
        </div>
        <form ref={form_ref} className="auth_card" onSubmit={on_submit} noValidate aria-labelledby="auth_title">
          <div className="auth_card_head">
            <span className="auth_card_logo">
              <Logo />
            </span>
            <h1 id="auth_title" className="auth_title">
              {title}
            </h1>
            <p className="auth_subtitle">{subtitle}</p>
          </div>
          {children}
        </form>
      </section>
    </main>
  );
}

export function focus_first_error(form: HTMLFormElement | null) {
  window.setTimeout(() => form?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus(), 0);
}

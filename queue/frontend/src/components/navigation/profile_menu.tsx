import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { use_auth } from '../../state/auth_context';
import { use_toast } from '../common/toast';
import { format_text } from '../../shared/utils/format_text';
import { Avatar } from '../common/avatar';
import { Icon, type IconName } from '../common/icon';
import './profile_menu.css';

interface MenuItem {
  label: string;
  icon: IconName;
  run: () => void;
}

export function ProfileMenu() {
  const { user, logout } = use_auth();
  const { notify } = use_toast();
  const navigate = useNavigate();
  const [open, set_open] = useState(false);
  const menu_id = useId();
  const root_ref = useRef<HTMLDivElement>(null);
  const trigger_ref = useRef<HTMLButtonElement>(null);
  const menu_ref = useRef<HTMLDivElement>(null);

  const name = user?.full_name ?? '';

  const items: MenuItem[] = [
    { label: 'Home', icon: 'home', run: () => navigate('/') },
    { label: 'Profile', icon: 'user', run: () => navigate('/profile') },
    {
      label: 'Log Out',
      icon: 'log_out',
      run: () => {
        logout().catch(() => notify('Log out failed. Try again.', 'error'));
      },
    },
  ];

  useEffect(() => {
    if (!open) return;
    menu_ref.current?.querySelector<HTMLElement>('[role="menuitem"]')?.focus();
    const on_press = (event: MouseEvent) => {
      if (!root_ref.current?.contains(event.target as Node)) set_open(false);
    };
    document.addEventListener('mousedown', on_press);
    return () => document.removeEventListener('mousedown', on_press);
  }, [open]);

  const close_to_trigger = () => {
    set_open(false);
    trigger_ref.current?.focus();
  };

  const on_menu_key = (event: KeyboardEvent<HTMLDivElement>) => {
    const nodes = Array.from(menu_ref.current?.querySelectorAll<HTMLElement>('[role="menuitem"]') ?? []);
    const index = nodes.indexOf(document.activeElement as HTMLElement);
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      nodes[(index + 1) % nodes.length]?.focus();
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      nodes[(index - 1 + nodes.length) % nodes.length]?.focus();
    } else if (event.key === 'Home') {
      event.preventDefault();
      nodes[0]?.focus();
    } else if (event.key === 'End') {
      event.preventDefault();
      nodes[nodes.length - 1]?.focus();
    } else if (event.key === 'Escape') {
      event.preventDefault();
      close_to_trigger();
    } else if (event.key === 'Tab') {
      set_open(false);
    }
  };

  return (
    <div className="profile_menu" ref={root_ref}>
      <button
        ref={trigger_ref}
        type="button"
        className="profile_menu_trigger"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? menu_id : undefined}
        aria-label={format_text(`Account Menu for ${name}`)}
        onClick={() => set_open((current) => !current)}
        onKeyDown={(event) => {
          if (event.key === 'ArrowDown' && !open) {
            event.preventDefault();
            set_open(true);
          }
        }}
      >
        <Avatar name={name} />
        <span className="profile_menu_name">{name}</span>
        <Icon name="chevron_down" />
      </button>
      {open ? (
        <div className="profile_menu_list" id={menu_id} role="menu" ref={menu_ref} onKeyDown={on_menu_key}>
          {items.map((item) => (
            <button
              key={item.label}
              type="button"
              role="menuitem"
              tabIndex={-1}
              className="profile_menu_item"
              onClick={() => {
                set_open(false);
                item.run();
              }}
            >
              <Icon name={item.icon} />
              <span>{format_text(item.label)}</span>
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}

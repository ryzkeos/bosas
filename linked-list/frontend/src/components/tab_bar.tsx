import { use_auth } from '../context/auth_context';
import { Link, use_router } from '../lib/router';
import { Icon, type IconName } from './icons';

const tabs: { label: string; icon: IconName; to: string; admin?: boolean }[] = [
  { label: 'Queue', icon: 'list', to: '/' },
  { label: 'Catalog', icon: 'music', to: '/catalog' },
  { label: 'Admin', icon: 'shield', to: '/admin', admin: true },
];

export function TabBar() {
  const { path } = use_router();
  const { user } = use_auth();
  return (
    <nav className="tab_bar" aria-label="Sections">
      {tabs
        .filter((tab) => !tab.admin || user?.role === 'admin')
        .map((tab) => (
          <Link key={tab.label} to={tab.to} title={tab.label} className={`tab${path === tab.to || (tab.to === '/' && path === '/login') ? ' is_active' : ''}`} active_class="">
            <Icon name={tab.icon} size={18} />
            <span className="tab_label">{tab.label}</span>
          </Link>
        ))}
    </nav>
  );
}

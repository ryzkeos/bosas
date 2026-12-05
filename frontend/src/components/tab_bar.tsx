import { Link, use_router } from '../lib/router';
import { Icon, type IconName } from './icons';

const tabs: { label: string; icon: IconName; to: string }[] = [
  { label: 'Queue', icon: 'list', to: '/' },
  { label: 'Memory', icon: 'memory', to: '/memory' },
  { label: 'Guide', icon: 'book', to: '/guide' },
];

export function TabBar() {
  const { path } = use_router();
  return (
    <nav className="tab_bar" aria-label="Sections">
      {tabs.map((tab) => (
        <Link key={tab.label} to={tab.to} className={`tab${path === tab.to || (tab.to === '/' && path === '/login') ? ' is_active' : ''}`} active_class="">
          <Icon name={tab.icon} size={18} />
          <span>{tab.label}</span>
        </Link>
      ))}
    </nav>
  );
}

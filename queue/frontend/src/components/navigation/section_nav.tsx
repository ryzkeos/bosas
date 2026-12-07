import { NavLink } from 'react-router-dom';
import { use_auth } from '../../state/auth_context';
import { Icon, type IconName } from '../common/icon';
import { ResponsiveLabel } from '../common/responsive_label';
import { Row } from '../common/row';
import type { UserRole } from '../../types';
import './section_nav.css';

interface NavItem {
  to: string;
  icon: IconName;
  long: string;
  short: string;
  roles: UserRole[];
  end?: boolean;
}

const NAV_ITEMS: NavItem[] = [
  { to: '/', icon: 'layout', long: 'Dashboard', short: 'Home', roles: ['admin', 'desk', 'cashier', 'doctor'], end: true },
  { to: '/desk', icon: 'clipboard', long: 'Information desk', short: 'Desk', roles: ['admin', 'desk'] },
  { to: '/payment', icon: 'wallet', long: 'Payment', short: 'Pay', roles: ['admin', 'cashier'] },
  { to: '/queues', icon: 'queue', long: 'Doctor queues', short: 'Lines', roles: ['admin', 'desk', 'cashier', 'doctor'] },
  { to: '/doctors', icon: 'stethoscope', long: 'Doctors', short: 'Doctors', roles: ['admin'] },
  { to: '/staff', icon: 'users', long: 'Staff', short: 'Staff', roles: ['admin'] },
];

export function SectionNav() {
  const { user } = use_auth();
  const items = NAV_ITEMS.filter((item) => user && item.roles.includes(user.role));
  return (
    <nav className="section_nav" aria-label="Main">
      <Row as="ul" justify="between" fill>
        {items.map((item) => (
          <li key={item.to} className="section_nav_item">
            <NavLink to={item.to} end={item.end} className="section_nav_link">
              <Icon name={item.icon} />
              <ResponsiveLabel long={item.long} short={item.short} />
            </NavLink>
          </li>
        ))}
      </Row>
    </nav>
  );
}

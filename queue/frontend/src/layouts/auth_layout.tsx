import { Outlet } from 'react-router-dom';
import { AuthShowcase } from '../components/auth/auth_showcase';
import { IconButton } from '../components/common/icon_button';
import { Logo } from '../components/common/logo';
import { APP_NAME } from '../config/api_config';
import { use_theme } from '../state/theme_context';
import './auth_layout.css';

export function AuthLayout() {
  const { theme, toggle_theme } = use_theme();
  return (
    <div className="auth_layout">
      <AuthShowcase />
      <main className="auth_layout_panel" id="main_content">
        <div className="auth_layout_tools">
          <IconButton
            icon={theme === 'dark' ? 'sun' : 'moon'}
            label={theme === 'dark' ? 'Use Light Theme' : 'Use Dark Theme'}
            onClick={toggle_theme}
          />
        </div>
        <div className="auth_layout_brand">
          <Logo />
          <span className="auth_layout_name">{APP_NAME}</span>
        </div>
        <Outlet />
      </main>
    </div>
  );
}

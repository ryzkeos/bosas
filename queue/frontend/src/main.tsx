import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { App } from './app';
import { ToastProvider } from './components/common/toast';
import { AuthProvider } from './state/auth_context';
import { ThemeProvider } from './state/theme_context';
import './styles/tokens.css';
import './styles/base.css';

const root_element = document.getElementById('app_root');

if (root_element) {
  createRoot(root_element).render(
    <StrictMode>
      <ThemeProvider>
        <ToastProvider>
          <AuthProvider>
            <BrowserRouter>
              <App />
            </BrowserRouter>
          </AuthProvider>
        </ToastProvider>
      </ThemeProvider>
    </StrictMode>,
  );
}

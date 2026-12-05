import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { App } from './app';
import { AuthProvider } from './context/auth_context';
import { PicksProvider } from './context/picks_context';
import { UiProvider } from './context/ui_context';
import './styles/tokens.css';
import './styles/global.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <UiProvider>
          <PicksProvider>
            <App />
          </PicksProvider>
        </UiProvider>
      </AuthProvider>
    </BrowserRouter>
  </StrictMode>,
);

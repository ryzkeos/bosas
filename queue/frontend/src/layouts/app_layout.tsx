import { Suspense } from 'react';
import { Outlet } from 'react-router-dom';
import { AppHeader } from '../components/navigation/app_header';
import { SectionNav } from '../components/navigation/section_nav';
import { ListSkeleton } from '../components/common/skeleton';
import './app_layout.css';

export function AppLayout() {
  return (
    <>
      <a className="skip_link" href="#main_content">
        Skip to Content
      </a>
      <div className="app_chrome">
        <div className="app_width">
          <AppHeader />
          <SectionNav />
        </div>
      </div>
      <main id="main_content" className="app_main app_width" tabIndex={-1}>
        <Suspense fallback={<ListSkeleton />}>
          <Outlet />
        </Suspense>
      </main>
    </>
  );
}

import { useEffect } from 'react';
import { AppHeader } from '../components/app_header';
import { Button } from '../components/button';
import { CatalogSidebar } from '../components/catalog_sidebar';
import { StatePanel } from '../components/state_panel';
import { TabBar } from '../components/tab_bar';
import { match_view, use_router } from '../lib/router';
import { GuideView } from './guide_view';
import { MemoryView } from './memory_view';
import { QueueView } from './queue_view';

const names = { queue: 'Queue', memory: 'Memory', guide: 'Guide', none: 'Not Found' } as const;

export function ShellPage() {
  const { path, navigate } = use_router();
  const view = match_view(path);

  useEffect(() => {
    document.title = `${names[view]} | Mic Queue`;
  }, [view]);

  let content;
  if (view === 'queue') content = <QueueView />;
  else if (view === 'memory') content = <MemoryView />;
  else if (view === 'guide') content = <GuideView />;
  else
    content = (
      <section className="panel">
        <StatePanel kind="empty" title="Page Not Found" message="That address does not exist in Mic Queue." action={<Button variant="primary" onClick={() => navigate('/')}>Go Home</Button>} />
      </section>
    );

  return (
    <div className="shell">
      <a className="skip_link" href="#main">
        Skip To Content
      </a>
      <AppHeader />
      <TabBar />
      <div className="shell_body">
        <CatalogSidebar />
        <main id="main" className="content" tabIndex={-1}>
          {content}
        </main>
      </div>
    </div>
  );
}

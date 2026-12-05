import { useState } from 'react';
import { Link } from 'react-router-dom';
import { AsyncView } from '../components/async_view';
import { BackButton } from '../components/back_button';
import { EmptyState } from '../components/empty_state';
import { FormModal } from '../components/form_modal';
import { PlusIcon } from '../components/icons';
import { PageHead } from '../components/page_head';
import { CardGridSkeleton } from '../components/skeleton';
import { use_auth } from '../context/auth_context';
import { use_ui } from '../context/ui_context';
import { use_async } from '../hooks/use_async';
import { use_document_title } from '../hooks/use_document_title';
import { api } from '../lib/api';
import {
  theme_fields, theme_initial, theme_payload,
  category_fields, category_initial, category_payload,
  inclusion_fields, inclusion_initial, inclusion_payload,
} from '../lib/forms';

type Dialog = 'category' | 'theme' | 'inclusion' | null;

export function InputPage() {
  const { is_admin, is_ready } = use_auth();
  const { notify } = use_ui();
  const board = use_async(() => (is_admin ? api.list_categories() : Promise.resolve([])), [is_admin]);
  const [category_id, set_category_id] = useState('');
  const [theme_id, set_theme_id] = useState('');
  const [dialog, set_dialog] = useState<Dialog>(null);
  const [added, set_added] = useState<{ id: string; name: string } | null>(null);
  const detail = use_async(() => (category_id ? api.get_category(category_id) : Promise.resolve(null)), [category_id]);
  use_document_title('Input Info');

  if (!is_ready) return null;
  if (!is_admin) {
    return (
      <>
        <BackButton />
        <EmptyState title="Admins Only" message="Only an admin can input new information." />
      </>
    );
  }

  const themes = detail.data?.themes ?? [];

  return (
    <>
      <BackButton />
      <PageHead title="Input Info" subtitle="Add a category, a theme or a inclusion to the system." />
      <AsyncView state={board} skeleton={<CardGridSkeleton count={2} />}>
        {(categories) => (
          <section className="section input_panel" aria-label="Input info">
            <div className="input_steps">
              <div className="input_step">
                <label htmlFor="input_category">1. Category</label>
                <select
                  id="input_category"
                  value={category_id}
                  onChange={(event) => {
                    set_category_id(event.target.value);
                    set_theme_id('');
                  }}
                >
                  <option value="">Choose a category</option>
                  {categories.map((category) => (
                    <option key={category.id} value={category.id}>
                      {category.name}
                    </option>
                  ))}
                </select>
                <button type="button" className="button" onClick={() => set_dialog('category')}>
                  <PlusIcon />
                  New Category
                </button>
              </div>
              <div className="input_step">
                <label htmlFor="input_theme">2. Theme</label>
                <select id="input_theme" value={theme_id} disabled={!category_id} onChange={(event) => set_theme_id(event.target.value)}>
                  <option value="">{category_id ? 'Choose a theme' : 'Pick a category first'}</option>
                  {themes.map((theme) => (
                    <option key={theme.id} value={theme.id}>
                      {theme.name}
                    </option>
                  ))}
                </select>
                <button type="button" className="button" disabled={!category_id} onClick={() => set_dialog('theme')}>
                  <PlusIcon />
                  New Theme
                </button>
              </div>
              <div className="input_step">
                <span className="input_label">3. Inclusion</span>
                <button type="button" className="button button_primary" disabled={!theme_id} onClick={() => set_dialog('inclusion')}>
                  <PlusIcon />
                  New Inclusion
                </button>
              </div>
            </div>
            {added && (
              <p className="input_done" role="status">
                Saved. <Link to={`/inclusions/${added.id}`}>Open {added.name}</Link>
              </p>
            )}
          </section>
        )}
      </AsyncView>

      {dialog === 'category' && (
        <FormModal
          title="Add Category"
          fields={category_fields}
          initial={category_initial(null)}
          submit_label="Add Category"
          on_submit={async (values) => {
            await api.save('categories', null, category_payload(values));
            notify('Category Added', 'success');
            board.reload();
          }}
          on_close={() => set_dialog(null)}
        />
      )}
      {dialog === 'theme' && category_id && (
        <FormModal
          title="Add Theme"
          fields={theme_fields}
          initial={theme_initial(null)}
          submit_label="Add Theme"
          on_submit={async (values) => {
            await api.save('themes', null, theme_payload(values, category_id));
            notify('Theme Added', 'success');
            detail.reload();
          }}
          on_close={() => set_dialog(null)}
        />
      )}
      {dialog === 'inclusion' && theme_id && (
        <FormModal
          title="Add Inclusion"
          fields={inclusion_fields(themes)}
          initial={inclusion_initial(null, theme_id)}
          submit_label="Add Inclusion"
          on_submit={async (values) => {
            const created = await api.save('inclusions', null, inclusion_payload(values));
            set_added({ id: created.id, name: values.name ?? 'the inclusion' });
            notify('Inclusion Added', 'success');
          }}
          on_close={() => set_dialog(null)}
        />
      )}
    </>
  );
}

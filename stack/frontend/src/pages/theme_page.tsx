import { useState } from 'react';
import { useParams } from 'react-router-dom';
import { AsyncView } from '../components/async_view';
import { EmptyState } from '../components/empty_state';
import { FormModal } from '../components/form_modal';
import { EditIcon, PlusIcon } from '../components/icons';
import { InclusionRow } from '../components/inclusion_row';
import { PageHead } from '../components/page_head';
import { CardGridSkeleton, DetailSkeleton } from '../components/skeleton';
import { StackTrail } from '../components/stack_trail';
import { use_auth } from '../context/auth_context';
import { use_ui } from '../context/ui_context';
import { use_async } from '../hooks/use_async';
import { use_delete } from '../hooks/use_delete';
import { use_document_title } from '../hooks/use_document_title';
import { api } from '../lib/api';
import { inclusion_fields, inclusion_initial, inclusion_payload, theme_fields, theme_initial, theme_payload } from '../lib/forms';
import { format_text } from '../lib/text_case';
import type { Inclusion } from '../lib/types';

type Dialog = { kind: 'inclusion'; inclusion: Inclusion | null } | { kind: 'theme' } | null;

export function ThemePage() {
  const { theme_id = '' } = useParams();
  const { is_admin } = use_auth();
  const { notify } = use_ui();
  const state = use_async(() => api.get_theme(theme_id), [theme_id]);
  const { request_delete, is_busy } = use_delete(state.reload);
  const [dialog, set_dialog] = useState<Dialog>(null);
  use_document_title(state.data?.theme.name ?? null);

  return (
    <AsyncView state={state} skeleton={<><DetailSkeleton /><CardGridSkeleton count={3} /></>}>
      {({ theme, category, themes, inclusions }) => {
        const actions = is_admin ? (
          <>
            <button type="button" className="button" onClick={() => set_dialog({ kind: 'theme' })}>
              <EditIcon />
              Edit Theme
            </button>
            <button type="button" className="button button_primary" onClick={() => set_dialog({ kind: 'inclusion', inclusion: null })}>
              <PlusIcon />
              Add Inclusion
            </button>
          </>
        ) : undefined;

        return (
          <>
            <StackTrail levels={[{ label: 'Plan Board', to: '/browse' }, { label: category.name, to: `/categories/${category.id}` }, { label: theme.name }]} />
            <PageHead title={theme.name} subtitle={category.name} image_url={theme.image_url} actions={actions} />
            {theme.description && (
              <div className="text_block">
                <p>{format_text(theme.description)}</p>
              </div>
            )}

            <section className="section" aria-labelledby="inclusions_heading">
              <h2 id="inclusions_heading" className="section_title">Inclusions</h2>
              {inclusions.length === 0 ? (
                <EmptyState title="No Inclusions Yet" message={is_admin ? 'Add the first inclusion for this theme.' : 'No inclusions have been added yet.'} />
              ) : (
                <ul className="inclusion_list">
                  {inclusions.map((inclusion) => (
                    <InclusionRow
                      key={inclusion.id}
                      inclusion={inclusion}
                      is_busy={is_busy}
                      on_edit={is_admin ? () => set_dialog({ kind: 'inclusion', inclusion }) : undefined}
                      on_delete={
                        is_admin
                          ? () => request_delete({ resource: 'inclusions', id: inclusion.id, title: 'Delete Inclusion', message: `Delete "${inclusion.name}"? This cannot be undone.`, success: 'Inclusion Deleted' })
                          : undefined
                      }
                    />
                  ))}
                </ul>
              )}
            </section>

            {dialog?.kind === 'theme' && (
              <FormModal
                title="Edit Theme"
                fields={theme_fields}
                initial={theme_initial(theme)}
                submit_label="Save Changes"
                on_submit={async (values) => {
                  await api.save('themes', theme.id, theme_payload(values, category.id));
                  notify('Theme Updated', 'success');
                  state.reload();
                }}
                on_close={() => set_dialog(null)}
              />
            )}
            {dialog?.kind === 'inclusion' && (
              <FormModal
                title={dialog.inclusion ? 'Edit Inclusion' : 'Add Inclusion'}
                fields={inclusion_fields(themes)}
                initial={inclusion_initial(dialog.inclusion, theme.id)}
                submit_label={dialog.inclusion ? 'Save Changes' : 'Add Inclusion'}
                on_submit={async (values) => {
                  await api.save('inclusions', dialog.inclusion?.id ?? null, inclusion_payload(values));
                  notify(dialog.inclusion ? 'Inclusion Updated' : 'Inclusion Added', 'success');
                  state.reload();
                }}
                on_close={() => set_dialog(null)}
              />
            )}
          </>
        );
      }}
    </AsyncView>
  );
}

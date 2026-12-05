import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { AsyncView } from '../components/async_view';
import { FormModal } from '../components/form_modal';
import { EditIcon, StarIcon, TrashIcon } from '../components/icons';
import { InclusionRow } from '../components/inclusion_row';
import { PageHead } from '../components/page_head';
import { DetailSkeleton } from '../components/skeleton';
import { StackTrail } from '../components/stack_trail';
import { use_auth } from '../context/auth_context';
import { use_picks } from '../context/picks_context';
import { use_ui } from '../context/ui_context';
import { use_async } from '../hooks/use_async';
import { use_delete } from '../hooks/use_delete';
import { use_document_title } from '../hooks/use_document_title';
import { api } from '../lib/api';
import { inclusion_fields, inclusion_initial, inclusion_payload } from '../lib/forms';
import { format_money } from '../lib/format';
import { format_text } from '../lib/text_case';

export function InclusionPage() {
  const { inclusion_id = '' } = useParams();
  const navigate = useNavigate();
  const { is_admin } = use_auth();
  const { notify } = use_ui();
  const { has, toggle } = use_picks();
  const state = use_async(() => api.get_inclusion(inclusion_id), [inclusion_id]);
  const [is_editing, set_editing] = useState(false);
  const { request_delete, is_busy } = use_delete(() => navigate(state.data ? `/themes/${state.data.theme.id}` : '/browse'));
  use_document_title(state.data?.inclusion.name ?? null);

  return (
    <AsyncView state={state} skeleton={<DetailSkeleton />}>
      {({ inclusion, theme, category, themes, siblings }) => {
        const picked = has(inclusion.id);
        const actions = (
          <>
            <button type="button" className="button button_primary" aria-pressed={picked} onClick={() => toggle(inclusion.id)}>
              <StarIcon filled={picked} />
              {picked ? 'Picked' : 'Pick'}
            </button>
            {is_admin && (
              <>
                <button type="button" className="button" onClick={() => set_editing(true)} disabled={is_busy}>
                  <EditIcon />
                  Edit
                </button>
                <button
                  type="button"
                  className="button button_danger"
                  disabled={is_busy}
                  onClick={() => request_delete({ resource: 'inclusions', id: inclusion.id, title: 'Delete Inclusion', message: `Delete "${inclusion.name}"? This cannot be undone.`, success: 'Inclusion Deleted' })}
                >
                  <TrashIcon />
                  Delete
                </button>
              </>
            )}
          </>
        );
        return (
          <>
            <StackTrail
              levels={[
                { label: 'Plan Board', to: '/browse' },
                { label: category.name, to: `/categories/${category.id}` },
                { label: theme.name, to: `/themes/${theme.id}` },
                { label: inclusion.name },
              ]}
            />
            <PageHead title={inclusion.name} subtitle={`${format_money(inclusion.price_php)} per ${inclusion.unit} · ${theme.name}`} image_url={inclusion.image_url} actions={actions} />
            {inclusion.description && (
              <div className="text_block">
                <p>{format_text(inclusion.description)}</p>
              </div>
            )}
            <p className="section_note">
              Part of <Link to={`/themes/${theme.id}`}>{theme.name}</Link> in <Link to={`/categories/${category.id}`}>{category.name}</Link>.
            </p>
            {siblings.length > 0 && (
              <section className="section" aria-labelledby="siblings_heading">
                <h2 id="siblings_heading" className="section_title">More From {theme.name}</h2>
                <ul className="inclusion_list">
                  {siblings.map((item) => (
                    <InclusionRow key={item.id} inclusion={item} />
                  ))}
                </ul>
              </section>
            )}
            {is_editing && (
              <FormModal
                title="Edit Inclusion"
                fields={inclusion_fields(themes)}
                initial={inclusion_initial(inclusion, theme.id)}
                submit_label="Save Changes"
                on_submit={async (values) => {
                  await api.save('inclusions', inclusion.id, inclusion_payload(values));
                  notify('Inclusion Updated', 'success');
                  state.reload();
                }}
                on_close={() => set_editing(false)}
              />
            )}
          </>
        );
      }}
    </AsyncView>
  );
}

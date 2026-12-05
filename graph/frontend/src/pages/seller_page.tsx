import { use_load } from '../components/admin/use_load';
import { ErrorState, Skeleton } from '../components/ui/feedback';
import StoreFormPage from './admin/store_form_page';
import { ManageScope } from '../lib/manage_scope';
import { http } from '../lib/api';
import { use_document_title } from '../lib/hooks';
import type { Store } from '../lib/types';

export function SellerPage() {
  use_document_title('My Business');
  const { data, loading, error, reload } = use_load(signal => http.get<{ data: Store }>('/seller/store', signal), []);
  return (
    <div className="container seller-page admin-content">
      {error ? (
        <ErrorState message={error} on_retry={reload} />
      ) : loading || !data ? (
        <div className="card card-pad">
          <Skeleton height="2rem" width="40%" />
          <div className="skeleton-gap" />
          <Skeleton height="12rem" />
        </div>
      ) : (
        <ManageScope.Provider value={{ base: '/seller', store_id: data.data.id, list_path: null }}>
          <StoreFormPage />
        </ManageScope.Provider>
      )}
    </div>
  );
}

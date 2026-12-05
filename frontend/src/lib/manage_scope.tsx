import { createContext, useContext } from 'react';

export interface ManageScopeValue {
  base: '/admin' | '/seller';
  store_id: string | null;
  list_path: string | null;
}

export const ManageScope = createContext<ManageScopeValue>({ base: '/admin', store_id: null, list_path: '/admin/stores' });

export function use_manage_scope() {
  return useContext(ManageScope);
}

'use client';

import { createContext, useContext } from 'react';
import { canAny } from '../lib/permissions';

// The admin shell provides the effective permission lists resolved by the
// server-side page guard. Action components can then ask about a capability
// without every page having to thread a prop through the component tree.
const AdminPermissionContext = createContext(null);

export function AdminPermissionProvider({ admin, children }) {
  return (
    <AdminPermissionContext.Provider value={admin}>
      {children}
    </AdminPermissionContext.Provider>
  );
}

export function useAdminCan(keys) {
  return canAny(useContext(AdminPermissionContext), keys);
}

export function useAdminCanAny(keys) {
  return useAdminCan(keys);
}

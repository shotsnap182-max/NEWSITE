import type { ReactElement } from 'react';
import { Navigate, useLocation } from 'react-router-dom';

interface AdminRouteState {
  from?: Partial<{ pathname: string; search: string; hash: string }>;
  adminRestricted?: boolean;
}

/**
 * Phase 1 guard: no authentication provider is integrated yet, so no admin
 * session can exist and every /admin/* route is redirected to the login
 * screen. The complete requested destination (pathname, search and hash)
 * travels in router state (`from`) so a future Firebase Authentication
 * integration (planned Phase 6) can restore it after a real sign-in. Replace
 * this check with a real session lookup at that point — a localStorage flag
 * must never be treated as authentication.
 */
export default function RequireAdmin({ children }: { children: ReactElement }) {
  const location = useLocation();

  const isAuthenticated = false;
  if (isAuthenticated) {
    return children;
  }

  return (
    <Navigate
      to="/admin/login"
      replace
      state={{
        adminRestricted: true,
        from: {
          pathname: location.pathname,
          search: location.search,
          hash: location.hash,
        },
      } satisfies AdminRouteState}
    />
  );
}

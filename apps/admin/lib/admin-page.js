import { createAdminServerSession } from './admin-server-session.js';
import { readAdminSession, toAdminUser } from './admin-session.js';
import {
  canAccessPath,
  normalizeEffectivePermissions,
} from './permissions.js';

// Server-side page guard for the admin UI. It keeps unauthenticated visitors
// out of the shell and re-checks the admin role against the API, because the
// `admin_user` cookie is readable by the browser and must never be trusted.
// Every admin BFF route and the tourism API must enforce the role on their own
// as well.
export async function requireAdminPage(context) {
  const session = createAdminServerSession(context.req, context.res);
  let result;

  try {
    result = await session.request('/v1/users/me');
  } catch (error) {
    if (error?.errorCode === 'MFA_ENROLLMENT_REQUIRED') {
      return { redirect: { destination: '/mfa-setup', permanent: false } };
    }

    if (error?.errorCode === 'ADMIN_IP_DENIED') {
      return {
        redirect: { destination: '/signin?notice=ip-denied', permanent: false },
      };
    }

    if (error?.status === 401) {
      return { redirect: { destination: '/signin', permanent: false } };
    }

    throw error;
  }

  const user = result.ok ? toAdminUser(result.data?.user) : null;

  if (!user) {
    return { redirect: { destination: '/signin', permanent: false } };
  }

  // Resolve the effective permissions for this request. The endpoint is
  // `no-store`, so a role change takes effect on the next navigation instead
  // of lingering in a cached response.
  let permissionsResult;

  try {
    permissionsResult = await session.request('/v1/users/me/permissions');
  } catch (error) {
    if (error?.errorCode === 'MFA_ENROLLMENT_REQUIRED') {
      return { redirect: { destination: '/mfa-setup', permanent: false } };
    }

    if (error?.errorCode === 'ADMIN_IP_DENIED') {
      return {
        redirect: { destination: '/signin?notice=ip-denied', permanent: false },
      };
    }

    if (error?.status === 401) {
      return { redirect: { destination: '/signin', permanent: false } };
    }

    // An older API deployment without the permissions endpoint keeps working
    // as before: the admin object has no resolved lists, so checks do not
    // hide anything and the API still enforces every call.
    if (error?.status === 404) {
      permissionsResult = null;
    } else {
      throw error;
    }
  }

  let admin = user;

  if (permissionsResult) {
    if (!permissionsResult.ok) {
      return { redirect: { destination: '/signin', permanent: false } };
    }

    const effective = normalizeEffectivePermissions(permissionsResult.data);
    admin = {
      ...user,
      permissions: effective.permissions,
      rights: effective.rights,
    };
  }

  const pathname = context.resolvedUrl || context.req?.url || '/';

  if (!canAccessPath(admin, pathname)) {
    // The API remains the authority; this only keeps a page the caller cannot
    // use out of the rendered shell. The overview explains the redirect.
    return {
      redirect: { destination: '/?access=denied', permanent: false },
    };
  }

  return { props: { admin } };
}

// Used by the sign-in page to avoid showing the form to a signed-in admin.
export async function redirectSignedInAdmin(context) {
  const initial = readAdminSession(context.req);
  const existing = toAdminUser(initial.user);

  if (existing?.mfaEnrollmentRequired) {
    return { redirect: { destination: '/mfa-setup', permanent: false } };
  }

  const session = createAdminServerSession(context.req, context.res);

  try {
    const result = await session.request('/v1/users/me');

    if (result.ok && toAdminUser(result.data?.user)) {
      return { redirect: { destination: '/', permanent: false } };
    }
  } catch (error) {
    if (error?.errorCode === 'MFA_ENROLLMENT_REQUIRED') {
      return { redirect: { destination: '/mfa-setup', permanent: false } };
    }

    // If the API is unavailable, show the form rather than turning the sign-in
    // page into a 500.
  }

  return { props: {} };
}

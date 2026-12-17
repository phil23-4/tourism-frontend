import { createAdminServerSession } from './admin-server-session.js';
import { toAdminUser } from './admin-session.js';

// Server-side page guard for the admin UI. It keeps unauthenticated visitors
// out of the shell and re-checks the admin role against the API, because the
// `admin_user` cookie is readable by the browser and must never be trusted.
// Every admin BFF route and the tourism API must enforce the role on their own
// as well.
export async function requireAdminPage(context) {
  const session = createAdminServerSession(context.req, context.res);
  const result = await session.request('/v1/users/me');
  const user = result.ok ? toAdminUser(result.data?.user) : null;

  if (!user) {
    return { redirect: { destination: '/signin', permanent: false } };
  }

  return { props: { admin: user } };
}

// Used by the sign-in page to avoid showing the form to a signed-in admin.
export async function redirectSignedInAdmin(context) {
  const session = createAdminServerSession(context.req, context.res);

  try {
    const result = await session.request('/v1/users/me');

    if (result.ok && toAdminUser(result.data?.user)) {
      return { redirect: { destination: '/', permanent: false } };
    }
  } catch (error) {
    // If the API is unavailable, show the form rather than turning the sign-in
    // page into a 500.
  }

  return { props: {} };
}

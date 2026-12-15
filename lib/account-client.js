// Browser-side helper for the same-origin account BFF routes. Auth tokens stay
// inside HttpOnly cookies, so the page only ever talks to /api/account*.

export { clientRequest as accountRequest } from './client-request.js';

import { requireAdminApi } from '../../../lib/admin-bff.js';

// Verified admin identity for the browser. Unlike GET /api/session, which only
// reports the readable admin_user cookie, this route always checks the token
// against /v1/users/me.
export default async function handler(req, res) {
  const context = await requireAdminApi(req, res, { methods: ['GET'] });

  if (!context) return;

  return res.status(200).json({ ok: true, admin: context.admin });
}

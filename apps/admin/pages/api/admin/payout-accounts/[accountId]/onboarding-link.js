import { requireAdminApi, sendAdminError } from '../../../../../lib/admin-bff.js';
import { createAdminPayoutOnboardingLink } from '../../../../../lib/finance-server.js';

function firstQuery(value) {
  return Array.isArray(value) ? value[0] : value;
}

export default async function handler(req, res) {
  const context = await requireAdminApi(req, res, { methods: ['POST'] });

  if (!context) return;

  const accountId = firstQuery(req.query.accountId);

  try {
    const result = await createAdminPayoutOnboardingLink(
      context.session,
      accountId
    );
    return res.status(200).json({ ok: true, ...result });
  } catch (error) {
    return sendAdminError(
      res,
      error,
      'We could not create an onboarding link. Please try again.'
    );
  }
}

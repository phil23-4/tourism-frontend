import { InlineMessage } from '../ui';
import { formatFinanceDateTime } from '../../lib/finance';

export default function OnboardingLinkNotice({ link }) {
  if (!link?.onboardingUrl) return null;

  return (
    <InlineMessage tone="info" className="mt-4">
      <span className="font-medium">Hosted onboarding link ready.</span>{' '}
      <a
        href={link.onboardingUrl}
        target="_blank"
        rel="noreferrer"
        className="font-medium text-ink underline underline-offset-4"
      >
        Open Stripe onboarding
      </a>
      {link.expiresAt ? (
        <span className="block text-[13px] leading-[18px] text-ink-muted">
          Expires {formatFinanceDateTime(link.expiresAt)}
        </span>
      ) : null}
    </InlineMessage>
  );
}

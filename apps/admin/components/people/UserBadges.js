import Badge from '../ui/Badge';
import { roleLabel } from '../../lib/users';

export default function UserRoleBadge({ role }) {
  return <Badge tone="neutral">{roleLabel(role)}</Badge>;
}

export function EmailVerificationBadge({ verified }) {
  return (
    <Badge tone={verified ? 'positive' : 'neutral'}>
      {verified ? 'Email verified' : 'Email not verified'}
    </Badge>
  );
}

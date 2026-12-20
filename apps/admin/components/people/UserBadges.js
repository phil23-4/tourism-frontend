import Badge from '../ui/Badge';
import { roleLabel } from '../../lib/users';

export default function UserRoleBadge({ role, roles }) {
  return <Badge tone="neutral">{roleLabel(role, roles)}</Badge>;
}

export function EmailVerificationBadge({ verified }) {
  return (
    <Badge tone={verified ? 'positive' : 'neutral'}>
      {verified ? 'Email verified' : 'Email not verified'}
    </Badge>
  );
}

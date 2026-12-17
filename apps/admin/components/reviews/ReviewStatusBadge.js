import Badge from '../ui/Badge';
import {
  reviewReportStatusLabel,
  reviewStatusLabel,
} from '../../lib/reviews';

const REVIEW_TONES = {
  published: 'positive',
  flagged: 'warning',
  hidden: 'danger',
};

const REPORT_TONES = {
  pending: 'warning',
  resolved: 'positive',
  dismissed: 'neutral',
};

export default function ReviewStatusBadge({ status }) {
  return (
    <Badge tone={REVIEW_TONES[status] || 'neutral'}>
      {reviewStatusLabel(status)}
    </Badge>
  );
}

export function ReviewReportStatusBadge({ status }) {
  return (
    <Badge tone={REPORT_TONES[status] || 'neutral'}>
      {reviewReportStatusLabel(status)}
    </Badge>
  );
}

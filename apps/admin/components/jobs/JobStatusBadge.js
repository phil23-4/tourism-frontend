import Badge from '../ui/Badge';
import { jobStatusLabel, jobStatusTone } from '../../lib/jobs';

export default function JobStatusBadge({ status }) {
  return (
    <Badge tone={jobStatusTone(status)}>{jobStatusLabel(status)}</Badge>
  );
}

import { Badge } from '../ui';
import {
  giftCardStatusLabel,
  giftCardStatusTone,
} from '../../lib/gift-cards';

export default function GiftCardStatusBadge({ status }) {
  return (
    <Badge tone={giftCardStatusTone(status)}>
      {giftCardStatusLabel(status)}
    </Badge>
  );
}

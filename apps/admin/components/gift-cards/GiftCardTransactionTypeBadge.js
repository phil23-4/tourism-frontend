import { Badge } from '../ui';
import {
  giftCardTransactionTypeLabel,
  giftCardTransactionTypeTone,
} from '../../lib/gift-cards';

export default function GiftCardTransactionTypeBadge({ type }) {
  return (
    <Badge tone={giftCardTransactionTypeTone(type)}>
      {giftCardTransactionTypeLabel(type)}
    </Badge>
  );
}

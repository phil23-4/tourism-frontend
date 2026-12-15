import ReviewCard from './ReviewCard';
import { reviewAuthorId } from '../../../lib/reviews';

export default function Reviews({
  reviews = [],
  currentUserId = null,
  canManage = false,
  canModerate = false,
  onEdit,
  onDelete,
}) {
  if (!reviews || reviews.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-[#dcd8d0] bg-[#fbfaf7] px-6 py-12 text-center">
        <p className="text-sm text-ink-muted">No reviews yet.</p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
      {reviews.map((review, index) => {
        const isOwn =
          Boolean(currentUserId) && reviewAuthorId(review) === currentUserId;

        return (
          <ReviewCard
            key={review.id || index}
            review={review}
            isOwn={isOwn}
            canEdit={isOwn && canManage}
            canDelete={(isOwn && canManage) || canModerate}
            onEdit={onEdit}
            onDelete={onDelete}
          />
        );
      })}
    </div>
  );
}

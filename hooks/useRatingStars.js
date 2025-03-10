import { useMemo } from 'react';

export function useRatingStars(rating) {
  const fullStars = useMemo(() => Math.floor(rating), [rating]);
  const halfStars = useMemo(() => (rating % 1 >= 0.5 ? 1 : 0), [rating]);
  const emptyStars = useMemo(
    () => 5 - fullStars - halfStars,
    [fullStars, halfStars]
  );

  return { fullStars, halfStars, emptyStars };
}

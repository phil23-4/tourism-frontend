import PlaceCard from '../common/PlaceCard';

function tourImage(tour) {
  return (
    tour.mainImage?.url ||
    tour.images?.find((image) => image?.url)?.url ||
    '/images/hero.svg'
  );
}

export default function TourCard({ experience, index }) {
  const title = experience.title || experience.name || 'Tour';
  const duration = Number(experience.duration);
  const price = experience.priceDiscount ?? experience.price;

  return (
    <PlaceCard
      href={`/tours/${experience.slug}`}
      image={tourImage(experience)}
      title={title}
      badge={experience.category || 'Experience'}
      rating={experience.ratingsAverage}
      reviews={experience.ratingsQuantity}
      meta={`${Number.isFinite(duration) && duration > 0
        ? `${duration} ${duration === 1 ? 'day' : 'days'}`
        : 'Duration on request'}${
        experience.maxGroupSize ? ` · Max ${experience.maxGroupSize}` : ''
      }`}
      summary={experience.summary}
      price={price}
      priceSuffix="per person"
      aspect="aspect-[4/3]"
      priority={index === 0}
    />
  );
}

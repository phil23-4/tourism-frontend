import PlaceCard from './PlaceCard';

function experienceImage(experience) {
  const first = (experience.images || []).find(
    (item) => item.type !== 'video' && item.url
  );
  return first?.url || experience.mainImage?.url || experience.images?.[0]?.url || '/images/hero.svg';
}

export default function ExperienceCard({ experience, index, tag, height }) {
  const title = experience.title || experience.name || 'Experience';
  const href =
    experience.href ||
    (experience.slug?.startsWith('/')
      ? experience.slug
      : `/tours/${experience.slug || ''}`);
  const duration = Number(experience.duration);

  return (
    <PlaceCard
      href={href}
      image={experienceImage(experience)}
      title={title}
      badge={tag || experience.category || 'Experience'}
      rating={experience.ratingsAverage}
      reviews={experience.ratingsQuantity}
      meta={`${Number.isFinite(duration) && duration > 0
        ? `${duration} ${duration === 1 ? 'day' : 'days'}`
        : 'Duration on request'}${
        experience.maxGroupSize ? ` · Max ${experience.maxGroupSize}` : ''
      }`}
      summary={experience.summary}
      price={experience.priceDiscount ?? experience.price}
      priceSuffix="per person"
      aspect={height === 'small' ? 'aspect-[4/3]' : 'aspect-[4/3]'}
      priority={index === 0}
    />
  );
}

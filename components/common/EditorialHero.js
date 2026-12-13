import Image from 'next/image';

/**
 * Shared editorial page hero. Matches the listing header band and the
 * homepage's photo-led splits: warm canvas, left-aligned display type and a
 * rounded supporting image on larger screens.
 */
export default function EditorialHero({
  eyebrow,
  title,
  description,
  image,
  imageAlt = '',
  priority = true,
  children,
}) {
  return (
    <header className="border-b border-[#ebe8e1] bg-[#f7f6f2]">
      <div className="wrap grid gap-9 py-10 sm:py-12 lg:grid-cols-[1.08fr_0.92fr] lg:items-center lg:gap-16 lg:py-16">
        <div className="max-w-2xl">
          <p className="eyebrow">{eyebrow}</p>
          <h1 className="display-sm mt-4">{title}</h1>
          {description ? (
            <p className="mt-5 max-w-xl text-base leading-7 text-ink-soft sm:text-lg sm:leading-8">
              {description}
            </p>
          ) : null}
          {children ? <div className="mt-8 flex flex-wrap gap-3">{children}</div> : null}
        </div>

        {image ? (
          <div className="relative aspect-[4/3] overflow-hidden rounded-[1.75rem] bg-[#e9e5dd] sm:aspect-[16/10] lg:aspect-[5/4]">
            <Image
              src={image}
              alt={imageAlt}
              fill
              priority={priority}
              sizes="(max-width: 1024px) 100vw, 46vw"
              className="object-cover"
            />
          </div>
        ) : null}
      </div>
    </header>
  );
}

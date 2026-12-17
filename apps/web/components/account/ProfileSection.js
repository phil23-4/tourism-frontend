export default function ProfileSection({
  id,
  eyebrow,
  title,
  description,
  children,
}) {
  return (
    <section
      id={id}
      aria-labelledby={`${id}-heading`}
      className="scroll-mt-28 rounded-3xl border border-[#ebe8e1] bg-white p-6 sm:p-8"
    >
      <div className="max-w-2xl">
        {eyebrow ? <p className="eyebrow">{eyebrow}</p> : null}
        <h2
          id={`${id}-heading`}
          className="mt-2 text-xl font-semibold tracking-[-0.02em] sm:text-2xl"
        >
          {title}
        </h2>
        {description ? (
          <p className="mt-2 text-sm leading-6 text-ink-muted">{description}</p>
        ) : null}
      </div>

      <div className="mt-7">{children}</div>
    </section>
  );
}

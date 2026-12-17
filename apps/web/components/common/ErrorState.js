import Link from 'next/link';

export default function ErrorState({
  code = '500',
  title = 'A wrong turn on our side.',
  description = 'Something went wrong while loading this page. The error has been reported — reload, or keep exploring from the homepage.',
  onReload,
}) {
  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#f7f6f2] px-5 py-20 sm:px-8">
      <div className="pointer-events-none absolute inset-0 map-fallback opacity-70" aria-hidden="true" />

      <div className="relative w-full max-w-xl rounded-[2rem] border border-[#e3dfd7] bg-white p-8 text-center shadow-soft sm:p-12">
        <p className="eyebrow justify-center">Error {code}</p>
        <h1 className="display-sm mt-4">{title}</h1>
        <p className="mx-auto mt-4 max-w-md text-[0.9375rem] leading-7 text-ink-soft">
          {description}
        </p>

        <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:justify-center">
          {onReload ? (
            <button type="button" onClick={onReload} className="btn-dark">
              Reload page
            </button>
          ) : null}
          <Link href="/" className="btn-outline">
            Go to homepage
          </Link>
          <Link href="/attractions" className="btn-outline">
            Browse attractions
          </Link>
        </div>

        <p className="mt-6 text-xs text-ink-muted">
          If it keeps happening,{' '}
          <Link href="/contact" className="underline underline-offset-2 hover:text-ink">
            contact us
          </Link>
          .
        </p>
      </div>
    </main>
  );
}

import Image from 'next/image';
import Link from 'next/link';
import Brand from '@visit-zimbabwe/ui/Brand';

export default function AuthShell({ title, subtitle, children }) {
  return (
    <div className="grid min-h-screen bg-white lg:grid-cols-[1.05fr_1fr]">
      <div className="relative hidden overflow-hidden bg-ink lg:block">
        <Image
          src="/images/home/hero.jpg"
          alt="Zimbabwean savannah at sunset"
          fill
          priority
          sizes="55vw"
          className="object-cover"
        />
        <div
          className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-black/45"
          aria-hidden="true"
        />
        <div className="relative z-10 flex h-full flex-col justify-between p-12 text-white xl:p-14">
          <Link href="/" aria-label="Visit Zimbabwe — home">
            <Brand light />
          </Link>

          <div className="max-w-md">
            <p className="text-3xl font-medium leading-[1.25] tracking-[-0.03em]">
              Waterfalls, wildlife and wide-open spaces.
            </p>
            <p className="mt-4 max-w-sm text-sm leading-6 text-white/70">
              Save the places you love, keep your enquiries in one place and plan
              a trip at your own pace.
            </p>
          </div>

          <p className="text-xs uppercase tracking-[0.16em] text-white/50">
            Visit Zimbabwe
          </p>
        </div>
      </div>

      <div className="flex items-center justify-center px-5 py-12 sm:px-10">
        <div className="w-full max-w-sm">
          <Link href="/" className="mb-10 inline-flex lg:hidden" aria-label="Visit Zimbabwe — home">
            <Brand />
          </Link>

          <Link
            href="/"
            className="text-sm text-ink-muted underline-offset-4 transition hover:text-ink hover:underline"
          >
            ← Back to Visit Zimbabwe
          </Link>

          <h1 className="mt-6 text-3xl font-semibold tracking-[-0.035em]">{title}</h1>
          {subtitle ? <p className="mt-3 text-sm leading-6 text-ink-muted">{subtitle}</p> : null}

          <div className="mt-8">{children}</div>
        </div>
      </div>
    </div>
  );
}

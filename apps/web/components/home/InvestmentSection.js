import Link from 'next/link';
import { ArrowUpRightIcon } from '@heroicons/react/24/outline';

const investmentLinks = [
  {
    title: 'Why invest in Zimbabwe',
    subtitle: 'Five reasons, one growing market',
    href: '/why-invest',
  },
  {
    title: 'Special economic zones',
    subtitle: 'Incentives built for operators',
    href: '/special-economic-zones',
  },
  {
    title: 'Meet in Zimbabwe',
    subtitle: 'Conferences, venues and events',
    href: '/meet-in-zim',
  },
  {
    title: 'Talk to our team',
    subtitle: 'Guidance from people on the ground',
    href: '/contact',
  },
];

export default function Investment() {
  return (
    <section className="bg-ink py-20 text-white sm:py-24 lg:py-28">
      <div className="wrap grid gap-14 lg:grid-cols-[1.05fr_1fr] lg:gap-24">
        <div>
          <p className="text-[0.6875rem] font-semibold uppercase tracking-[0.16em] text-white/55">
            Investment
          </p>
          <h2 className="display-sm mt-5 max-w-xl text-white">
            Build your next chapter in Zimbabwe.
          </h2>
          <p className="mt-6 max-w-lg text-base leading-7 text-white/70">
            A young, connected economy with abundant land, minerals and talent —
            and a government actively inviting private partners. Start with the
            essentials, then speak to our investment team.
          </p>

          <dl className="mt-10 grid max-w-md grid-cols-2 gap-8">
            <div>
              <dt className="text-4xl font-semibold tracking-[-0.04em] text-white">100%</dt>
              <dd className="mt-1 text-sm text-white/60">Foreign ownership in most sectors</dd>
            </div>
            <div>
              <dt className="text-4xl font-semibold tracking-[-0.04em] text-white">16</dt>
              <dd className="mt-1 text-sm text-white/60">National parks and safari areas</dd>
            </div>
          </dl>

          <Link
            href="/why-invest"
            className="btn-white mt-10"
          >
            Explore investment
            <ArrowUpRightIcon className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>

        <ul className="border-t border-white/15">
          {investmentLinks.map((item, index) => (
            <li key={item.href}>
              <Link
                href={item.href}
                className="group flex items-center gap-6 border-b border-white/15 py-6 transition-colors"
              >
                <span className="text-xs font-medium tabular-nums text-white/40">
                  0{index + 1}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-lg font-medium text-white transition-colors group-hover:text-white/80">
                    {item.title}
                  </span>
                  <span className="mt-1 block text-sm text-white/55">{item.subtitle}</span>
                </span>
                <ArrowUpRightIcon className="h-5 w-5 shrink-0 text-white/40 transition-all group-hover:translate-x-0.5 group-hover:text-white" />
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

import Link from 'next/link';
import { ArrowUpRightIcon } from '@heroicons/react/24/outline';

const meetings = [
  {
    title: 'Harare International Conference Centre',
    subtitle: 'Premier conference venue',
    image: '/images/events/event.jpg',
    href: '/meet-in-zim',
    meta: 'Up to 4,500 delegates',
  },
  {
    title: 'Victoria Falls Carnival',
    subtitle: 'Annual festival',
    image: '/images/events/conference.jpg',
    href: '/meet-in-zim',
    meta: 'New Year, Victoria Falls',
  },
  {
    title: 'Sanganai / Hlanganani',
    subtitle: 'World tourism expo',
    image: '/images/events/audience.jpg',
    href: '/meet-in-zim',
    meta: 'Africa meets the world',
  },
];

export default function MeetingSection() {
  return (
    <section className="section">
      <div className="wrap">
        <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="eyebrow">Business events</p>
            <h2 className="display-sm mt-4 max-w-lg">Meet in Zimbabwe.</h2>
            <p className="mt-4 max-w-md text-base leading-7 text-ink-soft">
              World-class venues, warm hospitality and the kind of backdrop that
              makes a conference unforgettable.
            </p>
          </div>
          <Link href="/meet-in-zim" className="link-arrow shrink-0">
            All events
            <ArrowUpRightIcon className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>

        <div className="mt-10 grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
          {meetings.map((meeting) => (
            <Link
              key={meeting.title}
              href={meeting.href}
              className="group block focus:outline-none focus-visible:ring-2 focus-visible:ring-ink focus-visible:ring-offset-4"
            >
              <div className="relative aspect-[4/3] overflow-hidden rounded-2xl bg-[#efede6]">
                {/* eslint-disable-next-line @next/next/no-img-element -- remote API-hosted event imagery */}
                <img
                  src={meeting.image}
                  alt={meeting.title}
                  loading="lazy"
                  className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.04]"
                />
                <span className="badge-glass absolute left-4 top-4">
                  {meeting.subtitle}
                </span>
              </div>
              <div className="mt-4 flex items-start justify-between gap-4">
                <div>
                  <h3 className="text-[0.9375rem] font-medium leading-6 text-ink">
                    {meeting.title}
                  </h3>
                  <p className="mt-1 text-[0.8125rem] text-ink-muted">{meeting.meta}</p>
                </div>
                <ArrowUpRightIcon className="mt-1 h-4 w-4 shrink-0 text-ink-muted transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
              </div>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}

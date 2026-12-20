'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/router';
import SubNav from '../common/SubNav';
import {
  ANNOUNCEMENT_UNREAD_EVENT,
  readAnnouncementUnreadEvent,
} from '../../lib/announcements';
import { clientRequest } from '../../lib/client-request';

const ACCOUNT_LINKS = [
  { name: 'Profile', href: '/profile' },
  { name: 'My bookings', href: '/account/bookings' },
  { name: 'My invoices', href: '/account/invoices' },
  { name: 'My reviews', href: '/account/reviews' },
  { name: 'Announcements', href: '/account/announcements' },
  { name: 'Notifications', href: '/account/notifications' },
  { name: 'Security', href: '/account/security' },
  { name: 'Wishlist', href: '/saved' },
];

const ANNOUNCEMENTS_HREF = '/account/announcements';

function unreadLabel(unreadCount) {
  return `${unreadCount} unread announcement${unreadCount === 1 ? '' : 's'}`;
}

// One navigation for every signed-in account page. Detail routes such as
// /account/bookings/[id] keep their parent destination active.
export default function AccountNav() {
  const router = useRouter();
  const [unreadCount, setUnreadCount] = useState(0);
  const revision = useRef(0);

  // Fetch the badge on every account route so it stays fresh after a reload.
  // The inbox dispatches ANNOUNCEMENT_UNREAD_EVENT when a read succeeds (or is
  // rolled back), which updates the shared badge without a second request.
  useEffect(() => {
    let active = true;
    const startedAt = revision.current;

    clientRequest(`/api/account/announcements?limit=1`)
      .then((payload) => {
        if (!active || revision.current !== startedAt) return;
        const value = Number(payload?.unreadCount);
        if (Number.isFinite(value)) {
          setUnreadCount(Math.max(0, Math.trunc(value)));
        }
      })
      .catch(() => {
        // A missing badge must never break navigation. 401s are handled by
        // the account page itself.
      });

    return () => {
      active = false;
    };
  }, [router.pathname]);

  useEffect(() => {
    function handleUnread(event) {
      revision.current += 1;
      setUnreadCount(readAnnouncementUnreadEvent(event));
    }

    window.addEventListener(ANNOUNCEMENT_UNREAD_EVENT, handleUnread);
    return () =>
      window.removeEventListener(ANNOUNCEMENT_UNREAD_EVENT, handleUnread);
  }, []);

  const activeHref =
    ACCOUNT_LINKS.find(
      (link) =>
        router.pathname === link.href ||
        router.pathname.startsWith(`${link.href}/`)
    )?.href || '';

  const links = ACCOUNT_LINKS.map((link) => {
    if (link.href !== ANNOUNCEMENTS_HREF) return link;

    return {
      ...link,
      name: (
        <span className="inline-flex items-center gap-1.5">
          {link.name}
          {unreadCount > 0 ? (
            <span
              aria-label={unreadLabel(unreadCount)}
              className="inline-flex min-w-[1.25rem] items-center justify-center rounded-full bg-accent px-1.5 text-[0.6875rem] font-semibold leading-5 text-white"
            >
              {unreadCount > 99 ? '99+' : unreadCount}
            </span>
          ) : null}
        </span>
      ),
    };
  });

  return (
    <SubNav label="Account pages" links={links} activeHref={activeHref} />
  );
}

'use client';

import { useRouter } from 'next/router';
import SubNav from '../common/SubNav';

const ACCOUNT_LINKS = [
  { name: 'Profile', href: '/profile' },
  { name: 'My bookings', href: '/account/bookings' },
  { name: 'My reviews', href: '/account/reviews' },
  { name: 'Notifications', href: '/account/notifications' },
  { name: 'Wishlist', href: '/saved' },
];

// One navigation for every signed-in account page. Detail routes such as
// /account/bookings/[id] keep their parent destination active.
export default function AccountNav() {
  const router = useRouter();
  const activeHref =
    ACCOUNT_LINKS.find(
      (link) =>
        router.pathname === link.href ||
        router.pathname.startsWith(`${link.href}/`)
    )?.href || '';

  return (
    <SubNav label="Account pages" links={ACCOUNT_LINKS} activeHref={activeHref} />
  );
}

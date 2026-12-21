import { useState } from 'react';
import Head from 'next/head';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { Dialog, DialogBackdrop, DialogPanel } from '@headlessui/react';
import {
  ArchiveBoxIcon,
  ArrowTopRightOnSquareIcon,
  ArrowDownTrayIcon,
  ArrowPathIcon,
  ArrowsRightLeftIcon,
  ChartBarIcon,
  BanknotesIcon,
  Bars3Icon,
  BellIcon,
  BookOpenIcon,
  BuildingStorefrontIcon,
  BuildingLibraryIcon,
  CalendarDaysIcon,
  ChatBubbleLeftRightIcon,
  Cog6ToothIcon,
  ClipboardDocumentCheckIcon,
  ClipboardDocumentListIcon,
  CreditCardIcon,
  DocumentTextIcon,
  EnvelopeIcon,
  GiftIcon,
  HeartIcon,
  HomeIcon,
  LifebuoyIcon,
  MapPinIcon,
  MegaphoneIcon,
  PhotoIcon,
  PowerIcon,
  QueueListIcon,
  ShieldCheckIcon,
  SignalIcon,
  TagIcon,
  TicketIcon,
  TrashIcon,
  UserGroupIcon,
  XMarkIcon,
} from '@heroicons/react/24/outline';
import Brand from '@visit-zimbabwe/ui/Brand';
import { adminLogout } from '../lib/admin-auth';
import GlobalSearch from './search/GlobalSearch';
import { canAny } from '../lib/permissions';
import { AdminPermissionProvider } from './AdminPermissionContext';
import Badge from './ui/Badge';

const WEB_URL = process.env.NEXT_PUBLIC_WEB_URL || 'https://visit-zimbabwe.com';

// `anyOf` lists mirror the credentials the API's per-page endpoints accept.
// An empty list means any signed-in administrator may open the page. The
// lists come from /v1/users/me/permissions and are never hard-coded rights of
// the app itself.
const NAV_SECTIONS = [
  {
    label: 'Operations',
    items: [
      { href: '/', label: 'Overview', icon: HomeIcon, anyOf: [] },
      {
        href: '/bookings',
        label: 'Bookings',
        icon: CalendarDaysIcon,
        anyOf: ['manageBookings', 'bookings.read'],
      },
      {
        href: '/reviews',
        label: 'Reviews',
        icon: ChatBubbleLeftRightIcon,
        anyOf: ['manageReviews', 'reviews.read'],
      },
      {
        href: '/support',
        label: 'Support',
        icon: LifebuoyIcon,
        anyOf: ['support.read'],
      },
      {
        href: '/reports',
        label: 'Reports',
        icon: ChartBarIcon,
        anyOf: ['analytics.read'],
      },
      {
        href: '/people',
        label: 'People',
        icon: UserGroupIcon,
        anyOf: ['manageUsers', 'getUsers', 'manageUser', 'people.read'],
      },
      {
        href: '/operations/approvals',
        label: 'Approvals',
        icon: ClipboardDocumentCheckIcon,
        anyOf: ['approvals.read'],
      },
      {
        href: '/operations/deletion-batches',
        label: 'Deletion batches',
        icon: ArchiveBoxIcon,
        anyOf: ['deletionBatches.read'],
      },
      {
        href: '/operations/bulk-operations',
        label: 'Bulk operations',
        icon: QueueListIcon,
        anyOf: ['operations.read'],
      },
      {
        href: '/operations/exports',
        label: 'Exports',
        icon: ArrowDownTrayIcon,
        anyOf: ['exports.read'],
      },
      {
        href: '/operations/jobs',
        label: 'Job health',
        icon: HeartIcon,
        anyOf: ['jobs.read'],
      },
      {
        href: '/operations/webhooks',
        label: 'Webhooks',
        icon: SignalIcon,
        anyOf: ['webhooks.read'],
      },
    ],
  },
  {
    label: 'Content',
    items: [
      {
        href: '/content/destinations',
        label: 'Destinations',
        icon: MapPinIcon,
        anyOf: ['manageDestinations'],
      },
      {
        href: '/content/attractions',
        label: 'Attractions',
        icon: BuildingStorefrontIcon,
        anyOf: ['manageAttractions'],
      },
      {
        href: '/content/tours',
        label: 'Tours',
        icon: TicketIcon,
        anyOf: ['manageTours'],
      },
      {
        href: '/media',
        label: 'Media library',
        icon: PhotoIcon,
        anyOf: ['media.read'],
      },
    ],
  },
  {
    label: 'Finance',
    items: [
      {
        href: '/finance/payments',
        label: 'Payments',
        icon: CreditCardIcon,
        anyOf: ['managePayments', 'payments.read'],
      },
      {
        href: '/finance/payouts',
        label: 'Payouts',
        icon: BanknotesIcon,
        anyOf: ['managePayments', 'payouts.read'],
      },
      {
        href: '/finance/payout-accounts',
        label: 'Payout accounts',
        icon: BuildingLibraryIcon,
        anyOf: ['managePayments', 'payouts.read'],
      },
      {
        href: '/finance/ledger',
        label: 'Ledger',
        icon: BookOpenIcon,
        anyOf: ['managePayments'],
      },
      {
        href: '/finance/promo-codes',
        label: 'Promo codes',
        icon: TagIcon,
        anyOf: ['promotions.manage'],
      },
      {
        href: '/finance/gift-cards',
        label: 'Gift cards',
        icon: GiftIcon,
        anyOf: ['giftcards.manage'],
      },
      {
        href: '/finance/gift-card-exceptions',
        label: 'Gift card exceptions',
        icon: GiftIcon,
        anyOf: ['giftcards.manage'],
      },
      {
        href: '/finance/deposit-schedules',
        label: 'Deposit schedules',
        icon: CalendarDaysIcon,
        anyOf: ['managePayments'],
      },
      {
        href: '/finance/invoices',
        label: 'Invoices',
        icon: DocumentTextIcon,
        anyOf: ['invoices.read'],
      },
      {
        href: '/finance/reconciliation',
        label: 'Reconciliation',
        icon: ArrowsRightLeftIcon,
        anyOf: ['reconciliation.read'],
      },
      {
        href: '/finance/accounting-exports',
        label: 'Accounting exports',
        icon: ArrowDownTrayIcon,
        anyOf: ['accounting.read'],
      },
    ],
  },
  {
    label: 'Recovery & audit',
    items: [
      {
        href: '/recovery/restore-requests',
        label: 'Restore requests',
        icon: ArrowPathIcon,
        anyOf: ['manageUsers'],
      },
      {
        href: '/recovery/deleted',
        label: 'Deleted records',
        icon: TrashIcon,
        anyOf: ['manageUsers'],
      },
      {
        href: '/recovery/audit',
        label: 'Audit log',
        icon: ClipboardDocumentListIcon,
        anyOf: ['manageUsers', 'audit.read'],
      },
    ],
  },
  {
    label: 'Communications',
    items: [
      {
        href: '/communications/notifications',
        label: 'Notification outbox',
        icon: BellIcon,
        anyOf: ['notifications.read'],
      },
      {
        href: '/communications/templates',
        label: 'Notification templates',
        icon: EnvelopeIcon,
        anyOf: ['templates.read'],
      },
      {
        href: '/communications/announcements',
        label: 'Announcements',
        icon: MegaphoneIcon,
        anyOf: ['announcements.manage'],
      },
    ],
  },
  {
    label: 'Workspace',
    items: [
      { href: '/settings', label: 'Settings', icon: Cog6ToothIcon, anyOf: [] },
      {
        href: '/roles',
        label: 'Roles & permissions',
        icon: ShieldCheckIcon,
        anyOf: ['roles.read'],
      },
    ],
  },
];

function isActive(router, href) {
  if (href === '/') return router.pathname === '/';
  return router.pathname === href || router.pathname.startsWith(`${href}/`);
}

function SidebarContent({ admin, onNavigate }) {
  const router = useRouter();

  const signOut = async () => {
    await adminLogout();
    await router.replace('/signin');
  };

  const initial = (admin?.username || admin?.email || 'A').slice(0, 1).toUpperCase();
  const visibleSections = NAV_SECTIONS.map((section) => ({
    ...section,
    items: section.items.filter((item) => canAny(admin, item.anyOf)),
  })).filter((section) => section.items.length > 0);

  return (
    <div className="flex h-full flex-col bg-paper">
      <div className="flex h-[72px] shrink-0 items-center border-b border-line-soft px-6">
        <Brand />
        <span className="ml-2.5 rounded-full bg-surface-muted px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-ink-muted">
          Admin
        </span>
      </div>

      <nav className="flex-1 overflow-y-auto px-4 py-5" aria-label="Admin navigation">
        {visibleSections.map((section) => (
          <div key={section.label} className="mb-6">
            <p className="mb-2 px-3 text-[11px] font-semibold uppercase tracking-[0.14em] text-ink-muted">
              {section.label}
            </p>
            <ul className="space-y-1">
              {section.items.map((item) => {
                const Icon = item.icon;
                const active = isActive(router, item.href);

                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      onClick={onNavigate}
                      aria-current={active ? 'page' : undefined}
                      className={`admin-nav-item ${active ? 'admin-nav-item-active' : ''}`}
                    >
                      <Icon className="h-[18px] w-[18px] shrink-0" aria-hidden="true" />
                      <span>{item.label}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      <div className="shrink-0 border-t border-line-soft p-4">
        <div className="flex items-center gap-3 px-1">
          <span
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-surface-muted text-sm font-semibold text-ink-soft"
            aria-hidden="true"
          >
            {initial}
          </span>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-sm font-medium text-ink">
              {admin?.username || 'Administrator'}
            </span>
            <span className="block truncate text-xs text-ink-muted">{admin?.email}</span>
          </span>
        </div>

        <div className="mt-3 space-y-1">
          <a
            href={WEB_URL}
            target="_blank"
            rel="noreferrer"
            className="admin-nav-item"
          >
            <ArrowTopRightOnSquareIcon
              className="h-[18px] w-[18px] shrink-0"
              aria-hidden="true"
            />
            <span>View website</span>
          </a>
          <button type="button" onClick={signOut} className="admin-nav-item w-full">
            <PowerIcon className="h-[18px] w-[18px] shrink-0" aria-hidden="true" />
            <span>Sign out</span>
          </button>
        </div>
      </div>
    </div>
  );
}

export default function AdminShell({ admin, title, description, actions, children }) {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <>
      <Head>
        <title>{`${title} | Visit Zimbabwe Admin`}</title>
      </Head>

      <a
        href="#admin-main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:rounded-full focus:bg-ink focus:px-4 focus:py-2 focus:text-sm focus:text-white"
      >
        Skip to content
      </a>

      <div className="min-h-screen bg-paper-warm">
        <aside className="fixed inset-y-0 left-0 hidden w-[264px] border-r border-line-soft lg:block">
          <SidebarContent admin={admin} />
        </aside>

        <Dialog open={mobileOpen} onClose={setMobileOpen} className="relative z-50 lg:hidden">
          <DialogBackdrop
            transition
            className="fixed inset-0 bg-ink/30 transition-opacity duration-200 data-[closed]:opacity-0"
          />
          <div className="fixed inset-0 flex">
            <DialogPanel
              transition
              className="relative flex w-full max-w-[288px] flex-col bg-paper shadow-soft transition-transform duration-200 data-[closed]:-translate-x-full"
            >
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                className="absolute right-3 top-4 z-10 inline-flex h-10 w-10 items-center justify-center rounded-full text-ink-soft hover:bg-surface-muted"
              >
                <span className="sr-only">Close navigation</span>
                <XMarkIcon className="h-5 w-5" aria-hidden="true" />
              </button>
              <SidebarContent admin={admin} onNavigate={() => setMobileOpen(false)} />
            </DialogPanel>
          </div>
        </Dialog>

        <div className="lg:pl-[264px]">
          <header className="sticky top-0 z-30 flex h-[72px] items-center gap-3 border-b border-line-soft bg-paper px-4 lg:px-8">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="inline-flex h-10 w-10 items-center justify-center rounded-full text-ink-soft hover:bg-surface-muted lg:hidden"
            >
              <span className="sr-only">Open navigation</span>
              <Bars3Icon className="h-5 w-5" aria-hidden="true" />
            </button>
            <span className="truncate text-sm font-medium text-ink">{title}</span>
            <span className="ml-auto flex items-center gap-2">
              <GlobalSearch />
              <Badge>Administrator</Badge>
            </span>
          </header>

          <main id="admin-main" className="px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
            <div className="mx-auto max-w-6xl">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <p className="admin-eyebrow">Admin</p>
                  <h1 className="mt-1.5 text-[1.875rem] leading-tight sm:text-4xl">
                    {title}
                  </h1>
                  {description && (
                    <p className="mt-2 max-w-2xl text-sm leading-[22px] text-ink-soft">
                      {description}
                    </p>
                  )}
                </div>
                {actions}
              </div>

              <div className="mt-6">
                <AdminPermissionProvider admin={admin}>
                  {children}
                </AdminPermissionProvider>
              </div>
            </div>
          </main>
        </div>
      </div>
    </>
  );
}

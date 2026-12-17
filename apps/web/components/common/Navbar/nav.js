'use client';

import Link from 'next/link';
import dynamic from 'next/dynamic';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/router';
import { Menu, MenuButton, MenuItem, MenuItems } from '@headlessui/react';
import {
  ArrowRightIcon,
  Bars3Icon,
  HeartIcon,
  MagnifyingGlassIcon,
  XMarkIcon,
} from '@heroicons/react/24/outline';
import Brand from '@visit-zimbabwe/ui/Brand';
import { useAuth } from '../../../hooks/useAuth';

const SearchDialog = dynamic(() => import('../SearchDialog'), { ssr: false });

const navLinks = [
  { name: 'Attractions', href: '/attractions' },
  { name: 'Tours', href: '/tours' },
  { name: 'Meet in Zim', href: '/meet-in-zim' },
  { name: 'Plan', href: '/plan' },
  { name: 'Invest', href: '/why-invest' },
  { name: 'About', href: '/about' },
];

const menuColumns = [
  {
    title: 'Explore',
    links: [
      { name: 'Attractions', href: '/attractions' },
      { name: 'Tours & experiences', href: '/tours' },
      { name: 'Meet in Zimbabwe', href: '/meet-in-zim' },
      { name: 'Why invest', href: '/why-invest' },
    ],
  },
  {
    title: 'Plan your trip',
    links: [
      { name: 'Trip planner', href: '/plan' },
      { name: 'Getting here', href: '/getting-here' },
      { name: 'Visa information', href: '/visa-information' },
      { name: 'Practical information', href: '/practical-information' },
      { name: 'Weather guide', href: '/weather' },
    ],
  },
  {
    title: 'Visit Zimbabwe',
    links: [
      { name: 'About Zimbabwe', href: '/about' },
      { name: 'Special economic zones', href: '/special-economic-zones' },
      { name: 'Wishlist', href: '/saved' },
      { name: 'Contact us', href: '/contact' },
    ],
  },
];

function LogoLink({ light, onClick, className = '' }) {
  return (
    <Link
      href="/"
      onClick={onClick}
      aria-label="Visit Zimbabwe — home"
      className={`inline-flex shrink-0 items-center ${className}`}
    >
      <Brand light={light} />
    </Link>
  );
}

export default function Navbar({ isTransparent = false }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const router = useRouter();
  const { user, isAuthenticated, signOut } = useAuth();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    setMenuOpen(false);
    setSearchOpen(false);
  }, [router.pathname]);

  useEffect(() => {
    document.body.style.overflow = menuOpen ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [menuOpen]);

  useEffect(() => {
    if (!menuOpen) return undefined;
    const onKey = (event) => {
      if (event.key === 'Escape') setMenuOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [menuOpen]);

  useEffect(() => {
    const onKey = (event) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setSearchOpen(true);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const transparent = isTransparent && !scrolled && !menuOpen;
  const isActive = (href) =>
    router.pathname === href || router.pathname.startsWith(`${href}/`);
  const wishlistActive = isActive('/saved');

  const handleSignOut = async () => {
    if (signingOut) return;

    setSigningOut(true);

    try {
      await signOut();
      setMenuOpen(false);
      await router.push('/');
    } finally {
      setSigningOut(false);
    }
  };

  return (
    <>
      <header
        className={`fixed inset-x-0 top-0 z-[100] transition-colors duration-300 ${
          transparent
            ? 'bg-gradient-to-b from-black/45 via-black/15 to-transparent text-white'
            : 'border-b border-[#ebe8e1] bg-white/95 text-ink backdrop-blur-xl'
        }`}
      >
        <div className="wrap flex h-[72px] items-center justify-between gap-4">
          <div className="flex min-w-0 items-center gap-8">
            <LogoLink light={transparent} />

            <nav aria-label="Primary" className="hidden items-center gap-6 lg:flex">
              {navLinks.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  className={`relative py-1 text-[0.8125rem] font-medium transition-colors ${
                    transparent
                      ? 'text-white/85 hover:text-white'
                      : 'text-ink-soft hover:text-ink'
                  } ${isActive(link.href) ? (transparent ? 'text-white' : 'text-ink') : ''}`}
                >
                  {link.name}
                  {isActive(link.href) && (
                    <span
                      className={`absolute -bottom-0.5 left-0 h-px w-full ${
                        transparent ? 'bg-white' : 'bg-ink'
                      }`}
                      aria-hidden="true"
                    />
                  )}
                </Link>
              ))}
            </nav>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              className={`hidden h-10 items-center gap-2 rounded-full border px-3.5 text-left text-[0.8125rem] transition md:flex xl:w-[240px] ${
                transparent
                  ? 'border-white/25 bg-white/15 text-white backdrop-blur-md hover:bg-white/25'
                  : 'border-[#e3dfd7] bg-white text-ink hover:border-ink'
              }`}
              aria-label="Search attractions, tours and destinations"
            >
              <MagnifyingGlassIcon className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span className={transparent ? 'text-white/85' : 'text-ink-muted'}>
                Where to?
              </span>
              <kbd
                className={`ml-auto hidden rounded-full border px-1.5 py-0.5 text-[0.625rem] xl:inline ${
                  transparent
                    ? 'border-white/25 text-white/70'
                    : 'border-[#e3dfd7] text-ink-muted'
                }`}
              >
                ⌘K
              </kbd>
            </button>

            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              aria-label="Search attractions, tours and destinations"
              className={`inline-flex h-10 w-10 items-center justify-center rounded-full border transition md:hidden ${
                transparent
                  ? 'border-white/25 bg-white/15 text-white backdrop-blur-md hover:bg-white/25'
                  : 'border-[#e3dfd7] bg-white text-ink hover:border-ink'
              }`}
            >
              <MagnifyingGlassIcon className="h-[18px] w-[18px]" aria-hidden="true" />
            </button>

            <Link
              href="/saved"
              aria-label="Wishlist"
              aria-current={wishlistActive ? 'page' : undefined}
              className={`hidden h-10 w-10 items-center justify-center rounded-full border transition sm:inline-flex ${
                transparent
                  ? wishlistActive
                    ? 'border-white bg-white text-ink hover:bg-white'
                    : 'border-white/25 bg-white/15 text-white backdrop-blur-md hover:bg-white/25'
                  : wishlistActive
                    ? 'border-ink bg-ink text-white'
                    : 'border-[#e3dfd7] bg-white text-ink hover:border-ink'
              }`}
            >
              <HeartIcon className="h-[18px] w-[18px]" aria-hidden="true" />
            </Link>

            {isAuthenticated ? (
              <Menu as="div" className="relative hidden sm:block">
                <MenuButton
                  className={`flex h-10 w-10 items-center justify-center rounded-full border text-sm font-semibold uppercase transition ${
                    transparent
                      ? 'border-white/30 bg-white/20 text-white backdrop-blur-md'
                      : 'border-[#e3dfd7] bg-[#f3f1eb] text-ink hover:border-ink'
                  }`}
                  aria-label="Account menu"
                >
                  {(user?.username || user?.email || 'V').slice(0, 1)}
                </MenuButton>
                <MenuItems className="absolute right-0 z-[110] mt-2 w-52 overflow-hidden rounded-2xl border border-[#ebe8e1] bg-white p-1.5 text-ink shadow-soft focus:outline-none">
                  <p className="truncate px-3 py-2 text-xs text-ink-muted">
                    {user?.email || user?.username || 'Signed in'}
                  </p>
                  <MenuItem>
                    {({ active }) => (
                      <Link
                        href="/profile"
                        className={`block rounded-xl px-3 py-2 text-sm ${
                          active ? 'bg-[#f5f3ee]' : ''
                        }`}
                      >
                        Profile &amp; settings
                      </Link>
                    )}
                  </MenuItem>
                  <MenuItem>
                    {({ active }) => (
                      <Link
                        href="/account/bookings"
                        className={`block rounded-xl px-3 py-2 text-sm ${
                          active ? 'bg-[#f5f3ee]' : ''
                        }`}
                      >
                        My bookings
                      </Link>
                    )}
                  </MenuItem>
                  <MenuItem>
                    {({ active }) => (
                      <Link
                        href="/saved"
                        className={`block rounded-xl px-3 py-2 text-sm ${
                          active ? 'bg-[#f5f3ee]' : ''
                        }`}
                      >
                        Wishlist
                      </Link>
                    )}
                  </MenuItem>
                  <MenuItem>
                    {({ active }) => (
                      <button
                        type="button"
                        onClick={handleSignOut}
                        disabled={signingOut}
                        aria-busy={signingOut}
                        className={`block w-full rounded-xl px-3 py-2 text-left text-sm ${
                          active ? 'bg-[#f5f3ee]' : ''
                        }`}
                      >
                        {signingOut ? 'Signing out…' : 'Sign out'}
                      </button>
                    )}
                  </MenuItem>
                </MenuItems>
              </Menu>
            ) : (
              <Link
                href="/login"
                className={`hidden rounded-full px-3 py-2 text-[0.8125rem] font-medium transition sm:block ${
                  transparent
                    ? 'text-white/85 hover:text-white'
                    : 'text-ink-soft hover:text-ink'
                }`}
              >
                Sign in
              </Link>
            )}

            <Link href="/plan" className="btn-dark btn-sm hidden lg:inline-flex">
              Plan a trip
            </Link>

            <button
              type="button"
              onClick={() => setMenuOpen(true)}
              className={`inline-flex h-10 w-10 items-center justify-center rounded-full border transition ${
                transparent
                  ? 'border-white/25 bg-white/15 text-white backdrop-blur-md hover:bg-white/25'
                  : 'border-[#e3dfd7] bg-white text-ink hover:border-ink'
              }`}
              aria-label="Open menu"
              aria-expanded={menuOpen}
            >
              <Bars3Icon className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>
        </div>
      </header>

      {/* Full-screen menu */}
      {menuOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Site menu"
          className="fixed inset-0 z-[130] overflow-y-auto bg-white"
        >
          <div className="wrap flex h-[72px] items-center justify-between">
            <LogoLink onClick={() => setMenuOpen(false)} />
            <button
              type="button"
              onClick={() => setMenuOpen(false)}
              className="icon-btn"
              aria-label="Close menu"
              autoFocus
            >
              <XMarkIcon className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>

          <div className="wrap grid gap-12 pb-20 pt-8 lg:grid-cols-[1.25fr_1fr] lg:gap-20 lg:pt-16">
            <div>
              <p className="eyebrow">Start exploring</p>
              <nav aria-label="Menu" className="mt-6 flex flex-col">
                {navLinks.map((link) => (
                  <Link
                    key={link.href}
                    href={link.href}
                    onClick={() => setMenuOpen(false)}
                    className="group flex items-center justify-between border-b border-[#ebe8e1] py-4 text-3xl font-semibold tracking-[-0.04em] text-ink transition-colors hover:text-accent sm:text-4xl"
                  >
                    {link.name}
                    <ArrowRightIcon className="h-5 w-5 -translate-x-1 opacity-0 transition-all group-hover:translate-x-0 group-hover:opacity-100" />
                  </Link>
                ))}
              </nav>

              <div className="mt-10 flex flex-wrap gap-3">
                <Link
                  href="/plan"
                  onClick={() => setMenuOpen(false)}
                  className="btn-dark"
                >
                  Plan a trip
                  <ArrowRightIcon className="h-4 w-4" />
                </Link>
                {isAuthenticated ? (
                  <>
                    <Link
                      href="/profile"
                      onClick={() => setMenuOpen(false)}
                      className="btn-outline"
                    >
                      My profile
                    </Link>
                    <Link
                      href="/account/bookings"
                      onClick={() => setMenuOpen(false)}
                      className="btn-outline"
                    >
                      My bookings
                    </Link>
                    <button
                      type="button"
                      onClick={handleSignOut}
                      className="btn-outline"
                      disabled={signingOut}
                      aria-busy={signingOut}
                    >
                      {signingOut ? 'Signing out…' : 'Sign out'}
                    </button>
                  </>
                ) : (
                  <Link
                    href="/login"
                    onClick={() => setMenuOpen(false)}
                    className="btn-outline"
                  >
                    Sign in
                  </Link>
                )}
              </div>
            </div>

            <div className="grid gap-10 sm:grid-cols-3 lg:grid-cols-1">
              {menuColumns.map((column) => (
                <div key={column.title}>
                  <p className="text-xs font-semibold uppercase tracking-[0.14em] text-ink-muted">
                    {column.title}
                  </p>
                  <ul className="mt-4 space-y-2.5">
                    {column.links.map((link) => (
                      <li key={link.href}>
                        <Link
                          href={link.href}
                          onClick={() => setMenuOpen(false)}
                          className="text-sm text-ink-soft transition-colors hover:text-ink"
                        >
                          {link.name}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {searchOpen && <SearchDialog open={searchOpen} onClose={() => setSearchOpen(false)} />}
    </>
  );
}

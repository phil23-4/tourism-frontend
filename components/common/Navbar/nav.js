/* eslint-disable react/jsx-key */
'use-client';
import { Bars3Icon, XMarkIcon, ArrowRightIcon } from '@heroicons/react/24/outline';
import Image from 'next/image';
import Link from 'next/link';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/router';
import { useAuth } from '../../../hooks/useAuth';

import logo from './../../../public/visit_zim_logo_white.png';

const navigation = {
  categories: [
    {
      id: 'explore',
      name: 'Explore',
      href: '/attractions',
      featured: [
        {
          name: 'Victoria Falls',
          href: '/attractions/victoria-falls',
          imageSrc:
            'https://res.cloudinary.com/deqtri7ja/image/upload/v1745323974/Website-Banner-1600-x-700-px-25_apv7ia_shfsgw.jpg',
          imageAlt: 'Victoria Falls',
          summary: 'One of the seven natural wonders of the world.',
          more: 'Explore attractions',
          icon: '',
        },
      ],
      sections_0: [
        {
          id: 'discover',
          name: 'Discover',
          href: '/attractions',
          more: 'View all attractions',
          items: [
            { id: 'attractions', name: 'Attractions', href: '/attractions', icon: '' },
            { id: 'tours', name: 'Tours & experiences', href: '/tours', icon: '' },
            { id: 'meet', name: 'Meet in Zimbabwe', href: '/meet-in-zim', icon: '' },
          ],
        },
      ],
      sections_1: [
        {
          id: 'plan',
          name: 'Plan your trip',
          href: '/getting-here',
          items: [
            { id: 'getting-here', name: 'Getting here', href: '/getting-here' },
            { id: 'visa', name: 'Visa information', href: '/visa-information' },
            { id: 'practical', name: 'Practical information', href: '/practical-information' },
            { id: 'weather', name: 'Weather guide', href: '/weather' },
          ],
        },
      ],
      sections_2: [],
    },
    {
      id: 'investment',
      name: 'Investment',
      href: '/why-invest',
      featured: [
        {
          name: 'Invest in Zimbabwe',
          href: '/why-invest',
          imageSrc:
            'https://res.cloudinary.com/deqtri7ja/image/upload/v1745322515/Meet-Zim-1-300x212_lxg7xx.png',
          imageAlt: 'Investment opportunities in Zimbabwe',
          summary: 'Reasons to invest, incentives and special economic zones.',
          more: 'Why invest',
          icon: '',
        },
      ],
      sections_0: [
        {
          id: 'why',
          name: 'Why Zimbabwe',
          href: '/why-invest',
          more: 'Why invest',
          items: [
            { id: 'why-invest', name: 'Why invest in Zimbabwe', href: '/why-invest' },
            { id: 'sez', name: 'Special economic zones', href: '/special-economic-zones' },
          ],
        },
      ],
      sections_1: [
        {
          id: 'events',
          name: 'Business events',
          href: '/meet-in-zim',
          items: [
            { id: 'meet-in-zim', name: 'Meet in Zimbabwe', href: '/meet-in-zim' },
          ],
        },
      ],
      sections_2: [],
    },
    {
      id: 'about',
      name: 'About',
      href: '/about',
      featured: [
        {
          name: 'About Visit Zimbabwe',
          href: '/about',
          imageSrc:
            'https://res.cloudinary.com/deqtri7ja/image/upload/v1745324494/zitf-2025-logo-and-theme_juphyx.png',
          imageAlt: 'Visit Zimbabwe',
          summary: 'Who we are, how to reach us and the terms of this site.',
          more: 'About us',
          icon: '',
        },
      ],
      sections_0: [
        {
          id: 'about',
          name: 'About',
          href: '/about',
          more: 'Learn more',
          items: [
            { id: 'about', name: 'About Zimbabwe', href: '/about' },
            { id: 'contact', name: 'Contact us', href: '/contact' },
            { id: 'terms', name: 'Terms & conditions', href: '/terms' },
            { id: 'privacy', name: 'Privacy policy', href: '/privacy' },
          ],
        },
      ],
      sections_1: [],
      sections_2: [],
    },
  ],
  nav: [
    { id: 1, name: 'Attractions', href: '/attractions' },
    { id: 2, name: 'Tours', href: '/tours' },
    { id: 3, name: 'Contact', href: '/contact' },
  ],
};

export default function Navbar({ isTransparent = false }) {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const router = useRouter();
  const { user, isAuthenticated, signOut } = useAuth();

  const handleSignOut = async () => {
    await signOut();
    setIsMobileMenuOpen(false);
    router.push('/');
  };

  // Handle scroll effect
  useEffect(() => {
    const handleScroll = () => {
      const isScrolled = window.scrollY > 0;
      setScrolled(isScrolled);
    };

    // Add scroll event listener
    window.addEventListener('scroll', handleScroll);

    // Initialize scroll state
    handleScroll();

    // Clean up
    return () => {
      window.removeEventListener('scroll', handleScroll);
    };
  }, []);

  // Add function to close menu when clicking a link
  const handleMobileMenuClose = () => {
    setIsMobileMenuOpen(false);
  };

  // Add this useEffect to handle body scroll lock
  useEffect(() => {
    if (isMobileMenuOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'unset';
    }

    return () => {
      document.body.style.overflow = 'unset';
    };
  }, [isMobileMenuOpen]);

  function classNames(...classes) {
    return classes.filter(Boolean).join(' ');
  }

  // Modify the nav className to conditionally apply background styles
  const navClassNames = classNames(
    'transition-all duration-300 fixed w-full z-[100]',
    scrolled
      ? 'bg-dark/95 backdrop-blur-lg shadow-lg'
      : isTransparent
      ? 'bg-transparent'
      : 'bg-dark'
  );

  return (
    <header className="fixed w-full z-[100]">
      <nav className={navClassNames} aria-label="Main navigation">
        <div className="max-w-[85rem] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            {/* Logo */}
            <Link key={'logo'} href="/">
              <a className="flex-shrink-0" aria-label="Discover Zimbabwe Home">
                <Image
                  src={logo}
                  alt="Discover Zimbabwe"
                  width={90}
                  height={40}
                  priority
                  quality={95}
                />
              </a>
            </Link>
            <div className="hidden lg:flex lg:mx-auto lg:items-center  lg:w-auto lg:space-x-10">
              {navigation.categories.map((category) => (
                <div className="hs-dropdown group [--strategy:static] md:[--strategy:absolute] [--adaptive:none] md:[--trigger:hover] md:py-4">
                  <>
                    <Link key={category.id} href={category.href}>
                      <a className="flex items-center group w-full text-sm font-semibold text-gray-100 hover:text-yellow-200 transition ease-in-out  duration-300  hover:underline hover:underline-offset-[24px] hover:decoration-4">
                        {category.name}
                        <svg
                          className="ml-2 w-2.5 h-2.5 text-gray-100 group-hover:rotate-180"
                          width="16"
                          height="16"
                          viewBox="0 0 16 16"
                          fill="none"
                          xmlns="http://www.w3.org/2000/svg"
                        >
                          <path
                            d="M2 5L8.16086 10.6869C8.35239 10.8637 8.64761 10.8637 8.83914 10.6869L15 5"
                            stroke="currentColor"
                            strokeWidth={2}
                            strokeLinecap="round"
                          ></path>
                        </svg>
                      </a>
                    </Link>
                    <div className="hs-dropdown-menu transition-[opacity,margin] duration-[0.1ms]  md:duration-[150ms] hs-dropdown-open:opacity-100  opacity-0 md:w-[705px] lg:w-[905px] hidden z-10 top-full left-10 overflow-hidden bg-dark  shadow-lg rounded-lg divide-white before:absolute before:-top-5 before:left-0 before:w-full before:h-5">
                      {category.sections_0.map((section) => (
                        <div className="grid grid-cols-2 md:grid-cols-10">
                          <div className="md:col-span-3">
                            <div className="flex flex-col py-6 px-3 md:px-6">
                              <div className="space-y-4">
                                <span className="mb-2 text-sm font-medium text-gray-100">
                                  {section.name}
                                </span>

                                {section.items.map((item) => (
                                  <a
                                    key={item.id}
                                    className="flex gap-x-4 text-gray-400 hover:text-yellow-200"
                                    href={item.href}
                                  >
                                    <svg
                                      className="flex-shrink-0 w-4 h-4 mt-0.5 text-gray-400"
                                      xmlns="http://www.w3.org/2000/svg"
                                      width="16"
                                      height="16"
                                      fill="currentColor"
                                      viewBox="0 0 16 16"
                                    >
                                      <path
                                        fillRule={item.fill_rule}
                                        d={item.icon}
                                      />
                                    </svg>
                                    <div>
                                      <p className="text-xs">{item.name}</p>
                                    </div>
                                  </a>
                                ))}
                              </div>
                              <div className="flex mt-4 group">
                                <Link key={section.id} href={section.href}>
                                  <a
                                    key={22}
                                    className="mt-3 inline-flex items-center gap-x-2 text-xs font-medium text-gray-100 hover:text-yellow-200"
                                  >
                                    {section.more}
                                    <svg
                                      className="w-2.5 h-2.5 transition ease-in-out group-hover:translate-x-1"
                                      width="16"
                                      height="16"
                                      viewBox="0 0 16 16"
                                      fill="none"
                                      xmlns="http://www.w3.org/2000/svg"
                                    >
                                      <path
                                        fillRule="evenodd"
                                        clipRule="evenodd"
                                        d="M0.975821 6.92249C0.43689 6.92249 -3.50468e-07 7.34222 -3.27835e-07 7.85999C-3.05203e-07 8.37775 0.43689 8.79749 0.975821 8.79749L12.7694 8.79748L7.60447 13.7596C7.22339 14.1257 7.22339 14.7193 7.60447 15.0854C7.98555 15.4515 8.60341 15.4515 8.98449 15.0854L15.6427 8.68862C16.1191 8.23098 16.1191 7.48899 15.6427 7.03134L8.98449 0.634573C8.60341 0.268455 7.98555 0.268456 7.60447 0.634573C7.22339 1.00069 7.22339 1.59428 7.60447 1.9604L12.7694 6.92248L0.975821 6.92249Z"
                                        fill="currentColor"
                                      />
                                    </svg>
                                  </a>
                                </Link>
                              </div>
                            </div>
                          </div>
                          {category.sections_1.map((section) => (
                            <div className="md:col-span-3">
                              <div className="flex flex-col py-6 px-3 md:px-6">
                                <div className="space-y-4">
                                  <span className="mb-2 text-sm font-medium text-gray-100">
                                    {section.name}
                                  </span>
                                  {section.items.map((item) => (
                                    <a
                                      key={item.id}
                                      className="flex gap-x-4 text-gray-400 hover:text-yellow-200"
                                      href={item.href}
                                    >
                                      <svg
                                        className="flex-shrink-0 w-4 h-4 mt-0.5 text-gray-400"
                                        xmlns="http://www.w3.org/2000/svg"
                                        width="16"
                                        height="16"
                                        fill="currentColor"
                                        viewBox="0 0 16 16"
                                      >
                                        <path d="M8 15A7 7 0 1 1 8 1a7 7 0 0 1 0 14zm0 1A8 8 0 1 0 8 0a8 8 0 0 0 0 16z" />
                                        <path d="M5.255 5.786a.237.237 0 0 0 .241.247h.825c.138 0 .248-.113.266-.25.09-.656.54-1.134 1.342-1.134.686 0 1.314.343 1.314 1.168 0 .635-.374.927-.965 1.371-.673.489-1.206 1.06-1.168 1.987l.003.217a.25.25 0 0 0 .25.246h.811a.25.25 0 0 0 .25-.25v-.105c0-.718.273-.927 1.01-1.486.609-.463 1.244-.977 1.244-2.056 0-1.511-1.276-2.241-2.673-2.241-1.267 0-2.655.59-2.75 2.286zm1.557 5.763c0 .533.425.927 1.01.927.609 0 1.028-.394 1.028-.927 0-.552-.42-.94-1.029-.94-.584 0-1.009.388-1.009.94z" />
                                      </svg>
                                      <div>
                                        <p className="text-xs">{item.name}</p>
                                      </div>
                                    </a>
                                  ))}
                                </div>
                                {category.sections_2.map((section) => (
                                  <div className="mt-7 space-y-4">
                                    <span className="mb-2 text-sm font-medium text-gray-100">
                                      {section.name}
                                    </span>
                                    {section.items.map((item) => (
                                      <a
                                        key={item.id}
                                        className="flex gap-x-4 text-gray-400 hover:text-yellow-200"
                                        href={item.href}
                                      >
                                        <svg
                                          className="flex-shrink-0 w-4 h-4 mt-0.5 text-gray-400"
                                          xmlns="http://www.w3.org/2000/svg"
                                          width="16"
                                          height="16"
                                          fill="currentColor"
                                          viewBox="0 0 16 16"
                                        >
                                          <path d="M8 15A7 7 0 1 1 8 1a7 7 0 0 1 0 14zm0 1A8 8 0 1 0 8 0a8 8 0 0 0 0 16z" />
                                          <path d="M5.255 5.786a.237.237 0 0 0 .241.247h.825c.138 0 .248-.113.266-.25.09-.656.54-1.134 1.342-1.134.686 0 1.314.343 1.314 1.168 0 .635-.374.927-.965 1.371-.673.489-1.206 1.06-1.168 1.987l.003.217a.25.25 0 0 0 .25.246h.811a.25.25 0 0 0 .25-.25v-.105c0-.718.273-.927 1.01-1.486.609-.463 1.244-.977 1.244-2.056 0-1.511-1.276-2.241-2.673-2.241-1.267 0-2.655.59-2.75 2.286zm1.557 5.763c0 .533.425.927 1.01.927.609 0 1.028-.394 1.028-.927 0-.552-.42-.94-1.029-.94-.584 0-1.009.388-1.009.94z" />
                                        </svg>
                                        <div>
                                          <p className="text-xs">{item.name}</p>
                                        </div>
                                      </a>
                                    ))}
                                  </div>
                                ))}
                              </div>
                            </div>
                          ))}
                          <div className="col-span-full md:col-span-4">
                            {category.featured.map((item) => (
                              <div className="flex flex-col h-full bg-blend-overlay bg-yellow-300 p-6 ">
                                <span className="text-sm font-medium  text-dark/95">
                                  {item.name}
                                </span>

                                <a
                                  className="mt-4 group"
                                  href={item.href}
                                  key={item.name}
                                >
                                  <div className="aspect-w-16 aspect-h-9">
                                    <Image
                                      className="w-full object-cover rounded-lg sepia brightness-75"
                                      src={item.imageSrc}
                                      alt={item.imageAlt}
                                      fill
                                    />
                                  </div>
                                  <div className="mt-2">
                                    <p className="text-dark/90">
                                      {item.summary}
                                    </p>
                                    <p className="mt-3 inline-flex items-center gap-x-2 text-xs font-medium text-dark/80">
                                      {item.more}
                                      <svg
                                        className="w-2.5 h-2.5 transition ease-in-out group-hover:translate-x-1"
                                        width="16"
                                        height="16"
                                        viewBox="0 0 16 16"
                                        fill="none"
                                        xmlns="http://www.w3.org/2000/svg"
                                      >
                                        <path
                                          fillRule="evenodd"
                                          clipRule="evenodd"
                                          d={item.icon}
                                          fill="currentColor"
                                        />
                                      </svg>
                                    </p>
                                  </div>
                                </a>
                              </div>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  </>
                </div>
              ))}

              {navigation.nav.map((page) => (
                <div className="ml-8 text-sm font-semibold text-gray-100 hover:text-yellow-200">
                  <Link
                    key={page.name}
                    href={page.href}
                    aria-current={page.href}
                  >
                    {page.name}
                  </Link>
                </div>
              ))}
            </div>

            <button
              type="button"
              className="lg:hidden -my-1 ml-6 -mr-1 flex items-center justify-center"
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              aria-expanded={isMobileMenuOpen}
              aria-label="Toggle menu"
            >
              {isMobileMenuOpen ? (
                <XMarkIcon className="h-8 w-8 text-gray-100" />
              ) : (
                <Bars3Icon className="h-8 w-8 text-gray-100" />
              )}
            </button>

            <div className="hidden text-sm font-medium lg:ml-8 lg:flex lg:items-center">
              {isAuthenticated ? (
                <div className="flex items-center gap-x-3 sm:border-l sm:border-gray-300 sm:my-6 sm:pl-6">
                  <span className="text-gray-100">
                    {user?.username || 'Account'}
                  </span>
                  <button
                    type="button"
                    onClick={handleSignOut}
                    className="text-gray-100 hover:text-yellow-200"
                  >
                    Sign out
                  </button>
                </div>
              ) : (
                <Link key={'login'} href={`/login`}>
                  <a className="flex items-center gap-x-2  text-gray-100 hover:text-yellow-200 sm:border-l sm:border-gray-300 sm:my-6 sm:pl-6">
                    <svg
                      className="w-4 h-4"
                      xmlns="http://www.w3.org/2000/svg"
                      width="16"
                      height="16"
                      fill="currentColor"
                      viewBox="0 0 16 16"
                    >
                      <path d="M8 8a3 3 0 1 0 0-6 3 3 0 0 0 0 6zm2-3a2 2 0 1 1-4 0 2 2 0 0 1 4 0zm4 8c0 1-1 1-1 1H3s-1 0-1-1 1-4 6-4 6 3 6 4zm-1-.004c-.001-.246-.154-.986-.832-1.664C11.516 10.68 10.289 10 8 10c-2.29 0-3.516.68-4.168 1.332-.678.678-.83 1.418-.832 1.664h10z" />
                    </svg>
                    Sign in
                  </a>
                </Link>
              )}
              <Link key={'contact'} href="/contact">
                <a className="group inline-flex justify-center rounded-lg py-2.5 px-4 bg-yellow-300 text-black hover:bg-yellow-200  gap-2 -my-2.5 ml-8">
                  <span className="transform transition-transform duration-300 group-hover:translate-x-1">
                    Contact us
                  </span>
                  <ArrowRightIcon className="w-5 h-5 transform rotate-[-45deg] transition-transform duration-300 group-hover:rotate-0 group-hover:translate-x-1" />
                </a>
              </Link>
            </div>
          </div>
        </div>
      </nav>
      {/* Mobile menu */}
      <div
        className={`${
          isMobileMenuOpen ? 'block' : 'hidden'
        } lg:hidden fixed inset-0 z-[150] bg-dark/95 backdrop-blur-lg overflow-y-auto`}
      >
        <div className="flex flex-col h-full">
          {/* Fixed header */}
          <div className="sticky top-0 z-[160] flex items-center justify-between px-4 py-4 bg-dark border-b border-gray-800">
            <Link key={'logo'} href="/">
              <a className="flex-none" onClick={handleMobileMenuClose}>
                <span className="sr-only">Discover Zimbabwe</span>
                <Image
                  src={logo}
                  alt="Discover Zimbabwe"
                  width={90}
                  height={40}
                  quality={90}
                />
              </a>
            </Link>
            <button
              type="button"
              className="-mr-2 inline-flex items-center justify-center p-2 rounded-md text-gray-400 hover:text-gray-500"
              onClick={() => setIsMobileMenuOpen(false)}
            >
              <span className="sr-only">Close menu</span>
              <XMarkIcon className="h-8 w-8 text-gray-100" aria-hidden="true" />
            </button>
          </div>

          {/* Scrollable content */}
          <div className="flex-1 overflow-y-auto bg-dark">
            <div className="px-4 py-6 space-y-6">
              {/* Categories */}
              {navigation.categories.map((category) => (
                <div key={category.name} className="space-y-4">
                  <div className="flex items-center justify-between">
                    <Link key={category.name} href={category.href}>
                      <a
                        className="text-lg font-medium text-gray-100"
                        onClick={handleMobileMenuClose}
                      >
                        {category.name}
                      </a>
                    </Link>
                  </div>
                  <div className="grid grid-cols-2 gap-y-4 gap-x-4">
                    {category.sections_0.map((section) => (
                      <div key={section.name} className="space-y-4">
                        <p className="text-sm font-medium text-gray-200">
                          {section.name}
                        </p>
                        <ul className="space-y-4">
                          {section.items.map((item) => (
                            <li key={item.name}>
                              <Link key={item.name} href={item.href}>
                                <a
                                  className="text-sm text-gray-400 hover:text-yellow-500"
                                  onClick={handleMobileMenuClose}
                                >
                                  {item.name}
                                </a>
                              </Link>
                            </li>
                          ))}
                        </ul>
                      </div>
                    ))}
                  </div>
                </div>
              ))}

              {/* Navigation items */}
              <div className="space-y-6">
                {navigation.nav.map((page) => (
                  <div key={page.name}>
                    <Link key={page.name} href={page.href}>
                      <a
                        className="text-lg font-medium text-gray-100 hover:text-yellow-500"
                        onClick={handleMobileMenuClose}
                      >
                        {page.name}
                      </a>
                    </Link>
                  </div>
                ))}
              </div>

              {/* Auth buttons */}
              <div className="space-y-6 border-t border-gray-800 pt-6">
                {isAuthenticated ? (
                  <div className="space-y-4">
                    <p className="text-center text-base font-medium text-gray-100">
                      Signed in as {user?.username || 'your account'}
                    </p>
                    <button
                      type="button"
                      onClick={handleSignOut}
                      className="flex w-full items-center justify-center gap-x-2 text-base font-medium text-gray-100 hover:text-yellow-500"
                    >
                      Sign out
                    </button>
                  </div>
                ) : (
                  <Link key={'login'} href="/login">
                    <a
                      className="flex items-center justify-center gap-x-2 text-base font-medium text-gray-100 hover:text-yellow-500"
                      onClick={handleMobileMenuClose}
                    >
                      <svg
                        className="w-4 h-4"
                        xmlns="http://www.w3.org/2000/svg"
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"
                        />
                      </svg>
                      Sign in
                    </a>
                  </Link>
                )}
                <Link key={'contact'} href="/contact">
                  <a
                    className="group flex items-center gap-2 justify-center rounded-lg border border-transparent bg-yellow-300 px-4 py-2 text-base font-medium text-black hover:bg-yellow-200"
                    onClick={handleMobileMenuClose}
                  >
                    <span className="transform transition-transform duration-300 group-hover:translate-x-1">
                      Contact us
                    </span>
                    <ArrowRightIcon className="w-5 h-5 transform rotate-[-45deg] transition-transform duration-300 group-hover:rotate-0 group-hover:translate-x-1" />
                  </a>
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}

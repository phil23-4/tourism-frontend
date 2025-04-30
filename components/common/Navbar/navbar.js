import { useState, useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter } from 'next/router';

export default function Navbar() {
  const [isOpen, setIsOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const router = useRouter();

  // Handle scroll effect
  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 10);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Add useEffect for body scroll lock
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'unset';
    }

    return () => {
      document.body.style.overflow = 'unset';
    };
  }, [isOpen]);

  const navigation = {
    // explore: [
    //   { name: 'Attractions', href: '/attractions' },
    //   { name: 'Tours', href: '/tours' },
    //   { name: 'Where to Stay', href: '/accommodation' },
    //   { name: 'Events', href: '/events' },
    // ],
    about: [
      { name: 'About ZNCB', href: '/about' },
      { name: 'About Zimbabwe', href: '/about' },
    ],
    venues: [
      { name: 'Conference Centers', href: '#' },
      { name: 'Exhibition Venues', href: '#' },
      { name: 'Hotels and Resorts', href: '#' },
      { name: 'Cultural Centers', href: '#' },
      { name: 'Outdoor Spaces', href: '#' }
    ],
    planner: [
      { name: 'Event Planner', href: '#' },
      { name: 'MICE Calendar', href: '#' },
    ],
  };

  const logo = "https://res.cloudinary.com/deqtri7ja/image/upload/v1745928711/NCB-Logo-white_mwuffm.png"

  return (
    <header className="fixed w-full z-50">
      <nav
        className={`transition-all duration-300 ${scrolled ? 'bg-dark/95 backdrop-blur-lg shadow-lg' : 'bg-transparent'
          }`}
        aria-label="Main navigation"
      >
        <div className="max-w-[85rem] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            {/* Logo */}
            <Link href="#">
              <a className="flex-shrink-0" aria-label="Meet in Zimbabwe Home">
                <Image
                  src={logo}
                  alt="Meet in Zimbabwe"
                  width={90}
                  height={40}
                  priority
                  quality={95}
                />
              </a>
            </Link>

            {/* Desktop Navigation */}
            <div className="hidden lg:flex lg:items-center lg:space-x-8">
              <Link href="/">
                <a className="text-sm font-medium text-gray-200 hover:text-yellow-500 transition-colors duration-300">
                  Tourism
                </a>
              </Link>
              {Object.keys(navigation).map((category) => (
                <div key={category} className="relative group">
                  <button
                    className="flex items-center text-gray-200 hover:text-yellow-500 transition-colors duration-300 py-2"
                    aria-expanded="false"
                  >
                    <span className="text-sm font-medium capitalize">
                      {category}
                    </span>
                    <svg
                      className="ml-2 w-4 h-4 transition-transform duration-200 group-hover:rotate-180"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M19 9l-7 7-7-7"
                      />
                    </svg>
                  </button>
                  {/* Dropdown */}
                  <div className="absolute left-0 w-48 mt-2 bg-dark/95 backdrop-blur-lg rounded-md shadow-lg opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-200">
                    <div className="py-2">
                      {navigation[category].map((item) => (
                        <Link key={item.name} href={item.href}>
                          <a className="block px-4 py-2 text-sm text-gray-400 hover:text-yellow-500 hover:bg-gray-800/50">
                            {item.name}
                          </a>
                        </Link>
                      ))}
                    </div>
                  </div>
                </div>
              ))}
              <Link href="#">
                <a className="text-sm font-medium text-gray-200 hover:text-yellow-500 transition-colors duration-300">
                  Incentive Travel
                </a>
              </Link>
              <Link href="#">
                <a className="text-sm font-medium text-gray-200 hover:text-yellow-500 transition-colors duration-300">
                  Events
                </a>
              </Link>
              <Link href="#">
                <a className="text-sm font-medium text-gray-200 hover:text-yellow-500 transition-colors duration-300">
                  Blog
                </a>
              </Link>
            </div>

            {/* CTA Buttons */}
            <div className="hidden lg:flex lg:items-center lg:space-x-4">
              <Link href="/contact">
                <a className="text-sm font-medium text-gray-200 hover:text-yellow-500 transition-colors duration-300">
                  Contact Us
                </a>
              </Link>

            </div>

            {/* Mobile menu button */}
            <button
              className="lg:hidden inline-flex items-center justify-center p-2 rounded-md text-gray-200 hover:text-yellow-500 focus:outline-none"
              onClick={() => setIsOpen(!isOpen)}
              aria-expanded={isOpen}
              aria-label="Toggle navigation menu"
            >
              <svg
                className="h-6 w-6"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                {isOpen ? (
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M6 18L18 6M6 6l12 12"
                  />
                ) : (
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M4 6h16M4 12h16M4 18h16"
                  />
                )}
              </svg>
            </button>
          </div>
        </div>

        {/* Mobile menu */}
        <div
          className={`${isOpen ? 'block' : 'hidden'
            } lg:hidden fixed inset-0 z-50 bg-dark/95 backdrop-blur-lg overflow-y-auto`}
          id="mobile-menu"
        >
          <div className="min-h-screen flex flex-col">
            {/* Header */}
            <div className="sticky top-0 z-10 flex items-center justify-between px-4 py-4 bg-dark/95 backdrop-blur-lg">
              <Link href="#">
                <a className="flex-none" onClick={() => setIsOpen(false)}>
                  <span className="sr-only">Visit Zimbabwe</span>
                  <Image
                    src={logo}
                    alt="Visit Zimbabwe"
                    width={90}
                    height={40}
                    quality={90}
                  />
                </a>
              </Link>
              <button
                type="button"
                className="-mr-2 inline-flex items-center justify-center p-2 rounded-md text-gray-400 hover:text-gray-500"
                onClick={() => setIsOpen(false)}
              >
                <span className="sr-only">Close menu</span>
                <svg
                  className="h-8 w-8 text-gray-100"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M6 18L18 6M6 6l12 12"
                  />
                </svg>
              </button>
            </div>

            {/* Scrollable content */}
            <div className="flex-1 overflow-y-auto px-4 py-6">
              <div className="space-y-6">
                {Object.keys(navigation).map((category) => (
                  <div key={category} className="py-2">
                    <h3 className="text-xs font-semibold text-gray-100 uppercase tracking-wider px-3 mb-2">
                      {category}
                    </h3>
                    {navigation[category].map((item) => (
                      <Link key={item.name} href={item.href}>
                        <a
                          className={`block px-3 py-2 text-base text-gray-400 hover:text-yellow-500 hover:bg-gray-800/50 ${router.pathname === item.href
                            ? 'text-yellow-500'
                            : ''
                            }`}
                          onClick={() => setIsOpen(false)}
                        >
                          {item.name}
                        </a>
                      </Link>
                    ))}


                  </div>
                ))}
                <div className='flex overflow-y-auto px-4  flex-col space-y-4'>
                  <Link href="#">
                    <a className="text-sm font-medium text-gray-200 hover:text-yellow-500 transition-colors duration-300">
                      Incentive Travel
                    </a>
                  </Link>
                  <Link href="#">
                    <a className="text-sm font-medium text-gray-200 hover:text-yellow-500 transition-colors duration-300">
                      Events
                    </a>
                  </Link>
                  <Link href="#">
                    <a className="text-sm font-medium text-gray-200 hover:text-yellow-500 transition-colors duration-300">
                      Blog
                    </a>
                  </Link>

                </div>
                <div className="pt-4 pb-3 border-t border-gray-800">
                  <div className="flex items-center justify-center space-x-4">
                    <Link href="/contact">
                      <a className="px-4 py-2 text-sm font-medium text-gray-200 hover:text-yellow-500 transition-colors duration-300">
                        Contact Us
                      </a>
                    </Link>

                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </nav>
    </header>
  );
}

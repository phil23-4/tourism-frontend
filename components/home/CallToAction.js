import Image from 'next/image';
import Link from 'next/link';

export default function CallToAction() {
  return (
    <section className="relative bg-gray-900">
      <div className="absolute inset-0">
        <Image
          src="/images/rock_painting.jpg"
          alt="Safari background"
          fill
          style={{ objectFit: "cover" }}
          className="opacity-30"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-gray-900 to-transparent" />
      </div>

      <div className="relative max-w-7xl mx-auto py-24 px-4 sm:py-32 sm:px-6 lg:px-8">
        <div className="md:ml-auto md:w-1/2 md:pl-10">
          <h2 className="text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
            Ready for an unforgettable adventure?
          </h2>
          <p className="mt-6 text-lg text-gray-300">
            Book your Zimbabwe experience today and discover the wonders of
            Africa. Special discounts available for early bookings.
          </p>
          <div className="mt-8 flex space-x-4">
            <Link href="/tours">
              <a className="inline-flex items-center px-6 py-3 border border-transparent text-base font-medium rounded-md shadow-sm text-black bg-yellow-500 hover:bg-yellow-600">
                Browse Tours
              </a>
            </Link>
            <Link href="/contact">
              <a className="inline-flex items-center px-6 py-3 border border-yellow-500 text-base font-medium rounded-md text-yellow-500 hover:bg-yellow-500 hover:text-black">
                Contact Us
              </a>
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}

import Image from 'next/image';

export default function HighlightSpots({ spots = [] }) {
  if (spots.length === 0) {
    return (
      <p className="text-gray-200 text-center">No highlight spots found.</p>
    );
  }

  return (
    <div className="space-y-4">
      {spots.map((highlight, index) => (
        <div className="mt-4" key={index}>
          <div className="grid sm:grid-cols-1 md:grid-cols-2 lg:grid-cols-12">
            <div className="md:col-span-1 lg:col-span-7">
              <div>
                <div className="grid grid-cols-1">
                  <div className="col-span-1">
                    <Image
                      className="w-full h-full object-cover lg:hover:scale-105 transition-transform duration-500 ease-in-out"
                      src="https://res.cloudinary.com/deqtri7ja/image/upload/v1744446796/victoria-falls_kyek31.jpg"
                      height={700}
                      width={1060}
                      priority={true}
                      alt="Image Description"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2">
                  <Image
                    className="lg:hover:scale-105 transition-transform duration-500 ease-in-out"
                    src="https://res.cloudinary.com/deqtri7ja/image/upload/v1744446813/great-zimbabwe_uhtbrd.jpg"
                    height={300}
                    width={400}
                    alt="Image Description"
                  />
                  <Image
                    className="lg:hover:scale-105 transition-transform duration-500 ease-in-out"
                    src="https://res.cloudinary.com/deqtri7ja/image/upload/v1744446813/great-zimbabwe_uhtbrd.jpg"
                    height={300}
                    width={400}
                    alt="Image Description"
                  />
                </div>
              </div>
            </div>
            <div className="md:col-span-1 lg:col-span-5 bg-gray-900/80">
              <div className="pt-6 px-6 lg:px-8">
                <span className="text-gray-100 text-xs font-bold">
                  Highlight
                </span>
                <h3 className="text-gray-200 text-xs py-2">{highlight.name}</h3>
              </div>
              <div className="pt-6 px-6 lg:px-8">
                <p className="text-gray-200 text-xs line-clamp-5">
                  {highlight.description}
                </p>
                <button className="text-yellow-600 text-xs font-bold hover:text-yellow-700">
                  Read More
                </button>
              </div>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

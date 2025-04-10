import { AttractionMap } from '../../common/Map';

export default function AttractionDetails({
  attraction,
  description,
  location,
  selectedSpot,
  onSpotSelect,
}) {
  const descriptionParts = description.split('\n').filter(Boolean);

  return (
    <div className="py-10 lg:pt-6 lg:pb-16 lg:col-start-1 lg:col-span-2 lg:border-r lg:border-gray-200 lg:pr-8">
      <div className="mt-10">
        <h3 className="sr-only">Description</h3>
        <div className="mt-4 space-y-6">
          {descriptionParts.map((part, index) => (
            <p
              key={index}
              className={`prose lg:prose-sm text-gray-200 whitespace-pre-line ${
                index === 0
                  ? 'first-letter:text-5xl first-letter:font-bold first-letter:mr-2 first-letter:float-left'
                  : 'indent-4'
              }`}
            >
              {part}
            </p>
          ))}
        </div>
      </div>

      <div className="mt-4 lg:mt-10 lg:row-span-3">
        <h2 className="sr-only">Location information</h2>
        <div className="mt-4">
          <AttractionMap
            attraction={attraction}
            // location={location}
            selectedSpot={selectedSpot}
            onSpotSelect={onSpotSelect}
          />
        </div>
      </div>
    </div>
  );
}

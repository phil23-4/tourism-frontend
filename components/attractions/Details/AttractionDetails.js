export default function AttractionDetails({ description }) {
  const descriptionParts = description.split('\n').filter(Boolean);

  return (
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
  );
}

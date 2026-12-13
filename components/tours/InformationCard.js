export default function Information({ item }) {
  return (
    <div className="flex flex-col rounded-xl border border-neutral-800 bg-neutral-900 p-4 transition hover:border-neutral-700 md:p-5">
      <h3 className="font-semibold text-gray-100">{item.name}</h3>
      {item.description ? (
        <p className="mt-1 text-sm text-gray-400">{item.description}</p>
      ) : null}
    </div>
  );
}

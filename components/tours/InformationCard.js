export default function Information({ item }) {
  return (
    <div className="flex flex-col rounded-xl border border-[#ebe8e1] bg-white p-4 transition hover:border-[#dcd8d0] md:p-5">
      <h3 className="font-semibold text-ink">{item.name}</h3>
      {item.description ? (
        <p className="mt-1 text-sm text-ink-muted">{item.description}</p>
      ) : null}
    </div>
  );
}

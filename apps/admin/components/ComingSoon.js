export default function ComingSoon({ title, children }) {
  return (
    <div className="admin-empty">
      <p className="admin-eyebrow">Not wired yet</p>
      <h2 className="text-lg font-semibold">{title}</h2>
      <p className="max-w-2xl text-sm leading-[22px] text-ink-soft">{children}</p>
    </div>
  );
}

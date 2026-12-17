export default function ContentRecordMeta({ id, slug }) {
  return (
    <dl className="space-y-4">
      <div>
        <dt className="text-[11px] font-semibold uppercase leading-none tracking-[0.08em] text-ink-muted">
          Record ID
        </dt>
        <dd className="mt-1.5 break-all text-sm leading-[22px] text-ink">
          {id}
        </dd>
      </div>
      {slug ? (
        <div>
          <dt className="text-[11px] font-semibold uppercase leading-none tracking-[0.08em] text-ink-muted">
            Slug
          </dt>
          <dd className="mt-1.5 break-all text-sm leading-[22px] text-ink">
            {slug}
          </dd>
        </div>
      ) : null}
    </dl>
  );
}

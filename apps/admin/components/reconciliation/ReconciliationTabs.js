const ACTIVE_CLASSES = 'bg-ink text-white shadow-sm';
const INACTIVE_CLASSES =
  'text-ink-soft hover:bg-paper hover:text-ink';

export default function ReconciliationTabs({
  tabs = [],
  activeTab,
  onChange,
}) {
  return (
    <nav
      aria-label="Reconciliation sections"
      className="flex flex-wrap gap-1.5 rounded-2xl border border-line-soft bg-paper-warm p-1.5"
    >
      {tabs.map((tab) => {
        const active = tab.id === activeTab;

        return (
          <button
            key={tab.id}
            type="button"
            aria-current={active ? 'page' : undefined}
            onClick={() => onChange?.(tab.id)}
            className={`inline-flex min-h-10 items-center rounded-xl px-4 text-[13px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink/20 ${
              active ? ACTIVE_CLASSES : INACTIVE_CLASSES
            }`}
          >
            {tab.label}
          </button>
        );
      })}
    </nav>
  );
}

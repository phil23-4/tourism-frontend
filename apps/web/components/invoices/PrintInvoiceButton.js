export default function PrintInvoiceButton({ className = '' }) {
  return (
    <button
      type="button"
      onClick={() => {
        if (typeof window !== 'undefined') window.print();
      }}
      className={`btn-outline btn-sm print:hidden ${className}`}
    >
      Print invoice
    </button>
  );
}

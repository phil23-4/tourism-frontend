// Print-only rules for the invoice document. Tailwind `print:hidden` handles
// our own buttons and panels; this hides the shared site chrome that the
// invoice pages do not own (top navigation, footer, cookie notice, toasts).
export default function InvoicePrintStyles() {
  return (
    <style jsx global>{`
      @media print {
        @page {
          margin: 14mm;
        }

        html,
        body {
          background: #fff !important;
        }

        #__next a[href='#content'],
        #__next header.fixed,
        #__next footer,
        #__next div[aria-label='Cookie notice'],
        #__next div[role='status'][aria-atomic='true'] {
          display: none !important;
        }

        #content {
          padding-top: 0 !important;
        }

        .invoice-document {
          box-shadow: none !important;
        }
      }
    `}</style>
  );
}

import Link from 'next/link';
import Layout from '../../components/common/Layout/layout';
import Seo from '../../components/common/Seo';
import GiftCardBalanceForm from '../../components/gift-cards/GiftCardBalanceForm';

export async function getServerSideProps({ res }) {
  // The lookup form posts a code + email; never let a shared cache keep it.
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('Referrer-Policy', 'no-referrer');

  return { props: {} };
}

export default function GiftCardBalancePage() {
  return (
    <Layout>
      <Seo
        title="Check a gift card balance"
        description="Check the remaining balance, status and expiry date of a Visit Zimbabwe gift card using its code and the purchaser or recipient email address."
        path="/gift-cards/balance"
      />

      <div className="mx-auto max-w-[80rem] px-5 pb-20 pt-[104px] sm:px-8 lg:px-12 lg:pb-24 lg:pt-[124px]">
        <div>
          <p className="eyebrow">Gift cards</p>
          <h1 className="display-sm mt-4 max-w-3xl">Check your balance.</h1>
          <p className="mt-5 max-w-2xl text-base leading-7 text-ink-soft">
            Enter the gift-card code together with the email address used by
            the purchaser or recipient. Both must match the card.
          </p>
        </div>

        <div className="mt-12 grid gap-8 lg:grid-cols-[1.15fr_0.85fr] lg:gap-12">
          <GiftCardBalanceForm />

          <aside className="space-y-6">
            <div className="rounded-3xl bg-[#f7f6f2] p-7 sm:p-8">
              <h2 className="text-xl font-semibold tracking-[-0.02em]">
                Where to find your code
              </h2>
              <p className="mt-2 text-sm leading-6 text-ink-soft">
                The gift-card code appears on the order page as soon as payment
                is confirmed, and is sent to the recipient by email. It looks
                like GIFT-XXXX-XXXX-XXXX.
              </p>
            </div>

            <div className="rounded-3xl bg-[#f7f6f2] p-7 sm:p-8">
              <h2 className="text-xl font-semibold tracking-[-0.02em]">
                A balance of zero
              </h2>
              <p className="mt-2 text-sm leading-6 text-ink-soft">
                Cards that are expired, void or fully spent show a zero
                balance. The status line in the result explains which applies.
              </p>
            </div>

            <div className="flex flex-wrap gap-3">
              <Link href="/gift-cards" className="btn-outline">
                Buy a gift card
              </Link>
              <Link href="/support" className="btn-outline">
                Contact support
              </Link>
            </div>
          </aside>
        </div>
      </div>
    </Layout>
  );
}

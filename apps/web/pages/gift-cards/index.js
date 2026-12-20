import { useEffect, useState } from 'react';
import Link from 'next/link';
import Layout from '../../components/common/Layout/layout';
import Seo from '../../components/common/Seo';
import GiftCardPurchaseForm from '../../components/gift-cards/GiftCardPurchaseForm';
import {
  getGiftCardStorage,
  readGiftCardRecentOrder,
  readGiftCardReceiptToken,
} from '../../lib/gift-cards';
import { loadGiftCardProducts } from '../../lib/gift-cards-server';

export async function getServerSideProps({ res }) {
  // The available amounts and providers reflect current payment configuration.
  res.setHeader('Cache-Control', 'no-store');

  let products = [];
  try {
    products = await loadGiftCardProducts();
  } catch (error) {
    // The form falls back to the same-origin BFF and offers a retry.
    products = [];
  }

  return { props: { products } };
}

export default function GiftCardsPage({ products = [] }) {
  const [recentOrderId, setRecentOrderId] = useState('');

  useEffect(() => {
    // Only an order id is used in the link. The receipt token stays in
    // localStorage and is read by the order page when it mounts.
    const storage = getGiftCardStorage();
    const recent = readGiftCardRecentOrder(storage);
    if (recent && readGiftCardReceiptToken(storage, recent.orderId)) {
      setRecentOrderId(recent.orderId);
    }
  }, []);

  return (
    <Layout>
      <Seo
        title="Gift cards"
        description="Buy a Visit Zimbabwe gift card in a fixed amount and currency, pay with Stripe or Paynow, and check a gift card balance. Give the gift of a Zimbabwe escape."
        path="/gift-cards"
      />

      <div className="mx-auto max-w-[80rem] px-5 pb-20 pt-[104px] sm:px-8 lg:px-12 lg:pb-24 lg:pt-[124px]">
        <div>
          <p className="eyebrow">Gift cards</p>
          <h1 className="display-sm mt-4 max-w-3xl">
            Give a Zimbabwe escape.
          </h1>
          <p className="mt-5 max-w-2xl text-base leading-7 text-ink-soft">
            Choose a fixed gift-card amount, pay in your preferred currency,
            and we will issue a card code as soon as the payment is confirmed.
            Amounts, currencies and available payment providers are confirmed
            by our payment service.
          </p>
        </div>

        <div className="mt-12 grid gap-8 lg:grid-cols-[1.2fr_0.8fr] lg:gap-12">
          <GiftCardPurchaseForm initialProducts={products} />

          <aside className="space-y-6">
            {recentOrderId ? (
              <div className="rounded-3xl border border-[#ebe8e1] bg-white p-7">
                <p className="eyebrow">Recent order</p>
                <h2 className="mt-3 text-xl font-semibold tracking-[-0.02em]">
                  Continue a recent order
                </h2>
                <p className="mt-2 text-sm leading-6 text-ink-soft">
                  You started a gift card order in this browser. Pick up where
                  you left off — its status page uses the secure receipt saved
                  here.
                </p>
                <Link
                  href={`/gift-cards/orders/${recentOrderId}`}
                  className="btn-dark mt-5 w-full justify-center"
                >
                  Continue a recent order
                </Link>
              </div>
            ) : null}

            <div className="rounded-3xl bg-[#f7f6f2] p-7 sm:p-8">
              <h2 className="text-xl font-semibold tracking-[-0.02em]">
                Check a gift card balance
              </h2>
              <p className="mt-2 text-sm leading-6 text-ink-soft">
                Already have a gift card? Enter its code and the email address
                used by the purchaser or recipient to see the remaining balance
                and expiry date.
              </p>
              <Link href="/gift-cards/balance" className="link-arrow mt-4">
                Check a gift card balance
              </Link>
            </div>

            <div className="rounded-3xl bg-[#f7f6f2] p-7 sm:p-8">
              <h2 className="text-xl font-semibold tracking-[-0.02em]">
                How gift cards work
              </h2>
              <ol className="mt-4 space-y-3 text-sm leading-6 text-ink-soft">
                <li>
                  <span className="font-medium text-ink">1.</span> Choose an
                  amount and pay with Stripe or Paynow.
                </li>
                <li>
                  <span className="font-medium text-ink">2.</span> Once the
                  provider confirms payment, the card code and balance appear
                  on your order page.
                </li>
                <li>
                  <span className="font-medium text-ink">3.</span> Keep the
                  code safe — anyone who has it can spend the balance, and it
                  can be used for eligible bookings.
                </li>
              </ol>
            </div>

            <p className="text-xs leading-5 text-ink-muted">
              Gift-card orders and their secure receipts are kept only in this
              browser. The order page cannot be opened from another device.
            </p>
          </aside>
        </div>
      </div>
    </Layout>
  );
}

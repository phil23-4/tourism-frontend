import Head from 'next/head';
import Layout from '../../../components/common/Layout/layout';
import Seo from '../../../components/common/Seo';
import GiftCardOrderStatus from '../../../components/gift-cards/GiftCardOrderStatus';
import { isValidGiftCardOrderId } from '../../../lib/gift-cards';

export async function getServerSideProps({ params, res }) {
  // The page renders private order details held in browser storage. Keep the
  // HTML out of shared caches and never send the order URL as a referrer.
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('Referrer-Policy', 'no-referrer');
  res.setHeader('X-Robots-Tag', 'noindex, nofollow');

  const orderId =
    typeof params?.orderId === 'string' ? params.orderId.trim() : '';
  if (!isValidGiftCardOrderId(orderId)) {
    return { notFound: true };
  }

  return { props: { orderId } };
}

export default function GiftCardOrderPage({ orderId }) {
  return (
    <Layout>
      <Seo
        title="Gift card order"
        description="Follow the status of your Visit Zimbabwe gift card order and find your card code once payment is confirmed."
        noindex
      />
      <Head>
        <meta name="referrer" content="no-referrer" />
      </Head>
      <GiftCardOrderStatus orderId={orderId} />
    </Layout>
  );
}

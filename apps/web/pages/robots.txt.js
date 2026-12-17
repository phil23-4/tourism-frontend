import { buildRobots } from '../lib/seo';

export async function getServerSideProps({ res }) {
  res.setHeader('Content-Type', 'text/plain; charset=utf-8');
  res.setHeader('Cache-Control', 'public, s-maxage=86400, stale-while-revalidate=604800');
  res.end(buildRobots());

  return { props: {} };
}

export default function Robots() {
  return null;
}

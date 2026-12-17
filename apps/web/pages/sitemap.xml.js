import { loadAttraction, loadTours } from '../lib/data';
import { buildSitemap } from '../lib/seo';

export async function getServerSideProps({ res }) {
  let attractions = [];
  let tours = [];

  try {
    const [attractionData, tourData] = await Promise.all([loadAttraction(), loadTours()]);
    attractions = attractionData.attractions;
    tours = tourData.tours;
  } catch (error) {
    // The sitemap should still list the static routes if the API is down and
    // the snapshot is unavailable.
    // eslint-disable-next-line no-console
    console.error('[sitemap] could not load catalogue:', error.message);
  }

  res.setHeader('Content-Type', 'application/xml; charset=utf-8');
  res.setHeader('Cache-Control', 'public, s-maxage=3600, stale-while-revalidate=86400');
  res.end(buildSitemap({ attractions, tours }));

  return { props: {} };
}

export default function Sitemap() {
  return null;
}

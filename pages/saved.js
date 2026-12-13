/* eslint-disable @next/next/no-img-element -- saved thumbnails may come from any API host */
import Link from 'next/link';
import Layout from '../components/common/Layout/layout';
import Seo from '../components/common/Seo';
import { useSaved } from '../hooks/useSaved';

export default function Saved() {
  const { saved, toggle } = useSaved();

  return (
    <Layout>
      <Seo
        title="Saved trips"
        description="Attractions and tours you have saved in this browser."
        noindex
      />

      <section className="mx-auto max-w-5xl px-4 pb-24 pt-28 sm:px-6 lg:px-8">
        <p className="text-sm font-semibold uppercase tracking-wider text-yellow-500">
          Your shortlist
        </p>
        <h1 className="mt-3 text-4xl font-bold text-white">Saved trips</h1>
        <p className="mt-3 max-w-2xl text-gray-400">
          Saved items live in this browser. They stay here when you close the tab,
          but they are not shared across devices.
        </p>

        {saved.length === 0 ? (
          <div className="mt-12 rounded-2xl border border-neutral-800 bg-neutral-900 p-10 text-center">
            <h2 className="text-xl font-semibold text-gray-100">
              Nothing saved yet
            </h2>
            <p className="mx-auto mt-2 max-w-md text-sm text-gray-400">
              Use the “Save” button on an attraction or tour to build a shortlist,
              then come back here to compare your ideas.
            </p>
            <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
              <Link
                href="/attractions"
                className="rounded-lg bg-yellow-400 px-5 py-3 font-medium text-black hover:bg-yellow-300"
              >
                Browse attractions
              </Link>
              <Link
                href="/tours"
                className="rounded-lg border border-neutral-700 px-5 py-3 font-medium text-gray-100 hover:border-neutral-500"
              >
                Browse tours
              </Link>
            </div>
          </div>
        ) : (
          <ul className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2">
            {saved.map((item) => (
              <li
                key={`${item.type}-${item.url}`}
                className="overflow-hidden rounded-2xl border border-neutral-800 bg-neutral-900"
              >
                {item.image ? (
                  <img
                    src={item.image}
                    alt=""
                    className="h-40 w-full object-cover"
                    loading="lazy"
                  />
                ) : (
                  <div className="h-40 w-full bg-neutral-800" />
                )}
                <div className="p-5">
                  <p className="text-xs font-semibold uppercase tracking-wide text-yellow-500">
                    {item.type === 'tour' ? 'Tour' : 'Attraction'}
                  </p>
                  <h2 className="mt-1 text-xl font-semibold text-white">
                    <Link href={item.url} className="hover:text-yellow-400">
                      {item.title}
                    </Link>
                  </h2>
                  {item.subtitle && (
                    <p className="mt-1 text-sm text-gray-400">{item.subtitle}</p>
                  )}
                  <div className="mt-5 flex items-center justify-between">
                    <Link
                      href={item.url}
                      className="text-sm font-medium text-yellow-500 hover:underline"
                    >
                      View details
                    </Link>
                    <button
                      type="button"
                      onClick={() => toggle(item)}
                      className="text-sm font-medium text-gray-400 hover:text-red-400"
                    >
                      Remove
                    </button>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </Layout>
  );
}

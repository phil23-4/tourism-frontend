import PageTemplate from '../components/common/PageTemplate/PageTemplate';

const seasons = [
  {
    name: 'Cool dry season',
    months: 'May – August',
    weather: 'Mild days (20–25°C), cold nights, almost no rain.',
    bestFor: 'Game viewing, Victoria Falls, hiking, city breaks.',
  },
  {
    name: 'Hot dry season',
    months: 'September – October',
    weather: 'Hot and dry (25–35°C), dusty bush, low water levels.',
    bestFor: 'Wildlife at waterholes, birding, budget travel.',
  },
  {
    name: 'Rainy season',
    months: 'November – March',
    weather: 'Warm with afternoon thunderstorms; green landscapes.',
    bestFor: 'Victoria Falls at peak flow (Feb–May), photography, fewer crowds.',
  },
  {
    name: 'Shoulder season',
    months: 'April',
    weather: 'Warm days, cooling nights, rain tapering off.',
    bestFor: 'Waterfalls, walking safaris, comfortable temperatures.',
  },
];

export default function Weather() {
  return (
    <PageTemplate
      title="Weather Guide"
      description="Zimbabwe's seasons, typical temperatures and the best time to visit Victoria Falls, Hwange and the Eastern Highlands."
    >
      <div className="prose prose-lg max-w-none">
        <div className="not-prose rounded-[1.75rem] bg-[#f7f6f2] px-6 py-10 sm:px-10 sm:py-14">
          <p className="eyebrow">Plan your trip</p>
          <h1 className="display-sm mt-4">Weather Guide</h1>
          <p className="mt-5 max-w-2xl text-base leading-7 text-ink-soft sm:text-lg sm:leading-8">
            When to visit Zimbabwe, season by season.
          </p>
        </div>

        <p className="mt-8">
          Zimbabwe sits on a high plateau, so days are usually warm and nights
          can be cold — especially in the dry winter months. Rather than a single
          forecast, plan around the seasons below. Check a current forecast
          before you travel.
        </p>

        <h2>Seasons at a glance</h2>
        <div className="not-prose mt-6 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <caption className="sr-only">
              Zimbabwe seasons, typical weather and what each season is best for
            </caption>
            <thead>
              <tr className="border-b border-[#ebe8e1] dark:border-gray-700">
                <th scope="col" className="py-3 pr-4 font-semibold">
                  Season
                </th>
                <th scope="col" className="py-3 pr-4 font-semibold">
                  Months
                </th>
                <th scope="col" className="py-3 pr-4 font-semibold">
                  Typical weather
                </th>
                <th scope="col" className="py-3 font-semibold">
                  Good for
                </th>
              </tr>
            </thead>
            <tbody>
              {seasons.map((season) => (
                <tr
                  key={season.name}
                  className="border-b border-[#ebe8e1] align-top dark:border-gray-800"
                >
                  <th scope="row" className="py-3 pr-4 font-medium">
                    {season.name}
                  </th>
                  <td className="py-3 pr-4">{season.months}</td>
                  <td className="py-3 pr-4">{season.weather}</td>
                  <td className="py-3">{season.bestFor}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <h2>What to pack</h2>
        <ul>
          <li>
            Layers: warm days and cold nights are common, particularly from May to
            August.
          </li>
          <li>
            Sun protection: a hat, sunscreen and sunglasses — the high-altitude sun
            is strong year-round.
          </li>
          <li>
            A light rain jacket and insect repellent if you travel between November
            and March.
          </li>
          <li>
            Neutral-coloured clothing for walking safaris, plus binoculars for
            wildlife.
          </li>
        </ul>

        <h2>Victoria Falls water levels</h2>
        <p>
          The falls are at their most dramatic from about February to May, after
          the summer rains. From September to December the flow drops, exposing
          the rock face and creating different viewpoints — both seasons are worth
          visiting.
        </p>

        <p className="text-sm text-ink-muted">
          This guide is general information, not a forecast. Seasonal patterns vary
          from year to year.
        </p>
      </div>
    </PageTemplate>
  );
}

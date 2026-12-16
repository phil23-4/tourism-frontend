// Image lists arrive from the API in a few shapes (objects with a `url`, and
// occasionally bare URL strings). Normalise them in one place so a single
// malformed entry can never crash a gallery.

function asImageUrl(entry) {
  if (typeof entry === 'string') return entry.trim() || null;
  if (!entry || typeof entry !== 'object') return null;
  if (typeof entry.url !== 'string') return null;
  return entry.url.trim() || null;
}

export function collectImageUrls(...sources) {
  const urls = [];

  sources.forEach((source) => {
    const entries = Array.isArray(source) ? source : source ? [source] : [];

    entries.forEach((entry) => {
      const url = asImageUrl(entry);
      if (url && !urls.includes(url)) urls.push(url);
    });
  });

  return urls;
}

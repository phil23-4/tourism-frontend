// Custom next/image loader.
//
// The app serves photography from Cloudinary and Unsplash. Asking those CDNs
// for the exact width the layout needs is substantially cheaper than sending a
// 1600px original to a 320px card, and it avoids a second resize hop through
// the Node image optimiser (which is slow for remote hosts in some networks).
export default function imageLoader({ src, width, quality }) {
  if (!src || src.startsWith('/') || src.startsWith('data:')) return src;

  try {
    const url = new URL(src);

    if (url.hostname === 'images.unsplash.com') {
      url.searchParams.set('auto', 'format');
      url.searchParams.set('fit', 'crop');
      url.searchParams.set('w', String(width));
      url.searchParams.set('q', String(quality || 75));
      return url.toString();
    }

    if (url.hostname === 'res.cloudinary.com') {
      const marker = '/image/upload/';
      if (src.includes(marker) && !src.includes('/image/upload/f_auto')) {
        return src.replace(
          marker,
          `${marker}f_auto,q_auto,w_${width}/`
        );
      }
    }
  } catch (error) {
    // Fall through to the original source for unparseable URLs.
  }

  return src;
}

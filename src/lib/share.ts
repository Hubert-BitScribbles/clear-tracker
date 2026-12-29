// Share Clear Tracker (1.11.0): the app's address and one line about it, and
// never anything from the person's record.

/** The live address, also from a test copy: a shared link must open the real app. */
export const APP_URL = 'https://cleartracker.bitscribbles.com';
export const APP_HOST = 'cleartracker.bitscribbles.com';

/**
 * APP_URL as a QR code (error correction M), drawn once rather than worked out
 * in the app, as the address never changes. Made with the npm package
 * "qrcode"; one unit is one square.
 */
export const QR_SIZE = 29;
export const QR_PATH =
  'M0 0h7v1h-7zM10 0h1v1h-1zM13 0h1v1h-1zM16 0h5v1h-5zM22 0h7v1h-7zM0 1h1v1h-1zM6 1h1v1h-1zM9 1h2v1h-2zM12 1h1v1h-1zM14 1h3v1h-3zM18 1h1v1h-1zM22 1h1v1h-1zM28 1h1v1h-1zM0 2h1v1h-1zM2 2h3v1h-3zM6 2h1v1h-1zM8 2h1v1h-1zM10 2h1v1h-1zM14 2h1v1h-1zM16 2h1v1h-1zM19 2h1v1h-1zM22 2h1v1h-1zM24 2h3v1h-3zM28 2h1v1h-1zM0 3h1v1h-1zM2 3h3v1h-3zM6 3h1v1h-1zM8 3h1v1h-1zM10 3h3v1h-3zM17 3h1v1h-1zM22 3h1v1h-1zM24 3h3v1h-3zM28 3h1v1h-1zM0 4h1v1h-1zM2 4h3v1h-3zM6 4h1v1h-1zM8 4h4v1h-4zM13 4h1v1h-1zM16 4h1v1h-1zM19 4h2v1h-2zM22 4h1v1h-1zM24 4h3v1h-3zM28 4h1v1h-1zM0 5h1v1h-1zM6 5h1v1h-1zM8 5h1v1h-1zM13 5h4v1h-4zM22 5h1v1h-1zM28 5h1v1h-1zM0 6h7v1h-7zM8 6h1v1h-1zM10 6h1v1h-1zM12 6h1v1h-1zM14 6h1v1h-1zM16 6h1v1h-1zM18 6h1v1h-1zM20 6h1v1h-1zM22 6h7v1h-7zM8 7h1v1h-1zM11 7h1v1h-1zM13 7h1v1h-1zM18 7h3v1h-3zM0 8h1v1h-1zM2 8h5v1h-5zM14 8h2v1h-2zM17 8h1v1h-1zM19 8h1v1h-1zM22 8h5v1h-5zM1 9h3v1h-3zM5 9h1v1h-1zM8 9h1v1h-1zM10 9h1v1h-1zM12 9h1v1h-1zM16 9h1v1h-1zM19 9h1v1h-1zM22 9h3v1h-3zM28 9h1v1h-1zM1 10h2v1h-2zM6 10h1v1h-1zM9 10h4v1h-4zM15 10h1v1h-1zM17 10h2v1h-2zM21 10h1v1h-1zM23 10h2v1h-2zM0 11h3v1h-3zM4 11h2v1h-2zM9 11h2v1h-2zM12 11h1v1h-1zM14 11h1v1h-1zM16 11h1v1h-1zM19 11h1v1h-1zM21 11h2v1h-2zM24 11h2v1h-2zM27 11h1v1h-1zM1 12h2v1h-2zM5 12h4v1h-4zM10 12h1v1h-1zM12 12h1v1h-1zM17 12h1v1h-1zM20 12h1v1h-1zM25 12h2v1h-2zM0 13h1v1h-1zM3 13h3v1h-3zM7 13h1v1h-1zM10 13h5v1h-5zM18 13h3v1h-3zM22 13h3v1h-3zM28 13h1v1h-1zM0 14h1v1h-1zM2 14h1v1h-1zM5 14h2v1h-2zM8 14h11v1h-11zM20 14h1v1h-1zM23 14h4v1h-4zM3 15h1v1h-1zM10 15h1v1h-1zM12 15h2v1h-2zM20 15h2v1h-2zM23 15h2v1h-2zM27 15h1v1h-1zM2 16h2v1h-2zM6 16h1v1h-1zM8 16h2v1h-2zM14 16h4v1h-4zM25 16h2v1h-2zM0 17h3v1h-3zM4 17h2v1h-2zM7 17h1v1h-1zM10 17h3v1h-3zM16 17h1v1h-1zM19 17h2v1h-2zM22 17h3v1h-3zM26 17h1v1h-1zM28 17h1v1h-1zM0 18h1v1h-1zM5 18h2v1h-2zM9 18h1v1h-1zM11 18h2v1h-2zM15 18h4v1h-4zM20 18h2v1h-2zM24 18h1v1h-1zM26 18h1v1h-1zM0 19h1v1h-1zM5 19h1v1h-1zM7 19h1v1h-1zM14 19h3v1h-3zM18 19h2v1h-2zM21 19h3v1h-3zM27 19h1v1h-1zM0 20h1v1h-1zM2 20h1v1h-1zM6 20h2v1h-2zM10 20h1v1h-1zM12 20h1v1h-1zM15 20h1v1h-1zM17 20h1v1h-1zM19 20h6v1h-6zM26 20h3v1h-3zM8 21h1v1h-1zM10 21h1v1h-1zM13 21h2v1h-2zM16 21h3v1h-3zM20 21h1v1h-1zM24 21h5v1h-5zM0 22h7v1h-7zM10 22h1v1h-1zM12 22h4v1h-4zM18 22h3v1h-3zM22 22h1v1h-1zM24 22h3v1h-3zM0 23h1v1h-1zM6 23h1v1h-1zM8 23h1v1h-1zM10 23h1v1h-1zM12 23h2v1h-2zM15 23h2v1h-2zM19 23h2v1h-2zM24 23h1v1h-1zM0 24h1v1h-1zM2 24h3v1h-3zM6 24h1v1h-1zM8 24h3v1h-3zM12 24h1v1h-1zM14 24h1v1h-1zM17 24h1v1h-1zM20 24h5v1h-5zM26 24h1v1h-1zM0 25h1v1h-1zM2 25h3v1h-3zM6 25h1v1h-1zM8 25h1v1h-1zM13 25h1v1h-1zM16 25h1v1h-1zM18 25h3v1h-3zM25 25h4v1h-4zM0 26h1v1h-1zM2 26h3v1h-3zM6 26h1v1h-1zM8 26h1v1h-1zM10 26h2v1h-2zM15 26h1v1h-1zM17 26h2v1h-2zM21 26h7v1h-7zM0 27h1v1h-1zM6 27h1v1h-1zM11 27h1v1h-1zM13 27h2v1h-2zM18 27h1v1h-1zM20 27h2v1h-2zM23 27h1v1h-1zM25 27h1v1h-1zM27 27h1v1h-1zM0 28h7v1h-7zM8 28h2v1h-2zM12 28h4v1h-4zM17 28h1v1h-1zM19 28h1v1h-1zM24 28h1v1h-1zM26 28h1v1h-1z';

export type ShareResult = 'shared' | 'cancelled' | 'copied' | 'failed';

export async function copyLink(): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(APP_URL);
    return true;
  } catch {
    return false;
  }
}

/** The device's share sheet; where there's none (or it fails), the link is copied instead. */
export async function shareApp(title: string, text: string): Promise<ShareResult> {
  if (typeof navigator.share === 'function') {
    try {
      await navigator.share({ title, text, url: APP_URL });
      return 'shared';
    } catch (e) {
      if ((e as DOMException)?.name === 'AbortError') return 'cancelled'; // closed without sending
    }
  }
  return (await copyLink()) ? 'copied' : 'failed';
}

import { afterEach, describe, expect, it, vi } from 'vitest';
import { APP_HOST, APP_URL, QR_PATH, QR_SIZE, shareApp } from '../src/lib/share';

const nav = (share: unknown, writeText: unknown) => vi.stubGlobal('navigator', { share, clipboard: { writeText } });

describe('Share Clear Tracker', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('hands the share sheet the live address and the line, and nothing else', async () => {
    const share = vi.fn().mockResolvedValue(undefined);
    nav(share, vi.fn());
    expect(await shareApp('Clear Tracker', 'A line')).toBe('shared');
    expect(share).toHaveBeenCalledWith({ title: 'Clear Tracker', text: 'A line', url: APP_URL });
  });
  it('closing the share sheet copies nothing', async () => {
    const write = vi.fn();
    nav(vi.fn().mockRejectedValue(new DOMException('', 'AbortError')), write);
    expect(await shareApp('a', 'b')).toBe('cancelled');
    expect(write).not.toHaveBeenCalled();
  });
  it('copies the link where there is no share sheet, or it fails', async () => {
    const write = vi.fn().mockResolvedValue(undefined);
    nav(undefined, write);
    expect(await shareApp('a', 'b')).toBe('copied');
    nav(vi.fn().mockRejectedValue(new DOMException('', 'NotAllowedError')), write);
    expect(await shareApp('a', 'b')).toBe('copied');
    expect(write).toHaveBeenCalledWith(APP_URL);
  });
  it('says so when it can do neither', async () => {
    nav(undefined, vi.fn().mockRejectedValue(new Error()));
    expect(await shareApp('a', 'b')).toBe('failed');
  });
  it('the code is a whole square and the address matches the link', () => {
    expect(APP_URL).toBe(`https://${APP_HOST}`);
    expect(QR_PATH.startsWith('M0 0h7')).toBe(true);
    expect((QR_SIZE - 17) % 4).toBe(0);
  });
});

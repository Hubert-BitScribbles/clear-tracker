import { useEffect, useState } from 'react';
import { t, type Key } from '../i18n';
import { device, onDeviceChange } from '../lib/install';

/**
 * A thin line above the tabs saying where the record is kept: "Saved on this
 * iPhone" (1.7.0, the studio's status line, as in Fudge Drops). It follows
 * the device chosen in Settings. When Float sync arrives, this is where its
 * status goes ("Up to date", "Waiting to send").
 */
export function StatusLine() {
  const [d, setD] = useState(device);
  useEffect(() => onDeviceChange(() => setD(device())), []);
  return <p className="status-line">{t(`status.saved.${d.os}` as Key)}</p>;
}

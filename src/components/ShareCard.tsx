import { useEffect, useRef, useState } from 'react';
import { APP_HOST, copyLink, QR_PATH, QR_SIZE, shareApp } from '../lib/share';
import { t } from '../i18n';
import './ShareCard.css';

/**
 * Share Clear Tracker, first in Settings (1.11.0). Only here: never on
 * Check-in or another everyday screen, and it never asks by itself.
 */
export function ShareCard() {
  const [codeOpen, setCodeOpen] = useState(false);
  const [status, setStatus] = useState('');

  async function share() {
    setStatus('');
    const result = await shareApp('Clear Tracker', t('share.message'));
    if (result === 'copied') setStatus(t('share.copied'));
    if (result === 'failed') setCodeOpen(true); // the address is there to copy by hand
  }

  return (
    <section className="card st-card sh-card">
      <button type="button" className="sh-row" onClick={share}>
        <svg className="sh-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M12 15V3.5M7.8 7.4 12 3.2l4.2 4.2M8 10.5H6.5A1.5 1.5 0 0 0 5 12v7a1.5 1.5 0 0 0 1.5 1.5h11A1.5 1.5 0 0 0 19 19v-7a1.5 1.5 0 0 0-1.5-1.5H16" />
        </svg>
        <span className="st-row-text">
          <span className="st-label">{t('share.title')}</span>
          <span className="st-sub sh-sub">{t('share.sub')}</span>
        </span>
      </button>
      <p className="sh-status" role="status">{status}</p>
      <div className="st-divider" />
      <button type="button" className="sh-row" aria-haspopup="dialog" onClick={() => setCodeOpen(true)}>
        <svg className="sh-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
          <path d="M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h2v2h-2zM18 18h2v2h-2zM18 14h2M14 18v2" />
        </svg>
        <span className="st-row-text">
          <span className="st-label">{t('share.code')}</span>
          <span className="st-sub sh-sub">{t('share.codeSub')}</span>
        </span>
        <span className="st-chevron" aria-hidden="true">›</span>
      </button>
      <CodeDialog open={codeOpen} onClose={() => setCodeOpen(false)} />
    </section>
  );
}

/** The app's address as a code for someone beside you to scan. Escape, the backdrop or Done closes it. */
function CodeDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const address = useRef<HTMLParagraphElement>(null);
  const [status, setStatus] = useState('');

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) {
      setStatus('');
      d.showModal();
    }
    if (!open && d.open) d.close();
  }, [open]);

  async function copy() {
    if (await copyLink()) {
      setStatus(t('share.copied'));
    } else {
      if (address.current) window.getSelection()?.selectAllChildren(address.current);
      setStatus(t('share.selected'));
    }
  }

  return (
    <dialog
      ref={ref}
      className="sh-dialog"
      aria-labelledby="share-code-title"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => e.target === ref.current && onClose()}
    >
      <div className="sh-panel">
        <h2 id="share-code-title" className="sh-title">Clear Tracker</h2>
        <p className="sh-hint">{t('share.codeHint')}</p>
        {/* Always dark on white, in every theme, so any camera can read it. */}
        <div className="sh-code">
          <svg viewBox={`0 0 ${QR_SIZE} ${QR_SIZE}`} role="img" aria-label={t('share.codeAlt', { address: APP_HOST })} shapeRendering="crispEdges">
            <path d={QR_PATH} fill="currentColor" />
          </svg>
        </div>
        <p ref={address} className="sh-address">{APP_HOST}</p>
        <p className="sh-status sh-status-center" role="status">{status}</p>
        <div className="sh-actions">
          <button type="button" className="sh-btn" onClick={copy}>{t('share.copy')}</button>
          <button type="button" className="sh-btn sh-btn-primary" onClick={onClose} autoFocus>{t('share.done')}</button>
        </div>
      </div>
    </dialog>
  );
}

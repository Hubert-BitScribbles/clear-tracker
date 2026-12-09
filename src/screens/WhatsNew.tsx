import { useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { setSetting } from '../data/database';
import { RELEASES, SEEN_KEY } from '../data/whatsNew';
import { t } from '../i18n';
import { dayMonthYearLong } from '../i18n/format';
import './Flow.css';
import './WhatsNew.css';

// What's new (1.9.0): every release with something to say, newest first.
// Opening it counts as having seen the latest.

export function WhatsNew() {
  const navigate = useNavigate();
  const location = useLocation();
  const close = () => (location.key === 'default' ? navigate('/') : navigate(-1));
  useEffect(() => {
    setSetting(SEEN_KEY, __APP_VERSION__);
  }, []);
  return (
    <main className="flow wn">
      <div className="fl-close-row"><button type="button" className="fl-close" onClick={close} aria-label={t('common.close')}>✕</button></div>
      <h1 className="fl-title">{t('whatsNew.title')}</h1>
      <p className="fl-body">{t('whatsNew.intro')}</p>
      {RELEASES.map((r) => (
        <section key={r.version} className="card wn-card" aria-labelledby={`wn-${r.version}`}>
          <h2 id={`wn-${r.version}`} className="wn-head">
            {t('whatsNew.version', { version: r.version })} <span className="wn-date">· {dayMonthYearLong(r.date)}</span>
          </h2>
          <ul className="wn-list">
            {r.items.map((k) => <li key={k}>{t(k)}</li>)}
          </ul>
        </section>
      ))}
    </main>
  );
}

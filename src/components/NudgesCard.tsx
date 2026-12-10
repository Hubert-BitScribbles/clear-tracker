import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useDevice } from './DeviceFields';
import { isAndroid, isIos } from '../lib/install';
import {
  change, MESSAGES, messageText, NudgeError, nudgeSupport, onNudgeChange, permission, readNudge, stop, turnOn,
  type MessageId, type NudgeState,
} from '../lib/nudges';
import { isDayLogged } from '../data/database';
import { todayIso } from '../data/dates';
import { locale, rich, t, type Key } from '../i18n';

const todayLogged = () => isDayLogged(todayIso());

/** "18:00" in the reader's way of writing times (6:00 PM, 18:00, 18 h 00). */
function timeText(hhmm: string): string {
  const [h, m] = hhmm.split(':').map(Number);
  return new Date(2026, 0, 1, h, m).toLocaleTimeString(locale(), { hour: 'numeric', minute: '2-digit' });
}

const ERRORS: Record<NudgeError['code'], Key> = {
  offline: 'nudges.errOffline',
  denied: 'nudges.errDenied',
  server: 'nudges.errServer',
  busy: 'nudges.errServer',
};

/**
 * Settings → Reminder: nudges (1.10.0), a daily notification sent by
 * bitScribbles' server. Off until the person turns them on; on iPhone and
 * iPad only in the Home Screen app.
 */
export function NudgesCard() {
  const dev = useDevice();
  const device = isIos(dev) || isAndroid(dev) ? t('reminder.phone') : t('reminder.computer');
  const support = nudgeSupport(dev);
  const [state, setState] = useState<NudgeState | null | undefined>(undefined);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [draftTime, setDraftTime] = useState<string | null>(null);

  function commitTime() {
    const time = draftTime;
    setDraftTime(null);
    if (!state || !time || !/^\d{2}:\d{2}$/.test(time) || time === state.time) return;
    // Shown at once; the card follows the saved state when the server answers.
    setState({ ...state, time });
    void act(() => change({ time }, todayLogged)).then(() => readNudge().then(setState));
  }

  useEffect(() => {
    const load = () => readNudge().then(setState);
    load();
    return onNudgeChange(load);
  }, []);

  async function act(fn: () => Promise<void>, done = '') {
    setBusy(true);
    setMessage('');
    try {
      await fn();
      setMessage(done);
    } catch (e) {
      setMessage(t(e instanceof NudgeError ? ERRORS[e.code] : 'nudges.errServer'));
    } finally {
      setBusy(false);
    }
  }

  if (state === undefined) return null;

  if (support === 'home-screen') {
    return (
      <section className="card st-card st-block" data-nudges="home-screen">
        <span className="st-label">{t('nudges.title')}</span>
        <p className="st-sub st-sub-first">{t('nudges.intro')}</p>
        <p className="st-sub st-sub-first">{t('nudges.homeScreen')}</p>
        <Link className="nd-more" to="/help?topic=install">{t('nudges.howToAdd')} ›</Link>
      </section>
    );
  }
  if (support === 'unsupported') {
    return (
      <section className="card st-card st-block" data-nudges="unsupported">
        <span className="st-label">{t('nudges.title')}</span>
        <p className="st-sub st-sub-first">{t('nudges.unsupported', { device })}</p>
      </section>
    );
  }
  if (permission() === 'denied') {
    return (
      <section className="card st-card st-block" data-nudges="denied">
        <span className="st-label">{t('nudges.deniedTitle')}</span>
        <p className="st-sub st-sub-first">{t(isIos(dev) ? 'nudges.deniedIos' : 'nudges.deniedOther', { device })}</p>
        {state && (
          <button type="button" className="st-copy nd-stop-small" disabled={busy} onClick={() => act(stop, t('nudges.stopped'))}>
            {t('nudges.stop')}
          </button>
        )}
        {message && <p className="st-sub" role="status">{message}</p>}
      </section>
    );
  }

  if (!state) {
    return (
      <section className="card st-card st-block" data-nudges="off">
        <span className="st-label">{t('nudges.title')}</span>
        <p className="st-sub st-sub-first">{t('nudges.intro')}</p>
        <button
          type="button"
          className="btn btn-primary"
          disabled={busy}
          onClick={() => act(() => turnOn({ time: '18:00', message: 'today', skipLogged: true }, todayLogged))}
        >
          {busy ? t('nudges.working') : t('nudges.turnOn')}
        </button>
        {message && <p className="st-sub nd-message" role="status">{message}</p>}
        <p className="st-sub">{rich('nudges.privacy', { device, link: (c) => <Link to="/help?topic=nudges">{c}</Link> })}</p>
      </section>
    );
  }

  return (
    <section className="card st-card" data-nudges="on">
      <div className="st-row">
        <div className="st-row-text">
          <span className="st-label">{t('nudges.on')}</span>
          <p className="st-sub">{t(state.skipLogged ? 'nudges.onSkip' : 'nudges.onEvery', { time: timeText(state.time) })}</p>
        </div>
      </div>
      <div className="st-divider" />
      <label className="st-row nd-field">
        <span className="st-label nd-flex">{t('nudges.time')}</span>
        <input
          className="nd-input"
          type="time"
          value={draftTime ?? state.time}
          // Spinning the time wheel changes the value many times: keep it
          // here and save once the picker is closed (on iPhone, saving while
          // it was open closed it after each turn).
          onChange={(e) => setDraftTime(e.target.value)}
          onBlur={commitTime}
          onKeyDown={(e) => {
            if (e.key === 'Enter') commitTime();
          }}
        />
      </label>
      <div className="st-divider" />
      <label className="st-row nd-field">
        <span className="st-label nd-flex">{t('nudges.says')}</span>
        <select
          className="nd-input nd-select"
          value={state.message}
          disabled={busy}
          onChange={(e) => act(() => change({ message: e.target.value as MessageId }, todayLogged))}
        >
          {MESSAGES.map((m) => <option key={m} value={m}>{messageText(m)}</option>)}
        </select>
      </label>
      <div className="st-divider" />
      <div className="st-row">
        <div className="st-row-text">
          <span id="nd-skip" className="st-label">{t('nudges.skip')}</span>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={state.skipLogged}
          aria-labelledby="nd-skip"
          className="switch"
          disabled={busy}
          onClick={() => act(() => change({ skipLogged: !state.skipLogged }, todayLogged))}
        >
          <span className="switch-thumb" />
        </button>
      </div>
      <div className="st-divider" />
      <button type="button" className="st-link" disabled={busy} onClick={() => act(stop, t('nudges.stopped'))}>
        <span className="st-label st-danger">{t('nudges.stop')}</span>
      </button>
      {message && <p className="st-sub nd-message nd-message-on" role="status">{message}</p>}
    </section>
  );
}

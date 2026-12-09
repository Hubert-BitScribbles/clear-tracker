// Nudges (1.10.0): a daily notification at a time the person picks, sent by
// bitScribbles' Float server as a Web Push. The server keeps only this
// device's push address, the time and the time zone; the words stay here and
// the service worker (public/nudge-sw.js) writes the notification from them.
//
// The state lives in Cache Storage, not the database: the service worker
// reads it there, and it belongs to this device only (never in a backup,
// where it would point another device at this one's push address).

import { isIos, isInstalled, type Device } from './install';
import { todayIso } from '../data/dates';
import { t, type Key } from '../i18n';

export const FLOAT_URL = 'https://sync.bitscribbles.com';
const CACHE = 'ct-nudge';
const STATE_URL = '/__nudge-state.json';
export const NUDGE_TAG = 'nudge';

export const MESSAGES = ['today', 'moment', 'checkin'] as const;
export type MessageId = (typeof MESSAGES)[number];
export const messageText = (id: MessageId) => t(`nudges.msg.${id}` as Key);

export interface NudgeState {
  token: string;
  /** "18:00" */
  time: string;
  message: MessageId;
  /** The words, in the app's language when last saved (the service worker can't translate). */
  text: string;
  /** Skip days already checked in. */
  skipLogged: boolean;
  server: string;
}

export type Support = 'ok' | 'home-screen' | 'unsupported';

/** Whether nudges can work here: on iPhone and iPad, only in the Home Screen app. */
export function nudgeSupport(dev: Device): Support {
  if (isIos(dev) && !isInstalled()) return 'home-screen';
  if (!('serviceWorker' in navigator) || !('PushManager' in window) || !('Notification' in window)) return 'unsupported';
  return 'ok';
}

export const permission = (): NotificationPermission => ('Notification' in window ? Notification.permission : 'denied');

// ---- the saved state ----------------------------------------------------------

export async function readNudge(): Promise<NudgeState | null> {
  try {
    const res = await (await caches.open(CACHE)).match(STATE_URL);
    return res ? ((await res.json()) as NudgeState) : null;
  } catch {
    return null;
  }
}

async function writeNudge(state: NudgeState | null): Promise<void> {
  const cache = await caches.open(CACHE);
  if (state) await cache.put(STATE_URL, new Response(JSON.stringify(state), { headers: { 'Content-Type': 'application/json' } }));
  else await cache.delete(STATE_URL);
  window.dispatchEvent(new Event('ct-nudge-changed'));
}

/** Runs cb when nudges change in this window. */
export function onNudgeChange(cb: () => void): () => void {
  window.addEventListener('ct-nudge-changed', cb);
  return () => window.removeEventListener('ct-nudge-changed', cb);
}

// ---- talking to the server ----------------------------------------------------

export class NudgeError extends Error {
  constructor(public code: 'offline' | 'denied' | 'server' | 'busy') {
    super(code);
  }
}

const zone = () => Intl.DateTimeFormat().resolvedOptions().timeZone;

async function call(method: string, path: string, body?: unknown, token?: string): Promise<Response> {
  try {
    return await fetch(`${FLOAT_URL}${path}`, {
      method,
      headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new NudgeError('offline');
  }
}

async function subscription(create: boolean): Promise<PushSubscription | null> {
  const reg = await navigator.serviceWorker.ready;
  const existing = await reg.pushManager.getSubscription();
  if (existing || !create) return existing;
  const res = await call('GET', '/v1/nudges/key');
  if (!res.ok) throw new NudgeError(res.status === 429 ? 'busy' : 'server');
  const { publicKey } = (await res.json()) as { publicKey: string };
  return reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: base64UrlBytes(publicKey) });
}

function base64UrlBytes(s: string): Uint8Array<ArrayBuffer> {
  const b = atob(s.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - (s.length % 4)) % 4));
  const out = new Uint8Array(new ArrayBuffer(b.length));
  for (let i = 0; i < b.length; i++) out[i] = b.charCodeAt(i);
  return out;
}

/** Is today checked in? Given by the caller, so this file stays free of the database. */
export type TodayLogged = () => Promise<boolean>;

async function skipField(state: Pick<NudgeState, 'skipLogged'>, todayLogged: TodayLogged) {
  return state.skipLogged && (await todayLogged()) ? todayIso() : null;
}

/**
 * Turns nudges on. Must run from a tap: the browser asks to allow
 * notifications only then.
 */
export async function turnOn(o: { time: string; message: MessageId; skipLogged: boolean }, todayLogged: TodayLogged): Promise<void> {
  const answer = await Notification.requestPermission();
  if (answer !== 'granted') throw new NudgeError('denied');
  const sub = await subscription(true);
  if (!sub) throw new NudgeError('server');
  const res = await call('POST', '/v1/nudges', {
    subscription: sub.toJSON(), time: o.time, zone: zone(), skip: await skipField(o, todayLogged),
  });
  if (!res.ok) throw new NudgeError(res.status === 429 || res.status === 503 ? 'busy' : 'server');
  const { token } = (await res.json()) as { token: string };
  await writeNudge({ token, time: o.time, message: o.message, text: messageText(o.message), skipLogged: o.skipLogged, server: FLOAT_URL });
}

/** Changes the time, the words or the skip switch. */
export async function change(patch: Partial<Pick<NudgeState, 'time' | 'message' | 'skipLogged'>>, todayLogged: TodayLogged): Promise<void> {
  const state = await readNudge();
  if (!state) return;
  const next: NudgeState = { ...state, ...patch };
  next.text = messageText(next.message);
  const body: Record<string, unknown> = {};
  if (patch.time) body.time = patch.time;
  if (patch.skipLogged !== undefined) body.skip = await skipField(next, todayLogged);
  if (Object.keys(body).length) {
    const res = await call('PUT', '/v1/nudge', body, state.token);
    if (res.status === 404) return writeNudge(null);
    if (!res.ok) throw new NudgeError(res.status === 429 ? 'busy' : 'server');
  }
  await writeNudge(next);
}

/** Stops nudges: the server's entry is deleted, and this device stops listening. */
export async function stop(): Promise<void> {
  const state = await readNudge();
  if (state) {
    const res = await call('DELETE', '/v1/nudge', undefined, state.token);
    if (!res.ok && res.status !== 404) throw new NudgeError('server');
  }
  try {
    await (await subscription(false))?.unsubscribe();
  } catch {
    // stopped on the server: nothing more will come
  }
  await writeNudge(null);
}

let lastRenew = 0;
/**
 * renew(), at most every half hour while the app stays open (shown again and
 * again); `opening` (the app just started) only skips a renewal made seconds ago.
 */
export function renewNow(todayLogged: TodayLogged, opening = false): void {
  if (Date.now() - lastRenew < (opening ? 5_000 : 30 * 60 * 1000)) return;
  lastRenew = Date.now();
  void renew(todayLogged);
}

/**
 * Each time the app opens: the push address (browsers renew it now and
 * then), the time zone (travel), today's skip, and the words in the current
 * language. Quietly; nudges show as off if the server no longer has them.
 */
export async function renew(todayLogged: TodayLogged): Promise<void> {
  const state = await readNudge();
  if (!state) return;
  if (permission() !== 'granted') return; // Settings shows "notifications are off"
  try {
    const sub = await subscription(true);
    const res = await call('PUT', '/v1/nudge', {
      subscription: sub?.toJSON(), time: state.time, zone: zone(), skip: await skipField(state, todayLogged),
    }, state.token);
    if (res.status === 404) return writeNudge(null);
    const text = messageText(state.message);
    if (text !== state.text) await writeNudge({ ...state, text });
  } catch {
    // offline: try again next time
  }
}

/** Today was logged or un-logged: move today's nudge, and clear one already showing. */
export async function todayChanged(logged: boolean): Promise<void> {
  const state = await readNudge();
  if (!state) return;
  if (logged) {
    try {
      const reg = await navigator.serviceWorker.ready;
      for (const n of await reg.getNotifications({ tag: NUDGE_TAG })) n.close();
    } catch {
      // nothing showing, or no service worker
    }
  }
  if (!state.skipLogged) return;
  try {
    const res = await call('PUT', '/v1/nudge', { skip: logged ? todayIso() : null }, state.token);
    if (res.status === 404) await writeNudge(null);
  } catch {
    // offline: the next open sends it
  }
}

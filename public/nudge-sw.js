// Nudges, in the service worker (imported by the generated sw.js; see
// src/lib/nudges.ts). A push from bitScribbles' Float server carries no
// words: the notification is written here from what the app saved on this
// device. Every push must show a notification (Safari stops a web app's
// pushes otherwise), so one is shown even if nudges were stopped meanwhile.

const NUDGE_CACHE = 'ct-nudge';
const NUDGE_STATE = '/__nudge-state.json';

async function nudgeState() {
  try {
    const res = await (await caches.open(NUDGE_CACHE)).match(NUDGE_STATE);
    return res ? await res.json() : null;
  } catch {
    return null;
  }
}

self.addEventListener('push', (event) => {
  event.waitUntil((async () => {
    const state = await nudgeState();
    // The words are the title: the phone adds the app's name itself, so with
    // it as the title too the name showed twice (1.10.2).
    // The same tag: tomorrow's replaces one still unread.
    await self.registration.showNotification(state?.text || 'How was today?', {
      tag: 'nudge',
      icon: 'icons/icon-192.png',
    });
    // The phone's time zone now, so a traveller's nudges follow the local
    // clock from tomorrow (the server learns nothing new: it has the zone).
    if (state?.token && state.server) {
      try {
        await fetch(`${state.server}/v1/nudge`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${state.token}` },
          body: JSON.stringify({ zone: Intl.DateTimeFormat().resolvedOptions().timeZone }),
        });
      } catch {
        // offline: the next open sends it
      }
    }
  })());
});

// Tapping the nudge opens the app (or brings it forward), at Check-in.
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  event.waitUntil((async () => {
    const windows = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const w of windows) {
      if ('focus' in w) {
        if ('navigate' in w) await w.navigate(new URL('./#/', self.registration.scope).href).catch(() => {});
        return w.focus();
      }
    }
    return self.clients.openWindow(new URL('./#/', self.registration.scope).href);
  })());
});

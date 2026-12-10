# Nudges (1.10.0): the Settings card in each state, turning on, changing,
# skip on check-in, renewal on opening, stopping, and the iPhone Safari tab.
# The browser's push subscription and Float are stand-ins: Float's own tests
# cover the server, and checks/nudges_sw.py the service worker on a build.
# Run against `npm run dev` (5173). SHOTS=dir saves screenshots.
import os, json
from playwright.sync_api import sync_playwright
res=[]
def check(n,c,d=''): res.append((bool(c),n,'' if c else json.dumps(d,default=str)[:700]))
SHOTS=os.environ.get('SHOTS')
AXE=open(os.path.join(os.path.dirname(__file__),'..','node_modules','axe-core','axe.min.js')).read()
IOS="Mozilla/5.0 (iPhone; CPU iPhone OS 18_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/27.2 Mobile/15E148 Safari/604.1"
SEED="""async () => { const db = await import('/src/data/database.ts'); const h = await import('/test/helpers.ts');
  const s=h.scenario(42,'2026-12-01',{}); await db.restoreFromBackup(s.entries, s.intentions);
  await db.setSetting('onboarding_complete','true'); await db.setSetting('whats_new_seen','9.9.9');
  await db.setSetting('last_backup_at', new Date().toISOString()); }"""
# A stand-in for the browser's push machinery (no service worker in dev).
FAKES="""(() => {
  const sub = { endpoint: 'https://web.push.apple.com/fake', toJSON() { return { endpoint: this.endpoint, keys: { p256dh: 'B'+'a'.repeat(86), auth: 'a'.repeat(22) } }; },
                unsubscribe: async () => { localStorage.removeItem('fake-sub'); return true; } };
  window.__closed = 0;
  const reg = { pushManager: {
      getSubscription: async () => localStorage.getItem('fake-sub') ? sub : null,
      subscribe: async () => { localStorage.setItem('fake-sub','1'); return sub; } },
    getNotifications: async () => [{ close() { window.__closed++; } }] };
  Object.defineProperty(navigator, 'serviceWorker', { value: { ready: Promise.resolve(reg), register: async () => reg, addEventListener() {} }, configurable: true });
  if (!('PushManager' in window)) window.PushManager = function () {};
  const perm = localStorage.getItem('fake-perm') || 'default';
  window.Notification = { get permission() { return localStorage.getItem('fake-perm') || 'default'; },
    requestPermission: async () => { const a = localStorage.getItem('fake-answer') || 'granted'; localStorage.setItem('fake-perm', a); return a; } };
})()"""

calls=[]
def float_server(route):
    r=route.request
    body=json.loads(r.post_data) if r.post_data else None
    calls.append((r.method, r.url.split('bitscribbles.com')[1], body, r.headers.get('authorization')))
    path=r.url.split('bitscribbles.com')[1]
    if r.method=='GET' and path=='/v1/nudges/key': return route.fulfill(json={'publicKey':'B'+'x'*86})
    if r.method=='POST' and path=='/v1/nudges': return route.fulfill(status=201, json={'token':'T'*43,'nextAt':0})
    if r.method=='PUT': return route.fulfill(json={'nextAt':0})
    if r.method=='DELETE': return route.fulfill(json={'ok':True})
    route.fulfill(status=404, json={'error':'not-found'})

def shot(pg, name):
    if not SHOTS: return
    os.makedirs(SHOTS, exist_ok=True)
    h=pg.get_by_role('heading',name='Reminder')
    h.evaluate("e=>window.scrollTo(0, e.getBoundingClientRect().top+window.scrollY-130)"); pg.wait_for_timeout(250)
    pg.screenshot(path=f'{SHOTS}/{name}.png')

def settings(pg):
    pg.goto('http://localhost:5173/#/settings'); pg.reload(); pg.wait_for_timeout(1000)
    return pg.locator('[data-nudges]').get_attribute('data-nudges')

with sync_playwright() as p:
    b=p.chromium.launch()
    for dark in (False, True):
        # An iPhone, in the Home Screen app.
        kw=dict(viewport={'width':390,'height':844}, user_agent=IOS, timezone_id='America/Vancouver', color_scheme='dark' if dark else 'light')
        if SHOTS: kw['device_scale_factor']=2
        ctx=b.new_context(**kw); ctx.add_init_script(FAKES); ctx.add_init_script("Object.defineProperty(navigator,'standalone',{value:true})"); ctx.route('https://sync.bitscribbles.com/**', float_server)
        pg=ctx.new_page(); errs=[]; pg.on('pageerror',lambda e: errs.append(str(e)))
        pg.goto('http://localhost:5173/#/'); pg.wait_for_timeout(1000); pg.evaluate(SEED)
        if dark: pg.evaluate("async () => { const db = await import('/src/data/database.ts'); await db.setSetting('theme','dark'); }")
        state=settings(pg)
        if dark:
            # Straight to "on", for the dark screenshot.
            pg.get_by_role('button',name='Turn on nudges').click(); pg.wait_for_timeout(800)
            shot(pg,'settings-on-dark'); ctx.close(); continue
        check('off: the card offers "Turn on nudges", with the privacy line', state=='off' and 'never your days' in pg.locator('[data-nudges]').inner_text())
        own=pg.locator('details.nd-other')
        check("the phone's own reminders are folded below", own.count()==1 and own.get_attribute('open') is None)
        shot(pg,'settings-off')
        own.locator('summary').click(); pg.wait_for_timeout(200)
        check('…and open to the reminder steps', 'For a reminder that needs no server' in own.inner_text())
        shot(pg,'settings-off-own-reminders')
        own.locator('summary').click()
        # Turning on, when the person declines.
        pg.evaluate("localStorage.setItem('fake-answer','denied')")
        calls.clear()
        pg.get_by_role('button',name='Turn on nudges').click(); pg.wait_for_timeout(800)
        check('declined: says so, nothing sent to the server', 'weren\'t allowed' in pg.locator('main').inner_text() and not calls)
        state=settings(pg)
        check('declined: the card says where to allow notifications', state=='denied' and 'Settings → Notifications → Clear Tracker' in pg.locator('[data-nudges]').inner_text())
        # Allowed.
        pg.evaluate("localStorage.removeItem('fake-perm'); localStorage.setItem('fake-answer','granted')")
        settings(pg); calls.clear()
        pg.get_by_role('button',name='Turn on nudges').click(); pg.wait_for_timeout(900)
        post=[c for c in calls if c[0]=='POST']
        check('turning on: the key, then one POST with the subscription, 18:00 and the zone',
              [c[0] for c in calls]==['GET','POST'] and post[0][2]['time']=='18:00' and post[0][2]['zone']=='America/Vancouver'
              and post[0][2]['subscription']['endpoint'].startswith('https://web.push.apple.com/'), calls)
        check('what reaches the server: no words, no app data', set(post[0][2])=={'subscription','time','zone','skip'}, post[0][2])
        t=pg.locator('[data-nudges]').inner_text()
        check('on: time, words, skip (on) and Stop', pg.locator('[data-nudges]').get_attribute('data-nudges')=='on' and '6:00' in t and 'except days' in t
              and pg.get_by_role('switch',name='Skip days already checked in').get_attribute('aria-checked')=='true' and 'Stop nudges' in t, t)
        saved=pg.evaluate("async () => (await (await caches.open('ct-nudge')).match('/__nudge-state.json')).json()")
        check('the words are saved on the device', saved['text']=='How was today?' and saved['token']=='T'*43, saved)
        shot(pg,'settings-on')
        pg.add_script_tag(content=AXE)
        bad=pg.evaluate("""async () => (await axe.run(document.querySelector('[data-nudges]'), { runOnly: { type: 'tag', values: ['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa','best-practice'] } })).violations.map(v => v.id)""")
        check('axe on the nudges card: no violations', not bad, bad)
        # Changing the time, the words, the skip switch.
        calls.clear()
        tm=pg.locator('input[type=time]')
        tm.fill('19:15'); pg.wait_for_timeout(300); tm.fill('20:30'); pg.wait_for_timeout(300)
        check('changing the time: nothing saved while the picker is open', not calls, calls)
        tm.blur(); pg.wait_for_timeout(700)
        check('a new time: one PUT with the time, nothing else', [(c[0],c[2]) for c in calls]==[('PUT',{'time':'20:30'})] and calls[0][3]=='Bearer '+'T'*43, calls)
        calls.clear()
        pg.locator('select.nd-select').select_option('moment'); pg.wait_for_timeout(600)
        saved=pg.evaluate("async () => (await (await caches.open('ct-nudge')).match('/__nudge-state.json')).json()")
        check('new words: saved here, nothing sent', not calls and saved['text']=='A moment to check in.', (calls, saved))
        pg.get_by_role('switch',name='Skip days already checked in').click(); pg.wait_for_timeout(600)
        check('skip switched off: says "every day"', 'Every day at 8:30' in pg.locator('[data-nudges]').inner_text())
        pg.get_by_role('switch',name='Skip days already checked in').click(); pg.wait_for_timeout(600)
        # Check-in today: skip today, and clear a showing nudge.
        pg.evaluate("async () => { const db = await import('/src/data/database.ts'); const d = await import('/src/data/dates.ts'); const t = d.todayIso(); if (await db.isDayLogged(t)) { for (let i=0;i<4;i++) { if (!(await db.isDayLogged(t))) break; await db.cycleDay(t); } } }")
        pg.goto('http://localhost:5173/#/'); pg.reload(); pg.wait_for_timeout(1200); calls.clear()
        today=pg.evaluate("async () => (await import('/src/data/dates.ts')).todayIso()")
        cell=pg.locator(f'[data-date="{today}"]')
        if cell.count()==0: cell=pg.locator('.day-cell.today, [aria-current="date"]').first
        cell.click(); pg.wait_for_timeout(200); cell.click(); pg.wait_for_timeout(900)
        puts=[c for c in calls if c[0]=='PUT']
        check('checking in today: PUT skip=today, and the showing nudge is cleared',
              any(c[2]=={'skip':today} for c in puts) and pg.evaluate('window.__closed')>=1, (calls, pg.evaluate('window.__closed')))
        # Renewal on opening.
        calls.clear(); pg.reload(); pg.wait_for_timeout(1200)
        puts=[c for c in calls if c[0]=='PUT']
        check('opening the app renews: subscription, time, zone and today\'s skip',
              len(puts)==1 and set(puts[0][2])=={'subscription','time','zone','skip'} and puts[0][2]['skip']==today and puts[0][2]['time']=='20:30', calls)
        # Stop.
        settings(pg); calls.clear()
        pg.get_by_role('button',name='Stop nudges').click(); pg.wait_for_timeout(800)
        check('stop: DELETE with the token, card back to off', [c[0] for c in calls]==['DELETE'] and pg.locator('[data-nudges]').get_attribute('data-nudges')=='off' and 'Nudges are off' in pg.locator('main').inner_text(), calls)
        check('no page errors', not errs, errs)
        ctx.close()

    # iPhone Safari tab: nudges need the Home Screen app; own reminders open.
    kw=dict(viewport={'width':390,'height':844}, user_agent=IOS, timezone_id='America/Vancouver')
    if SHOTS: kw['device_scale_factor']=2
    ctx=b.new_context(**kw); ctx.add_init_script(FAKES); pg=ctx.new_page(); errs=[]; pg.on('pageerror',lambda e: errs.append(str(e)))
    pg.goto('http://localhost:5173/#/'); pg.wait_for_timeout(1000); pg.evaluate(SEED)
    state=settings(pg)
    t=pg.locator('[data-nudges]').inner_text()
    check('iPhone Safari tab: explains the Home Screen, links to how', state=='home-screen' and 'Home Screen' in t and pg.get_by_role('link',name='How to add it to your Home Screen').count()==1, t)
    check("iPhone Safari tab: the phone's own reminders are open", pg.locator('details.nd-other').get_attribute('open') is not None)
    shot(pg,'settings-iphone-safari')
    pg.goto('http://localhost:5173/#/help?topic=nudges'); pg.reload(); pg.wait_for_timeout(1000)
    t=pg.locator('#help-nudges').inner_text()
    check('Help: the Nudges article, with what the server keeps', 'What our server keeps' in t and 'Home Screen' in t and 'half an hour' in t, t[:200])
    check('no page errors (iPhone)', not errs, errs)
    ctx.close()
    # The other languages read.
    for lang,word in (('de','Tägliche Erinnerung'),('fr','Rappel quotidien')):
        ctx=b.new_context(viewport={'width':390,'height':844}, locale=lang); ctx.add_init_script(FAKES); pg=ctx.new_page()
        pg.goto('http://localhost:5173/#/'); pg.wait_for_timeout(1000); pg.evaluate(SEED)
        pg.evaluate(f"async () => {{ const db = await import('/src/data/database.ts'); await db.setSetting('language','{lang}'); }}")
        settings(pg)
        t=pg.locator('[data-nudges]').inner_text()
        check(f'{lang}: the card is translated', word in t, t)
        ctx.close()
    b.close()
for ok,n,d in res: print(('PASS ' if ok else 'FAIL ')+n+('' if ok else f'  <- {d}'))
print(sum(o for o,_,_ in res),'/',len(res),'passed')

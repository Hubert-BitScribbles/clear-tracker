# Nudges (1.10.0) in the service worker, on a real build: a push from Float
# shows the saved words (tag "nudge", so tomorrow's replaces an unread one),
# reports the phone's time zone, and still shows something with no saved
# state (every push must show a notification). Float is a stand-in.
# Run against `npm run build && npx vite preview --port 4173 --strictPort`.
import json, os
os.environ['PW_EXPERIMENTAL_SERVICE_WORKER_NETWORK_EVENTS']='1'
from playwright.sync_api import sync_playwright
res=[]
def check(n,c,d=''): res.append((bool(c),n,'' if c else json.dumps(d,default=str)[:500]))
ORIGIN='http://localhost:4173'
calls=[]
def float_server(route):
    r=route.request
    calls.append((r.method, r.url.split('bitscribbles.com')[1], json.loads(r.post_data) if r.post_data else None, r.headers.get('authorization')))
    route.fulfill(json={'nextAt':0}, headers={'Access-Control-Allow-Origin':ORIGIN,'Access-Control-Allow-Headers':'Authorization, Content-Type','Access-Control-Allow-Methods':'PUT'})
with sync_playwright() as p:
    b=p.chromium.launch(channel='chromium')  # the full Chromium: the headless shell refuses notifications
    ctx=b.new_context(timezone_id='Europe/Paris'); ctx.grant_permissions(['notifications'], origin=ORIGIN)
    ctx.route('https://sync.bitscribbles.com/**', float_server)
    pg=ctx.new_page(); errs=[]; pg.on('pageerror',lambda e: errs.append(str(e)))
    cdp=ctx.new_cdp_session(pg); regs={}
    cdp.on('ServiceWorker.workerRegistrationUpdated', lambda e: [regs.__setitem__(r['scopeURL'], r['registrationId']) for r in e['registrations']])
    cdp.send('ServiceWorker.enable')
    pg.goto(ORIGIN+'/'); pg.evaluate("navigator.serviceWorker.ready.then(() => true)"); pg.wait_for_timeout(1500)
    reg_id=regs.get(ORIGIN+'/')
    check('the service worker is registered', reg_id is not None, regs)
    def push():
        cdp.send('ServiceWorker.deliverPushMessage', {'origin': ORIGIN, 'registrationId': reg_id, 'data': '{"nudge":1}'}); pg.wait_for_timeout(1500)
        return pg.evaluate("navigator.serviceWorker.ready.then(r => r.getNotifications()).then(ns => ns.map(n => ({title: n.title, body: n.body, tag: n.tag})))")
    pg.evaluate("""async () => (await caches.open('ct-nudge')).put('/__nudge-state.json', new Response(JSON.stringify({
      token: 'T'.repeat(43), time: '18:00', message: 'moment', text: 'A moment to check in.', skipLogged: true, server: 'https://sync.bitscribbles.com' })))""")
    ns=push()
    check('a push shows the saved words as its title (the phone adds the app name), tagged "nudge"', ns==[{'title':'A moment to check in.','body':'','tag':'nudge'}], ns)
    check('…and reports the phone\'s time zone with the token, nothing else',
          [(c[0],c[1],c[2],c[3]) for c in calls]==[('PUT','/v1/nudge',{'zone':'Europe/Paris'},'Bearer '+'T'*43)], calls)
    ns=push()
    check('a second push replaces the unread one (one showing)', len(ns)==1, ns)
    pg.evaluate("async () => (await caches.open('ct-nudge')).delete('/__nudge-state.json')")
    calls.clear(); ns=push()
    check('with nothing saved, a push still shows a notification, and sends nothing', len(ns)==1 and ns[0]['title']=='How was today?' and not calls, (ns, calls))
    check('no page errors', not errs, errs)
    b.close()
for ok,n,d in res: print(('PASS ' if ok else 'FAIL ')+n+('' if ok else f'  <- {d}'))
print(sum(o for o,_,_ in res),'/',len(res),'passed')

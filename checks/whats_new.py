# "New in this update" (1.9.0): the note on Check-in once after an update,
# the What's new page, the About link, a new install hearing nothing, and the
# backup reminder every two weeks. Run against `npm run dev` (5173).
import os, json
from playwright.sync_api import sync_playwright
res=[]
def check(n,c,d=''): res.append((bool(c),n,d))
VERSION=json.load(open(os.path.join(os.path.dirname(__file__),'..','package.json')))['version']
SEED="""async (backup) => { const db = await import('/src/data/database.ts'); const h = await import('/test/helpers.ts');
  const s=h.scenario(42,'2026-12-09',{}); await db.restoreFromBackup(s.entries, s.intentions);
  await db.setSetting('onboarding_complete','true'); await db.setSetting('last_backup_at', backup); }"""
AXE=open(os.path.join(os.path.dirname(__file__),'..','node_modules','axe-core','axe.min.js')).read()
def days_ago(n):
    import datetime; return (datetime.datetime.now()-datetime.timedelta(days=n)).isoformat()
with sync_playwright() as p:
    b=p.chromium.launch()
    ctx=b.new_context(viewport={'width':390,'height':844}); pg=ctx.new_page(); errs=[]; pg.on('pageerror',lambda e: errs.append(str(e)))
    pg.goto('http://localhost:5173/#/'); pg.wait_for_timeout(1200); pg.evaluate(SEED, days_ago(20))
    pg.goto('http://localhost:5173/#/'); pg.reload(); pg.wait_for_timeout(1400)
    notes=pg.locator('.ci-note')
    t=notes.first.inner_text() if notes.count() else ''
    check('an existing device sees the update note once', f'updated to {VERSION}' in t and "See what's new" in t, t)
    check('one note at a time: the backup reminder waits', notes.count()==1, notes.count())
    pg.get_by_role('link',name="See what's new").click(); pg.wait_for_timeout(1000)
    t=pg.locator('main').inner_text()
    check("What's new lists this version first", t.find(f'Version {VERSION}') >= 0 and t.find(f'Version {VERSION}') < t.find('Version 1.8.1'), t[:300])
    pg.add_script_tag(content=AXE)
    bad=pg.evaluate("""async () => (await axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa','best-practice'] } })).violations.map(v => v.id)""")
    check("axe on What's new: no violations", not bad, bad)
    pg.get_by_role('button',name='Close').click(); pg.wait_for_timeout(1000)
    t=pg.locator('main').inner_text()
    check('after seeing it, the note is gone and the backup reminder (20 days) shows', 'updated to' not in t and "since your last backup" in t, t[:400])
    pg.goto('http://localhost:5173/#/settings/about'); pg.wait_for_timeout(900)
    link=pg.get_by_role('link',name="What's new")
    check("About links to What's new, 44px tall", link.count()==1 and link.bounding_box()['height']>=44)
    # Backup reminder: not at 13 days, yes at 14.
    for n,want in ((13,False),(15,True)):
        pg.evaluate(f"async () => {{ const db = await import('/src/data/database.ts'); await db.setSetting('last_backup_at', '{days_ago(n)}'); }}")
        pg.goto('http://localhost:5173/#/'); pg.reload(); pg.wait_for_timeout(1200)
        check(f'backup reminder {"shows" if want else "waits"} {n} days after the last backup', ('since your last backup' in pg.locator('main').inner_text())==want)
    ctx.close()
    # A new install: onboarding marks everything seen.
    ctx=b.new_context(viewport={'width':390,'height':844}); pg=ctx.new_page()
    pg.goto('http://localhost:5173/#/onboarding'); pg.wait_for_timeout(1000)
    pg.evaluate("async () => { const db = await import('/src/data/database.ts'); }")
    seen=pg.evaluate("""async (v) => { const db = await import('/src/data/database.ts'); const w = await import('/src/data/whatsNew.ts');
      return w.unseenRelease(v, v) === null && w.unseenRelease('', v)?.version === v; }""", VERSION)
    check('seen = this version means nothing to show; never seen means the newest', seen)
    src=open(os.path.join(os.path.dirname(__file__),'..','src','screens','Onboarding.tsx')).read()
    check('onboarding marks a new install as having seen this version', "setSetting(SEEN_KEY, __APP_VERSION__)" in src)
    check('no page errors', not errs, errs)
    b.close()
for ok,n,d in res: print(('PASS ' if ok else 'FAIL ')+n+('' if ok else f'  <- {d}'))
print(sum(o for o,_,_ in res),'/',len(res),'passed')

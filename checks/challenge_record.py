# Challenges' record (1.8.1): every weekend, week and month taken on, once
# over, folded into one line per kind; past months leave the active list.
# Run against `npm run dev` (5173).
import os
from playwright.sync_api import sync_playwright
res=[]
def check(n,c,d=''): res.append((bool(c),n,d))
SEED="""async (lang) => { const db = await import('/src/data/database.ts'); const h = await import('/test/helpers.ts');
  const s=h.scenario(42,'2026-12-09',{}); await db.restoreFromBackup(s.entries, s.intentions);
  await db.setSetting('onboarding_complete','true'); if (lang) await db.setSetting('language', lang);
  await db.setSetting('challenges', JSON.stringify({weekendRuns:[{from:'2026-10-02'}],weekRuns:[{from:'2026-10-05',to:'2026-12-01'}],months:['2026-10','2026-11','2027-01']})); }"""
AXE=open(os.path.join(os.path.dirname(__file__),'..','node_modules','axe-core','axe.min.js')).read()
with sync_playwright() as p:
    b=p.chromium.launch()
    ctx=b.new_context(viewport={'width':390,'height':844},timezone_id='America/Vancouver')
    ctx.add_init_script("Date.now = (n => () => n)(new Date('2026-12-09T18:00:00-08:00').getTime()); const _D=Date; Date=class extends _D{constructor(...a){super(...(a.length?a:[_D.now()]))}}; Date.now=_D.now;")
    pg=ctx.new_page(); errs=[]; pg.on('pageerror',lambda e: errs.append(str(e)))
    pg.goto('http://localhost:5173/#/'); pg.wait_for_timeout(800); pg.evaluate(SEED, '')
    pg.goto('http://localhost:5173/#/milestones/challenges'); pg.reload(); pg.wait_for_timeout(1200)
    months=pg.locator('[aria-labelledby="ch-months"]').inner_text()
    check('past months leave the active list (no Remove for them)', 'January 2027' in months and 'October 2026' not in months and 'November 2026' not in months, months)
    rec=pg.locator('[aria-labelledby="ch-record"]')
    t=rec.inner_text()
    check('the record has one line per kind, closed', all(w in t for w in ('Your record','Clear weekends','Clear weeks','Clear months')) and 'Not this time' not in t, t)
    check('counts as "n of total clear"', 'of 2 clear' in t, t)
    sums=rec.locator('summary')
    check('each line is a 44px target', all(sums.nth(i).bounding_box()['height']>=44 for i in range(sums.count())))
    sums.nth(2).click(); pg.wait_for_timeout(200)
    t=rec.locator('details').nth(2).inner_text()
    check('months open newest first: November, then October', t.find('November 2026') < t.find('October 2026') and t.find('November 2026')>0, t)
    for i in range(2): sums.nth(i).click()
    pg.wait_for_timeout(200)
    t=rec.inner_text()
    check('weekends and weeks open to dated rows', 'Nov 27–29' in t and ('Clear' in t) and ('Not this time' in t or 'Not all logged' in t), t[:400])
    pg.add_script_tag(content=AXE)
    for theme in ('light','dark'):
        pg.emulate_media(color_scheme=theme); pg.wait_for_timeout(200)
        bad=pg.evaluate("""async () => (await axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa','best-practice'] } })).violations.map(v => v.id + ': ' + v.nodes.map(n => n.target.join(' ')).join(', '))""")
        check(f'axe, record open ({theme}): no violations', not bad, bad)
    for lang,words in (('de',('Ihre Bilanz','Alkoholfreie Monate')),('fr',('Votre historique','Mois sans alcool'))):
        pg.evaluate(f"async () => {{ const db = await import('/src/data/database.ts'); await db.setSetting('language','{lang}'); }}")
        pg.reload(); pg.wait_for_timeout(1200)
        t=pg.locator('[aria-labelledby="ch-record"]').inner_text()
        check(f'{lang}: the record in {lang}', all(w in t for w in words), t)
    check('no page errors', not errs, errs)
    b.close()
for ok,n,d in res: print(('PASS ' if ok else 'FAIL ')+n+('' if ok else f'  <- {d}'))
print(sum(o for o,_,_ in res),'/',len(res),'passed')

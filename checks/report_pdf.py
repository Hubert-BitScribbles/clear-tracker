# Report "Save as PDF" (1.8.0): a computer gets a download in the app's fonts, named
# discreetly, on the region's paper; a phone gets the share sheet with the same file.
# Run against `npm run dev` (5173). Needs pdffonts (poppler-utils).
import subprocess, tempfile, os
from playwright.sync_api import sync_playwright
res=[]
def check(n,c,d=''): res.append((bool(c),n,d))
SEED="""async (region) => { const db = await import('/src/data/database.ts'); const h = await import('/test/helpers.ts');
  const s=h.scenario(42,'2026-11-30',{}); await db.restoreFromBackup(s.entries, s.intentions);
  await db.setSetting('onboarding_complete','true'); await db.setSetting('region', JSON.stringify({country: region, province: 'ca_bc'})); }"""
with sync_playwright() as p:
    b=p.chromium.launch()
    for region,paper,(pw,ph) in (('ca','Letter',(612,792)),('de','A4',(595.28,841.89))):
        ctx=b.new_context(viewport={'width':1100,'height':900},timezone_id='America/Vancouver',accept_downloads=True)
        pg=ctx.new_page(); errs=[]; pg.on('pageerror',lambda e: errs.append(str(e)))
        pg.goto('http://localhost:5173/#/'); pg.wait_for_timeout(600); pg.evaluate(SEED, region)
        for q,name in (('year=2026&month=11','review-2026-11.pdf'),('year=2025','review-2025.pdf')):
            pg.goto(f'http://localhost:5173/#/trends/review?{q}'); pg.reload(); pg.wait_for_timeout(1200)
            btn=pg.locator('.rv-share button').first
            pg.wait_for_function("() => !document.querySelector('.rv-share button')?.disabled", timeout=8000)
            with pg.expect_download() as dl: btn.click()
            d=dl.value; path=os.path.join(tempfile.mkdtemp(),d.suggested_filename); d.save_as(path)
            check(f'{region} {name}: discreet name', d.suggested_filename==name, d.suggested_filename)
            data=open(path,'rb').read()
            check(f'{region} {name}: a PDF', data[:5]==b'%PDF-', data[:8])
            fonts=subprocess.run(['pdffonts',path],capture_output=True,text=True).stdout
            check(f'{region} {name}: app fonts embedded and subset', 'Inter' in fonts and 'SpaceGrotesk' in fonts.replace(' ','') and 'Helvetica' not in fonts, fonts)
            info=subprocess.run(['pdfinfo',path],capture_output=True,text=True).stdout
            size=[l for l in info.splitlines() if l.startswith('Page size')]
            check(f'{region} {name}: {paper} paper', size and f'{pw:g} x {ph:g}' in size[0], size)
            check(f'{region} {name}: small (under 40 KB)', len(data)<40000, len(data))
        check(f'{region}: no page errors', not errs, errs)
        ctx.close()
    # A phone: the same file goes to the share sheet, nothing downloads.
    ua="Mozilla/5.0 (iPhone; CPU iPhone OS 18_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/27.2 Mobile/15E148 Safari/604.1"
    ctx=b.new_context(viewport={'width':390,'height':844},user_agent=ua,timezone_id='America/Vancouver')
    ctx.add_init_script("""navigator.canShare=()=>true; navigator.share=async d=>{ window.__shared=d.files.map(f=>[f.name,f.type,f.size]); };""")
    pg=ctx.new_page(); pg.goto('http://localhost:5173/#/'); pg.wait_for_timeout(600); pg.evaluate(SEED,'ca')
    pg.goto('http://localhost:5173/#/trends/review?year=2026&month=11'); pg.reload(); pg.wait_for_timeout(1200)
    pg.wait_for_function("() => !document.querySelector('.rv-share button')?.disabled", timeout=8000)
    pg.locator('.rv-share button').first.click(); pg.wait_for_timeout(300)
    sh=pg.evaluate('window.__shared')
    check('iPhone: share sheet gets review-2026-11.pdf', sh and sh[0][0]=='review-2026-11.pdf' and sh[0][1]=='application/pdf' and sh[0][2]>5000, sh)
    ctx.close(); b.close()
for ok,n,d in res: print(('PASS ' if ok else 'FAIL ')+n+('' if ok else f'  <- {d}'))
print(sum(o for o,_,_ in res),'/',len(res),'passed')

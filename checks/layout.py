# The 1.7.0 layout: Support in the fourth tab, Help (?) and Settings (gear)
# in every page head, the "Saved on this …" line above the tabs, and the old
# Help and Resources addresses still working. Run against the dev server (5173).
import datetime
from playwright.sync_api import sync_playwright

BASE = "http://localhost:5173/#"
NOW = datetime.datetime(2026, 11, 11, 13, 0, tzinfo=datetime.timezone(datetime.timedelta(hours=-8)))
IPHONE = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/27.2 Mobile/15E148 Safari/604.1"
results = []
def check(name, ok, detail=''):
    results.append(ok); print(('PASS ' if ok else 'FAIL ') + name + ('' if ok else f'  [{detail}]'))

PAGES = ['/', '/trends', '/trends/review', '/milestones', '/milestones/challenges', '/milestones/all', '/support', '/help', '/settings', '/settings/about']

with sync_playwright() as p:
    b = p.chromium.launch()
    for lang, ua, saved, tabs in [
        ('en-CA', IPHONE, 'Saved on this iPhone', ['Check-in', 'Trends', 'Milestones', 'Support']),
        ('de-AT', None, 'Auf diesem Computer gespeichert', ['Check-in', 'Trends', 'Meilensteine', 'Hilfsangebote']),
        ('fr-FR', None, 'Enregistré sur cet ordinateur', ['Journal', 'Tendances', 'Étapes', 'Soutien']),
    ]:
        opts = dict(viewport={"width": 390, "height": 844}, locale=lang, timezone_id='America/Vancouver')
        if ua: opts['user_agent'] = ua
        ctx = b.new_context(**opts)
        pg = ctx.new_page(); pg.clock.install(time=NOW)
        errors = []; pg.on('pageerror', lambda e: errors.append(str(e)))
        pg.goto(BASE + "/settings"); pg.wait_for_timeout(600)
        pg.evaluate("""async () => { const db = await import('/src/data/database.ts'); const h = await import('/test/helpers.ts');
          const s = h.scenario(42, '2026-11-10', {}); await db.restoreFromBackup(s.entries, s.intentions);
          await db.setSetting('onboarding_complete', 'true'); await db.setSetting('region', 'CA-ON'); }""")
        pg.goto(BASE + "/"); pg.reload(); pg.wait_for_timeout(900)
        got = [x.strip() for x in pg.locator('.tabbar .tab').all_inner_texts()]
        check(f'{lang}: tabs are {", ".join(tabs)}', got == tabs, got)
        line = pg.locator('.status-line')
        check(f'{lang}: "{saved}" above the tabs', line.inner_text() == saved and line.bounding_box()['y'] + line.bounding_box()['height'] <= pg.locator('.tabbar').bounding_box()['y'] + 1, line.inner_text())
        if lang != 'en-CA':
            ctx.close(); continue
        for path in PAGES:
            pg.goto(BASE + path); pg.reload(); pg.wait_for_timeout(700)
            help_ = pg.locator('.page-head .head-tools a[href="#/help"]'); gear = pg.locator('.page-head .head-tools a[href="#/settings"]')
            ok = help_.count() == 1 and gear.count() == 1
            hb, gb, tb = (help_.bounding_box(), gear.bounding_box(), pg.locator('.page-head h1').bounding_box()) if ok else (None, None, None)
            check(f'{path}: Help and Settings top right, 44px, clear of the title',
                  ok and hb['width'] >= 44 and gb['height'] >= 44 and gb['x'] + gb['width'] <= 390 and hb['x'] >= tb['x'] + tb['width'] - 92 - 1,
                  (hb, gb, tb))
            cur = pg.locator('.head-tools a[aria-current="page"]').get_attribute('href') if pg.locator('.head-tools a[aria-current="page"]').count() else None
            want = '#/settings' if path.startswith('/settings') else '#/help' if path == '/help' else None
            check(f'{path}: marked current: {want}', cur == want, cur)
        # The last thing on a page isn't hidden behind the status line.
        pg.goto(BASE + "/settings/about"); pg.reload(); pg.wait_for_timeout(700)
        pg.evaluate('window.scrollTo(0, document.body.scrollHeight)'); pg.wait_for_timeout(300)
        last = pg.evaluate("(() => { const m = document.querySelector('main'); const e = m.lastElementChild; return e.getBoundingClientRect().bottom; })()")
        check('About: the end of the page clears the status line', last <= pg.locator('.status-line').bounding_box()['y'] + 0.5, last)
        pg.locator('.head-tools a[href="#/settings"]').click(); pg.wait_for_timeout(500)
        check('the gear opens Settings', pg.url.endswith('#/settings') and pg.locator('h1').inner_text() == 'Settings')
        pg.locator('.head-tools a[href="#/help"]').click(); pg.wait_for_timeout(500)
        check('? opens Help', pg.url.endswith('#/help') and pg.locator('h1').inner_text() == 'Help')
        pg.locator('.tabbar a[href="#/support"]').click(); pg.wait_for_timeout(500)
        check('the Support tab opens Support, marked active', pg.locator('h1').inner_text() == 'Support' and 'active' in (pg.locator('.tabbar a[href="#/support"]').get_attribute('class') or ''))
        # Addresses before 1.7.0 still land in the right place, topic and section kept.
        pg.goto(BASE + "/settings/help?topic=contact"); pg.wait_for_timeout(900)
        check('old /settings/help?topic=… opens Help at that topic', pg.url.endswith('#/help?topic=contact') and pg.locator('#help-contact[open]').count() == 1, pg.url)
        pg.goto(BASE + "/settings/resources#drink"); pg.wait_for_timeout(900)
        check('old /settings/resources#drink opens Support there', pg.url.endswith('#/support#drink'), pg.url)
        pg.emulate_media(media='print')
        check('print: no head tools or status line', pg.locator('.head-tools').evaluate('e => getComputedStyle(e).display') == 'none' and pg.locator('.status-line').evaluate('e => getComputedStyle(e).display') == 'none')
        check('no page errors', not errors, errors[:2])
        ctx.close()
    b.close()
print(f'{sum(results)} / {len(results)} passed')

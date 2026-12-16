"""Reproduce unsupported-dvh CSS semantics; this does not inspect the friend's phone."""
from functools import partial
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from pathlib import Path
import json
import os
import re
import threading
import zipfile
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
OLD = Path(os.environ['LOCALAPPDATA']) / 'Temp' / 'opencode' / 'gem-old-apk-assets'
OUT = ROOT / 'release-builds' / 'v1.3.0' / 'evidence'
OUT.mkdir(parents=True, exist_ok=True)
with zipfile.ZipFile(ROOT / 'release-builds' / 'v1.2.3' / 'GemBlockPop-v1.2.3-release.apk') as apk:
    for name in apk.namelist():
        if name.startswith('assets/public/') and not name.endswith('/'):
            path = OLD / name.removeprefix('assets/public/')
            path.parent.mkdir(parents=True, exist_ok=True)
            path.write_bytes(apk.read(name))

class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *_): pass

results = {'mode': 'Unsupported-dvh compatibility simulation, not a physical phone diagnosis', 'source': 'Actual signed v1.2.3 APK assets vs v1.3.0 production bundle', 'friend_phone_examined': False, 'cases': []}
with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=r'C:\Program Files\Google\Chrome\Application\chrome.exe', headless=True)
    for label, folder in [('old-v1.2.3', OLD), ('new-v1.3.0', ROOT / 'dist')]:
        server = ThreadingHTTPServer(('127.0.0.1', 0), partial(Quiet, directory=str(folder)))
        threading.Thread(target=server.serve_forever, daemon=True).start()
        page = browser.new_page(viewport={'width': 360, 'height': 640})
        errors = []
        changes = {'dvh_rules_removed': 0, 'inline_dimensions_rejected': 0}
        page.on('pageerror', lambda error: errors.append(str(error)))
        def legacy_css(route):
            response = route.fetch()
            text = response.text()
            if route.request.url.endswith('.css'):
                text, count = re.subn(r'height:100dvh;?', '', text)
                changes['dvh_rules_removed'] += count
            else:
                text, count = re.subn(r'min\(95vw, calc\(100dvh - 228px\), 520px\)', '', text)
                changes['inline_dimensions_rejected'] += count
            route.fulfill(response=response, body=text)
        page.route(re.compile(r'.*\.(css|js)$'), legacy_css)
        page.goto(f'http://127.0.0.1:{server.server_port}')
        page.get_by_role('button', name=re.compile('Classic', re.I)).last.click()
        page.wait_for_timeout(500)
        metrics = page.evaluate("""() => {
            const b = document.querySelector('[data-testid=game-board]') || document.querySelector('.grid-cols-10');
            const bounds = e => { const r = e.getBoundingClientRect(); return {x:r.x,y:r.y,width:r.width,height:r.height}; };
            return {root:bounds(document.getElementById('root').firstElementChild),board:bounds(b),first_cell:bounds(b.firstElementChild),columns:getComputedStyle(b).gridTemplateColumns,rows:getComputedStyle(b).gridTemplateRows};
        }""")
        page.screenshot(path=str(OUT / f'legacy-{label}.png'))
        results['cases'].append({'label':label, 'metrics':metrics, 'simulation_changes':changes, 'page_errors':errors})
        page.close()
        server.shutdown()
    browser.close()
(OUT / 'legacy-checks.json').write_text(json.dumps(results, indent=2), encoding='utf-8')
print(json.dumps(results, indent=2))

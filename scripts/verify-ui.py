"""Verify the production web bundle in isolated Chrome, saving reproducible evidence."""
from functools import partial
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from pathlib import Path
import json
import re
import threading
import zipfile
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'release-builds' / 'v1.3.0' / 'evidence'
OUT.mkdir(parents=True, exist_ok=True)

class QuietHandler(SimpleHTTPRequestHandler):
    def log_message(self, *_):
        pass

server = ThreadingHTTPServer(('127.0.0.1', 0), partial(QuietHandler, directory=str(ROOT / 'dist')))
threading.Thread(target=server.serve_forever, daemon=True).start()
url = f'http://127.0.0.1:{server.server_port}'
results = {'bundle': 'dist production bundle', 'native_ad_verification': False, 'screens': []}
with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=r'C:\Program Files\Google\Chrome\Application\chrome.exe', headless=True)
    for width, height in [(320, 568), (360, 640), (393, 851), (412, 915), (568, 320)]:
        context = browser.new_context(viewport={'width': width, 'height': height}, device_scale_factor=1)
        page = context.new_page()
        errors = []
        page.on('pageerror', lambda error: errors.append(str(error)))
        page.goto(url)
        page.get_by_role('button', name=re.compile('Classic', re.I)).last.click()
        board = page.get_by_test_id('game-board')
        board.wait_for()
        page.wait_for_function("document.querySelector('[data-testid=game-board]').getBoundingClientRect().width > 80")
        assert board.get_attribute('aria-rowcount') == '6'
        assert board.get_attribute('aria-colcount') == '10'
        assert board.get_by_role('gridcell').count() == 60
        assert page.get_by_test_id('tray-piece').count() == 3
        cells = board.get_by_role('gridcell')
        first, last = cells.first.bounding_box(), cells.last.bounding_box()
        tray_rect = page.get_by_test_id('piece-tray').bounding_box()
        assert first['width'] > 1 and first['height'] > 1
        assert abs(first['width'] - first['height']) < 1, (first, width, height)
        assert tray_rect['y'] >= 0 and tray_rect['y'] + tray_rect['height'] <= height, tray_rect
        assert page.get_by_test_id('piece-tray').get_by_test_id('block-tile').count() > 0
        if width == 393:
            piece = page.get_by_test_id('tray-piece').first.locator(':scope > div').evaluate("e => ({rows: getComputedStyle(e).gridTemplateRows.split(' ').length, columns: getComputedStyle(e).gridTemplateColumns.split(' ').length})")
            box = page.get_by_test_id('tray-piece').first.bounding_box()
            span_x = cells.nth(1).bounding_box()['x'] - first['x']
            span_y = cells.nth(10).bounding_box()['y'] - first['y']
            target_x = first['x'] + (piece['columns'] * span_x - 2.5) / 2
            target_y = first['y'] + (piece['rows'] * span_y - 2.5) / 2
            page.mouse.move(box['x'] + box['width'] / 2, box['y'] + box['height'] / 2)
            page.mouse.down()
            page.mouse.move(target_x, target_y, steps=15)
            page.wait_for_timeout(100)
            page.mouse.up()
            page.wait_for_function("document.querySelector('[data-testid=game-board] [data-testid=block-tile]') !== null")
        shot = f'board-{width}x{height}.png'
        page.screenshot(path=str(OUT / shot))
        results['screens'].append({'viewport': [width, height], 'rows': 6, 'columns': 10, 'cells': 60, 'cell_bounds': first, 'tray_bounds': tray_rect, 'screenshot': shot, 'page_errors': errors})
        assert not errors, errors
        context.close()

    context = browser.new_context(viewport={'width': 393, 'height': 851})
    page = context.new_page()
    page.goto(url)
    # Seed the old free VIP flag to verify the migration and the UI together.
    page.evaluate("localStorage.setItem('gem_block_pop_profile_v1', JSON.stringify({removeAds:true,coins:999,highScore:1234}))")
    page.reload()
    page.get_by_role('button', name=re.compile('Themes|Store|Shop', re.I)).first.click()
    page.get_by_role('button', name='Get VIP', exact=True).click()
    page.get_by_role('heading', name='Payment unavailable', exact=True).wait_for()
    assert page.get_by_role('button', name='Checkout unavailable').is_disabled()
    data = page.evaluate("JSON.parse(localStorage.getItem('gem_block_pop_profile_v1'))")
    assert data['removeAds'] is False and data['coins'] == 999 and data['highScore'] == 1234
    page.screenshot(path=str(OUT / 'vip-payment-unavailable.png'))
    page.get_by_role('button', name='Close VIP').click()
    page.get_by_role('button', name='Get VIP', exact=True).click()
    page.keyboard.press('Escape')
    assert page.get_by_role('dialog').count() == 0
    results['vip'] = {'payment_unavailable_visible': True, 'checkout_disabled': True, 'vip_granted': False, 'legacy_flag_revoked': True, 'coins_preserved': 999, 'escape_closes_vip': True}
    context.close()
    browser.close()
server.shutdown()
(OUT / 'ui-checks.json').write_text(json.dumps(results, indent=2), encoding='utf-8')
print(json.dumps(results, indent=2))

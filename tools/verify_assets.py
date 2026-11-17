"""Browser acceptance tests for the asset hierarchy and device MQTT workspace."""
import json
import os
import sys
from pathlib import Path

sys.path.insert(0, str(Path(os.environ.get('TEMP', '.')) / 'iot-demo-qa'))
from playwright.sync_api import sync_playwright, expect

ROOT = Path(__file__).resolve().parents[1]
URL = (ROOT / 'index.html').as_uri()
OUT = ROOT / 'preview'
checks, errors, remote = [], [], []


def check(name, result):
    assert result, name
    checks.append(name)
    print('PASS: ' + name, flush=True)


with sync_playwright() as p:
    browser = p.chromium.launch(headless=True, executable_path=r'C:\Program Files\Google\Chrome\Application\chrome.exe')
    context = browser.new_context(viewport={'width':1440,'height':1000}, reduced_motion='reduce')
    page = context.new_page()
    page.set_default_timeout(10000)
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('request', lambda r: remote.append(r.url) if r.url.startswith(('http:', 'https:')) else None)

    def state():
        return page.evaluate("JSON.parse(localStorage.getItem('trinergy-platform-v1'))")

    def device():
        return next(d for d in state()['devices'] if d['id']=='dev-02')

    def navigate(path, title=None):
        page.goto(URL + '#/' + path)
        if title:
            expect(page.locator('h1')).to_have_text(title)

    def select_tab(title):
        page.get_by_role('tab', name=title, exact=(title!='Logs')).click()
        expect(page.locator(f'[data-tab="{title}"]')).to_have_attribute('aria-selected','true')

    def create_group(name, child=False):
        if child:
            page.locator('[data-aw-action="add-child"]').click()
        else:
            page.locator('.aw-tree [data-aw-action="add-root"]').click()
        page.locator('#asset-name').fill(name)
        page.locator('#modal button[type="submit"]').click()
        expect(page.locator('.aw-asset-content .panel-head h2')).to_have_text(name)
        return next(a['id'] for a in state()['assets'] if a['name']==name)

    navigate('assets','Assets')
    # Simulate an existing v1 workspace before the asset migration.
    page.evaluate("""() => {
      const old=JSON.parse(JSON.stringify(window.DEMO_SEED));
      old.devices[1].name='Existing user meter';
      old.projects[0].description='Existing meeting edits';
      localStorage.setItem('trinergy-platform-v1',JSON.stringify(old));
    }""")
    page.reload()
    check('Existing workspace edits survive asset migration', device()['name']=='Existing user meter' and state()['projects'][0]['description']=='Existing meeting edits')
    check('Migration creates persistent asset assignments', state()['assetModelVersion']==1 and device()['assetId']=='panel1')
    page.evaluate("localStorage.removeItem('trinergy-platform-v1')")
    page.reload()
    check('Devices are no longer a duplicate sidebar item', page.locator('.nav-link[href="#/devices"]').count()==0 and page.locator('.nav-link[href="#/assets/devices"]').count()==0)
    check('Device list is inside Assets', page.locator('.aw-section-nav a[href="#/assets/devices"]').count()==1)
    navigate('devices')
    expect(page).to_have_url(URL+'#/assets/devices')
    expect(page.locator('h1')).to_have_text('Devices')
    check('Old device-list bookmarks redirect into Assets', True)
    navigate('devices/dev-02')
    expect(page).to_have_url(URL+'#/assets/device/dev-02')
    expect(page.locator('h1')).to_have_text('g1-meter-01')
    check('Old device-detail bookmarks redirect into Assets', True)
    navigate('devices/new')
    expect(page).to_have_url(URL+'#/assets/devices/new')
    expect(page.locator('h1')).to_have_text('Add edge device')
    check('Old device-setup bookmarks redirect into Assets', True)
    navigate('assets','Assets')

    root_id=create_group('QA building')
    room_id=create_group('QA room',True)
    group_id=create_group('QA devices',True)
    check('Groups can be created at all three levels', next(a for a in state()['assets'] if a['id']==root_id)['parentId'] is None and next(a for a in state()['assets'] if a['id']==room_id)['parentId']==root_id and next(a for a in state()['assets'] if a['id']==group_id)['parentId']==room_id)
    check('Fourth-level creation is disabled', page.locator('[data-aw-action="add-child"]').is_disabled())
    page.locator('[data-aw-action="edit-group"]').click()
    page.locator('#asset-name').fill('QA renamed device group')
    page.locator('#modal button[type="submit"]').click()
    expect(page.locator('.aw-asset-content .panel-head h2')).to_have_text('QA renamed device group')
    page.reload()
    check('Renaming a group persists after reload', 'QA renamed device group' in page.locator('.aw-asset-content .panel-head h2').inner_text())
    page.locator('[data-aw-action="edit-group"]').click()
    check('Illegal parent groups are excluded from the editor', page.locator('#asset-parent option[value="panel1"]').count()==0 and page.locator(f'#asset-parent option[value="{group_id}"]').count()==0)
    # Validation must still reject an invalid move if a form is manipulated.
    page.locator('#asset-parent').evaluate("el=>{const o=new Option('Invalid level four','panel1');el.add(o);el.value='panel1';}")
    page.locator('#modal button[type="submit"]').click()
    expect(page.locator('#toast')).to_contain_text('maximum of three')
    check('A fourth-level move is rejected without changing the tree', next(a for a in state()['assets'] if a['id']==group_id)['parentId']==room_id)
    page.locator('[data-action="close-modal"]').click()
    navigate('assets/group/'+root_id,'Assets')
    page.locator('[data-aw-action="edit-group"]').click()
    check('Reparenting cannot create cycles', page.locator(f'#asset-parent option[value="{room_id}"]').count()==0)
    page.locator('[data-action="close-modal"]').click()
    navigate('assets/group/'+group_id,'Assets')
    page.locator('[data-aw-action="assign-devices"]').click()
    page.locator('#modal input[value="dev-02"]').check()
    page.locator('#modal button[type="submit"]').click()
    check('Existing devices can move into an asset group', device()['assetId']==group_id)
    check('The asset table shows assigned devices', page.locator('.aw-asset-content tbody tr').count()==1 and 'g1-meter-01' in page.locator('.aw-asset-content tbody').inner_text())

    # Registration from a group inherits that group, and starts without fabricated data.
    page.locator('.page-head a[href="#/assets/devices/new"]').click()
    expect(page.locator('h1')).to_have_text('Add edge device')
    page.get_by_role('button',name='Continue',exact=True).click()
    check('New devices inherit the current asset selection', page.locator('[name="assetId"]').input_value()==group_id)
    page.locator('[name="name"]').fill('qa-assigned-sensor')
    page.get_by_role('button',name='Continue',exact=True).click()
    page.get_by_role('button',name='Continue',exact=True).click()
    page.get_by_role('button',name='Add device',exact=True).click()
    expect(page.locator('h1')).to_have_text('qa-assigned-sensor')
    new_device=next(d for d in state()['devices'] if d['name']=='qa-assigned-sensor')
    check('New device assignment is saved', new_device['assetId']==group_id)
    check('New devices start with empty data tables', new_device['telemetry']==[] and new_device['clientAttributes']==[] and new_device['lastResponseAt'] is None and new_device['rpcLogs']==[])

    preserved=device()
    navigate('assets/group/'+root_id,'Assets')
    page.locator('[data-aw-action="delete-group"]').click()
    check('Deletion shows affected groups and devices', '3 groups' in page.locator('#modal').inner_text() and '2 devices' in page.locator('#modal').inner_text())
    page.locator('[data-aw-action="confirm-delete-group"]').click()
    expect(page).to_have_url(URL+'#/assets/group/unassigned')
    expect(page.locator('.aw-asset-content .panel-head h2')).to_have_text('Unassigned devices')
    check('Deleting a parent removes its descendant groups', not any(a['id'] in [root_id,room_id,group_id] for a in state()['assets']))
    check('Group deletion keeps devices in Unassigned', device()['assetId'] is None and next(d for d in state()['devices'] if d['id']==new_device['id'])['assetId'] is None)
    check('Group deletion preserves tokens and telemetry', device()['token']==preserved['token'] and device()['telemetry']==preserved['telemetry'])
    page.reload()
    check('Deleted groups stay deleted', not any(a['id']==root_id for a in state()['assets']))
    page.set_viewport_size({'width':390,'height':844})
    navigate('assets','Assets')
    check('Mobile hierarchy fits the screen', page.evaluate('document.documentElement.scrollWidth<=innerWidth'))
    page.locator('.aw-tree [data-aw-action="add-root"]').click()
    check('Mobile group editor fits the screen', page.locator('#modal').evaluate('e=>e.getBoundingClientRect().width<=innerWidth'))
    page.keyboard.press('Escape')
    page.evaluate("localStorage.removeItem('trinergy-platform-v1')")
    page.reload()
    page.set_viewport_size({'width':1440,'height':1000})
    navigate('assets/group/panel1','Assets')
    page.locator('[data-aw-action="expand"][data-id="panel1"]').click()
    page.screenshot(path=str(OUT/'assets-hierarchy.png'),full_page=False)
    check('No JavaScript errors during hierarchy flows', not errors)
    check('Hierarchy operations make no remote requests', not remote)
    browser.close()

(OUT/'assets-verification.json').write_text(json.dumps({'passed':len(checks),'checks':checks,'javascriptErrors':errors,'remoteRequests':remote},indent=2),encoding='utf-8')
print(json.dumps({'passed':len(checks),'javascriptErrors':errors,'remoteRequests':remote},indent=2))

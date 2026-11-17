"""Local theme editing, contrast, persistence and menu order acceptance checks."""
import json
import os
import sys
from pathlib import Path
sys.path.insert(0,str(Path(os.environ['TEMP'])/'iot-demo-qa'))
from playwright.sync_api import sync_playwright,expect
ROOT=Path(__file__).resolve().parents[1]
URL=(ROOT/'index.html').as_uri()
OUT=ROOT/'preview'
checks,errors,remote=[],[],[]
def check(name,value):
    assert value,name
    checks.append(name);print('PASS: '+name,flush=True)

with sync_playwright() as pw:
    browser=pw.chromium.launch(headless=True,executable_path=r'C:\Program Files\Google\Chrome\Application\chrome.exe')
    context=browser.new_context(viewport={'width':1440,'height':1000},reduced_motion='reduce')
    page=context.new_page();page.set_default_timeout(10000)
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.on('request',lambda r:remote.append(r.url) if r.url.startswith(('http:','https:')) else None)
    def nav(route):
        page.goto(URL+'#/'+route);page.wait_for_selector('h1')
    def state():return page.evaluate("JSON.parse(localStorage.getItem('trinergy-platform-v1'))")
    def action(name):page.locator(f'[data-theme-action="{name}"]').click()
    def color(name,value):
        page.locator(f'#theme-{name}').evaluate("(el,value)=>{el.value=value;el.dispatchEvent(new Event('input',{bubbles:true}));}",value)
    def css(selector,key):return page.locator(selector).first.evaluate('(el,key)=>getComputedStyle(el)[key]',key)
    def move(kind,id,group):page.locator(f'[data-theme-action="{kind}"][data-id="{id}"][data-group="{group}"]').click()
    def screenshot(name,full=False):
        page.locator('#toast').evaluate("el=>el.classList.remove('visible')")
        page.locator('#main').focus();page.locator('#main').evaluate('el=>el.blur()')
        page.evaluate('window.scrollTo(0,0)');page.screenshot(path=str(OUT/name),full_page=full)

    nav('administration/theme')
    expect(page).to_have_url(URL+'#/theme')
    check('Administration Theme route opens',page.locator('h1').inner_text()=='Theme' and page.locator('.breadcrumb').inner_text().endswith('Administration\n/\nTheme'))
    check('Theme is an active Administration menu item',page.locator('.nav-link[href="#/theme"]').get_attribute('aria-current')=='page')
    check('Unedited theme starts saved',page.locator('[data-theme-status]').inner_text()=='Saved theme' and page.locator('[data-theme-action="save"]').is_disabled())
    check('Five custom colors and local font choices are available',page.locator('input[type="color"]').count()==5 and page.locator('#theme-font option').count()==5)
    before=state()['theme'];badge=css('.th-preview .badge.green','backgroundColor')
    screenshot('theme-default-desktop.png',True)
    page.locator('[data-theme-preset="forest"]').click()
    check('Preset applies a live primary-button preview',css('[data-theme-action="save"]','backgroundColor')=='rgb(20, 108, 67)')
    check('Preset preview does not save automatically',state()['theme']==before and page.locator('[data-theme-status]').inner_text()=='Unsaved preview')
    check('Device status colors retain their meaning',css('.th-preview .badge.green','backgroundColor')==badge)
    action('cancel')
    check('Cancel restores the saved colors',css('[data-theme-action="save"]','backgroundColor')=='rgb(11, 87, 208)' and state()['theme']==before)
    color('primary','#7b1fa2');color('canvas','#f7f3fa');color('sidebar','#efe8f5');color('panel','#fffdfb');color('text','#24202b')
    check('Custom colors update action, shell and text',css('[data-theme-action="save"]','backgroundColor')=='rgb(123, 31, 162)' and css('#sidebar','backgroundColor')=='rgb(239, 232, 245)' and css('#main','backgroundColor')=='rgb(255, 253, 251)' and css('body','color')=='rgb(36, 32, 43)')
    page.locator('#theme-font').select_option('tahoma');page.locator('#theme-font-size').select_option('16')
    check('Font family and text size preview across the interface','Tahoma' in css('body','fontFamily') and css('body','fontSize')=='16px' and css('.nav-link','fontSize')=='16px')
    move('item-up','assets','Workspace')
    check('Moving a menu item immediately previews the sidebar order',page.locator('.nav-scroll .nav-link').all_text_contents()[:3]==['Overview','Assets','Projects'])
    move('group-up','Administration','Administration');move('group-up','Administration','Administration')
    check('Navigation sections can be reordered',page.locator('.nav-label').all_text_contents()[0]=='Administration')
    check('First menu item cannot move past its section boundary',page.locator('[data-theme-action="item-up"][data-id="users"]').is_disabled())
    action('save')
    saved=state()['theme']
    check('Save persists colors, font and sequence',saved['primary']=='#7b1fa2' and saved['font']=='tahoma' and saved['fontSize']==16 and saved['menuOrder']['Workspace']==['overview','assets','projects'] and saved['groupOrder'][0]=='Administration')
    check('Theme save appears in Audit log',state()['audit'][0]['action']=='Theme · Update')
    page.reload()
    check('Theme and menu order survive reload',page.locator('#theme-primary').input_value()=='#7b1fa2' and page.locator('#theme-font').input_value()=='tahoma' and page.locator('.nav-label').first.inner_text()=='Administration')
    check('Saved settings reopen without unsaved changes',page.locator('[data-theme-status]').inner_text()=='Saved theme')
    screenshot('theme-custom-desktop.png',True)
    color('primary','#00838f');nav('assets/device/dev-02')
    check('Leaving Theme discards an unsaved preview',state()['theme']['primary']=='#7b1fa2' and page.evaluate("getComputedStyle(document.documentElement).getPropertyValue('--theme-primary').trim()")=='#7b1fa2')
    check('Saved theme applies to device controls and keeps edit safety','Tahoma' in css('#device-profile','fontFamily') and page.locator('#device-name').is_disabled())
    page.locator('[data-tab="Telemetry"]').click()
    check('Theme applies to device tables',css('[data-table="telemetry"]','fontFamily').startswith('Tahoma'))
    nav('theme');action('reset')
    check('Restore defaults previews without deleting the saved theme',page.locator('#theme-primary').input_value()=='#0b57d0' and state()['theme']['primary']=='#7b1fa2')
    action('cancel')
    check('Cancel default reset restores the saved custom theme',page.locator('#theme-primary').input_value()=='#7b1fa2')
    color('primary','#ffffff')
    check('Light primary colors get contrasting button text',css('[data-theme-action="save"]','color')=='rgb(0, 0, 0)')
    color('text','#eeeeee')
    check('Low text contrast is explained in the preview','stronger text/surface contrast' in page.locator('[data-theme-contrast]').inner_text())
    action('cancel')
    page.set_viewport_size({'width':390,'height':844})
    check('Mobile Theme page fits at the saved larger text size',page.evaluate('document.documentElement.scrollWidth<=innerWidth'))
    screenshot('theme-mobile.png',True)
    page.locator('#theme-font').select_option('segoe')
    action('save');page.reload()
    check('Theme can be saved on mobile',state()['theme']['font']=='segoe')
    action('reset');action('save')
    check('Confirmed reset restores default colors and ordering',state()['theme']['primary']=='#0b57d0' and state()['theme']['font']=='arial' and state()['theme']['groupOrder']==['Workspace','Data & analytics','Administration'] and state()['theme']['menuOrder']['Workspace']==['overview','projects','assets'])

    # Saved malformed/old settings must not hide routes or inject CSS.
    page.evaluate("""()=>{const s=JSON.parse(localStorage.getItem('trinergy-platform-v1'));s.theme={primary:'red;display:none',font:'bad;font',fontSize:100,groupOrder:['Invalid','Workspace','Workspace'],menuOrder:{Workspace:['assets','assets','missing'],Administration:['settings']}};localStorage.setItem('trinergy-platform-v1',JSON.stringify(s));}""")
    page.reload()
    check('Invalid saved appearance values fall back safely',page.locator('#theme-primary').input_value()=='#0b57d0' and page.locator('#theme-font').input_value()=='arial' and page.locator('#theme-font-size').input_value()=='14')
    check('Saved menu orders append missing routes and remove duplicates',page.locator('.nav-link[href="#/assets"]').count()==1 and page.locator('.nav-link[href="#/theme"]').count()==1 and len(state()['theme']['groupOrder'])==3)
    context.set_offline(True);page.reload()
    check('Theme editor works offline',page.locator('h1').inner_text()=='Theme' and page.locator('[data-theme-preset]').count()==4)
    check('No JavaScript errors',not errors)
    check('No external network requests',not remote)
    browser.close()
(OUT/'theme-verification.json').write_text(json.dumps({'passed':len(checks),'checks':checks,'javascriptErrors':errors,'remoteRequests':remote},indent=2),encoding='utf-8')
print(json.dumps({'passed':len(checks),'javascriptErrors':errors,'remoteRequests':remote},indent=2))

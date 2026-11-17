"""Browser acceptance checks. Requires Python Playwright and Chrome/Chromium."""
import json
import os
import sys
from pathlib import Path

qa_modules = Path(os.environ.get("TEMP", ".")) / "iot-demo-qa"
if qa_modules.exists():
    sys.path.insert(0, str(qa_modules))
from playwright.sync_api import sync_playwright, expect

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "preview"
OUT.mkdir(exist_ok=True)
URL = (ROOT / "index.html").as_uri()
errors = []
checks = []


def check(name, condition):
    assert condition, name
    checks.append(name)
    print('PASS: ' + name, flush=True)


with sync_playwright() as p:
    chrome = Path(r"C:\Program Files\Google\Chrome\Application\chrome.exe")
    browser = p.chromium.launch(headless=True, executable_path=str(chrome) if chrome.exists() else None)
    context = browser.new_context(viewport={"width": 1440, "height": 1060}, device_scale_factor=1, accept_downloads=True, reduced_motion="reduce")
    page = context.new_page()
    page.set_default_timeout(10000)
    page.on("pageerror", lambda e: errors.append(str(e)))
    remote = []
    page.on("request", lambda r: remote.append(r.url) if r.url.startswith(("http:", "https:")) else None)
    page.goto(URL)
    page.wait_for_selector("h1")
    page.evaluate("localStorage.removeItem('trinergy-platform-v1')")
    page.reload()
    check("Overview opens directly from a file", "smarter campus" in page.locator("h1").inner_text())
    check("Tailwind CSS is loaded", page.locator("body").evaluate("el => getComputedStyle(el).getPropertyValue('--tw-ring-offset-width')") == "0px")
    page.screenshot(path=str(OUT / "overview-desktop.png"), full_page=True)
    routes = ["projects", "assets/devices", "assets", "assets/ota", "dashboards", "explorer", "alarms", "rules", "analytics", "notifications", "users", "roles", "integrations", "audit", "theme", "settings", "profile"]
    for route in routes:
        page.goto(URL + "#/" + route)
        if route == 'profile':
            expect(page.locator('h1')).to_have_text('My profile')
        else:
            expect(page.locator('#sidebar .nav-link.active')).to_have_attribute('href', '#/' + route.split('/')[0])
        page.wait_for_selector("h1")
        check("Route opens: " + route, page.locator("#main").inner_text().strip() != "")
        check("Desktop has no horizontal overflow: " + route, page.evaluate("document.documentElement.scrollWidth <= innerWidth"))
    page.goto(URL + "#/assets/devices")
    page.locator('[data-dd-list-search]').fill("g1-meter-01")
    check("Device search filters rows", page.locator("tbody tr").count() == 1)
    page.locator('[data-dd-list-search]').fill("")
    page.locator('[name="dd-connection"]').select_option('Offline')
    check("Device offline connection filter", page.locator("tbody tr").count() == 6)
    with page.expect_download() as download:
        page.locator('[data-dd-action="export-devices"]').click()
    check("CSV export works", download.value.suggested_filename.endswith(".csv"))
    export_path = OUT / "qa-export.csv"
    download.value.save_as(str(export_path))
    check("CSV export follows the active filter", len(export_path.read_text(encoding="utf-8-sig").splitlines()) == 7)
    export_path.unlink()
    page.goto(URL + "#/projects/new")
    page.locator('[name="name"]').fill("Meeting test project")
    page.locator('textarea[name="description"]').fill("A browser acceptance test")
    page.get_by_role("button", name="Continue", exact=True).click()
    page.locator('input[value="Smart Farm"]').check()
    page.get_by_role("button", name="Continue", exact=True).click()
    page.locator('[name="members"]').first.check()
    page.get_by_role("button", name="Continue", exact=True).click()
    page.get_by_role("button", name="Create project", exact=True).click()
    page.wait_for_url("**#/projects/p-local-*")
    expect(page.locator('h1')).to_have_text('Meeting test project')
    check("Project wizard creates a project", page.locator("h1").inner_text() == "Meeting test project")
    page.reload()
    check("Project survives reload", page.locator("h1").inner_text() == "Meeting test project")
    page.goto(URL + "#/assets/devices/new")
    page.get_by_role("button", name="Continue", exact=True).click()
    page.locator('[name="name"]').fill("meeting-sensor-01")
    page.get_by_role("button", name="Continue", exact=True).click()
    page.get_by_role("button", name="Continue", exact=True).click()
    page.get_by_role("button", name="Add device", exact=True).click()
    page.wait_for_url("**#/assets/device/dev-local-*")
    expect(page.locator('h1')).to_have_text('meeting-sensor-01')
    check("Device wizard creates an active offline device", page.locator("h1").inner_text() == "meeting-sensor-01" and "Offline" in page.locator("#main").inner_text())
    page.goto(URL + "#/alarms/al-01")
    page.locator('[data-action="ack-alarm"]').click()
    check("Alarm can be acknowledged", page.locator('[data-action="ack-alarm"]').count() == 0)
    page.locator('[name="comment"]').fill("Investigated during the meeting")
    page.get_by_role("button", name="Add note", exact=True).click()
    check("Alarm notes are saved", "Investigated during the meeting" in page.locator("#main").inner_text())
    page.goto(URL + "#/audit")
    check("Actions appear in the audit log", "Alarm · Add note" in page.locator("tbody").inner_text())
    page.goto(URL + "#/rules")
    page.locator('[data-action="run-rule"]').click()
    check("Rule simulation takes the alarm path", "Alarm path matched" in page.locator("#rule-result").inner_text())
    page.locator('[name="message"]').fill('{"voltage_V": 229}')
    page.get_by_role("button", name="Run sample message", exact=True).click()
    check("Rule simulation takes the telemetry path", "Telemetry path matched" in page.locator("#rule-result").inner_text())
    page.goto(URL + "#/settings")
    page.locator('[name="retention"]').fill("18")
    page.get_by_role("button", name="Save settings", exact=True).click()
    page.reload()
    check("Settings persist", page.locator('[name="retention"]').input_value() == "18")
    page.goto(URL + "#/explorer")
    before = page.locator(".line-chart").inner_html()
    page.locator('[data-period="1h"]').click()
    check("Chart range changes the rendered chart", before != page.locator(".line-chart").inner_html())
    page.locator('[name="explorer-key"]').select_option("Voltage (V)")
    check("Telemetry selector changes the chart", "Voltage (V)" in page.locator("#main h2").first.inner_text())
    page.keyboard.press("Control+k")
    page.locator("#global-search").fill("g1-meter-01")
    check("Global search finds devices", "g1-meter-01" in page.locator("#global-results").inner_text())
    page.keyboard.press("Escape")
    page.goto(URL + "#/dashboards")
    page.locator('[name="dashboard-select"]').select_option('Lab energy meter')
    relay = page.locator('[data-toggle="relay"]')
    relay.locator('..').click()
    page.reload()
    check("Simulated relay persists", page.locator('[data-toggle="relay"]').is_checked())
    page.goto(URL + "#/dashboards/editor")
    old = page.locator('[data-widget="0"]').locator("..").inner_text()
    page.locator('[data-widget="0"]').click()
    check("Dashboard widgets can be reordered", old != page.locator('[data-widget="0"]').locator("..").inner_text())
    page.locator('[data-action="save-layout"]').click()
    page.goto(URL + "#/users")
    page.locator('[data-action="add-user"]').click()
    page.locator('#modal [name="name"]').fill("Demo <script> Guest")
    page.locator('#modal [name="email"]').fill("qa-guest@trinergy.example")
    page.get_by_role("button", name="Add user", exact=True).click()
    check("User input is displayed as text", "Demo <script> Guest" in page.locator("tbody").inner_text())
    page.goto(URL + "#/integrations")
    page.locator('[data-action="add-key"]').click()
    page.locator('#modal [name="name"]').fill("meeting-read")
    page.locator('#modal').get_by_role("button", name="Create demo key", exact=True).click()
    check("Demo API key generation", "MOCK-DEMO-" in page.locator("#modal").inner_text())
    page.keyboard.press("Escape")
    # Restore the clean presentation dataset after interaction tests.
    page.evaluate("localStorage.removeItem('trinergy-platform-v1')")
    page.goto(URL + "#/assets/devices")
    page.reload()
    page.screenshot(path=str(OUT / "devices-desktop.png"), full_page=True)
    page.goto(URL + "#/dashboards")
    page.screenshot(path=str(OUT / "dashboard-desktop.png"), full_page=True)
    page.set_viewport_size({"width":390,"height":844})
    for route in ["overview"] + routes + ["projects/new", "assets/devices/new", "dashboards/editor"]:
        page.goto(URL + "#/" + route)
        if route == 'profile':
            expect(page.locator('h1')).to_have_text('My profile')
        else:
            expect(page.locator('#sidebar .nav-link.active')).to_have_attribute('href', '#/' + route.split('/')[0])
        page.wait_for_selector("h1")
        check("Mobile has no page overflow: " + route, page.evaluate("document.documentElement.scrollWidth <= innerWidth"))
    page.goto(URL + "#/overview")
    page.locator('#mobile-toggle').click()
    check("Mobile navigation opens", "nav-open" in page.locator("body").get_attribute("class"))
    page.locator('#sidebar a[href="#/assets"]').click()
    expect(page.locator('h1')).to_have_text('Assets')
    expect(page.locator('body')).not_to_have_class('nav-open')
    check("Mobile navigation routes and closes", page.locator("h1").inner_text() == "Assets" and "nav-open" not in page.locator("body").get_attribute("class"))
    page.goto(URL + "#/overview")
    page.screenshot(path=str(OUT / "overview-mobile.png"), full_page=True)
    check("No external network requests", not remote)
    check("No browser JavaScript errors", not errors)
    # Verify actual browser offline mode, not just the absence of remote calls.
    context.set_offline(True)
    page.reload()
    check("Demo renders in browser offline mode", "smarter campus" in page.locator("h1").inner_text())
    browser.close()

(OUT / "verification.json").write_text(json.dumps({"passed":len(checks),"checks":checks,"javascriptErrors":errors,"remoteRequests":remote},indent=2),encoding="utf-8")
print(json.dumps({"passed":len(checks),"javascriptErrors":errors,"remoteRequests":remote,"screenshots":str(OUT)},indent=2))

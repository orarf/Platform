"""Rebuild the reference-derived demo data without executing captured scripts."""
import json
import re
from html.parser import HTMLParser
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT.parent / "source"


class Tables(HTMLParser):
    def __init__(self):
        super().__init__()
        self.tables, self.table, self.row, self.cell = [], None, None, None

    def handle_starttag(self, tag, attrs):
        if tag == "table":
            self.table = []
        if tag == "tr":
            self.row = []
        if tag in ("td", "th"):
            self.cell = []

    def handle_data(self, data):
        if self.cell is not None and data.strip():
            self.cell.append(data.strip())

    def handle_endtag(self, tag):
        if tag in ("td", "th") and self.cell is not None:
            if self.row is not None:
                self.row.append(" ".join(self.cell))
            self.cell = None
        if tag == "tr" and self.row and self.table is not None:
            self.table.append(self.row)
            self.row = None
        if tag == "table" and self.table:
            self.tables.append(self.table)
            self.table = None


def rows(name):
    parser = Tables()
    parser.feed((SOURCE / (name + ".html")).read_text(encoding="utf-8"))
    return parser.tables[0][1:]


devices = []
for i, r in enumerate(rows("device")):
    if len(r) != 6:
        continue
    name = r[0].split(" ")[0]
    devices.append(dict(id=f"dev-{i+1:02}", name=name, profile=r[1], status="Inactive" if "Inactive" in r[2] else "Active", power=float(re.sub(r"[^\d.]", "", r[3])) if "no data" not in r[3] else None, seen=r[4][:16], project=r[5], protocol="HTTPS" if "HTTP" in r[1] else "MQTT", group="Group " + name[1]))

alarms = []
for i, r in enumerate(rows("alarms")):
    if len(r) != 5:
        continue
    alarms.append(dict(id=f"al-{i+1:02}", raised=r[0], device=r[1], type=r[2], severity=r[3].split()[-1], status=r[4].split()[-1], comments=[]))

users = []
for i, r in enumerate(rows("user groups")):
    if len(r) != 6:
        continue
    email = re.search(r"[\w.-]+@[\w.-]+", r[0])
    name = r[0][:email.start()].replace(" You", "").strip() if email else r[0].split(" block")[0]
    users.append(dict(id=f"u-{i+1:02}", name=name, email=email.group() if email else "demo@trinergy.example", role=r[1].split()[0], group=r[2].replace(" arrow_drop_down", ""), status="Suspended" if "Suspended" in r[3] else "Active", login=r[4][:16]))

audit = []
for i, r in enumerate(rows("Auditlog")):
    if len(r) != 5:
        continue
    audit.append(dict(time=r[0], user=r[1], action=r[2], target=r[3], result="Failed" if "Failed" in r[4] else "OK"))

projects = [
    ("Lab energy meter", "Group 1", "Single-phase Smart Meter", "bolt", "Energy overview, group 1"),
    ("3-phase motor and signals", "Group 2", "Motor & 3-phase monitoring", "cpu", "Motor and 3-phase, group 2"),
    ("Single-phase meter dashboard", "Group 2", "Single-phase Smart Meter", "gauge", "Single-phase meter, group 2"),
    ("Advanced energy and motor system", "Group 3", "Motor & 3-phase monitoring", "layers", "Energy system, group 3"),
    ("Greenhouse smart farm", "Group 4", "Smart Farm", "leaf", "Greenhouse conditions, group 4"),
    ("Building environment", "Group 3", "Environment monitoring", "building", "Building environment"),
    ("Environment monitoring", "Group 5", "Environment monitoring", "thermometer", "Environment overview"),
    ("IoT Air: campus PM2.5 monitoring", "Group 6", "Air quality", "wind", "Air quality, campus"),
    ("Lab", "All groups", "Campus overview", "grid", "Lab overview"),
]
projects = [dict(id=f"p{i+1:02}", name=p[0], group=p[1], template=p[2], icon=p[3], dashboard=p[4], description="Connected learning with real-world IoT. Monitor, explore and learn together.", status="Active") for i, p in enumerate(projects)]

# Additional devices complete the captured 35-device count. Values on these
# rows are illustrative; the first 15 records above preserve captured readings.
extra_names = ["g3-lwm2m-02", "g3-meter-a", "g3-motor-01", "g3-gateway", "g4-farm-01", "g4-farm-02", "g4-farm-03", "g4-pump-01", "g5-env-01", "g5-env-02", "g5-env-03", "g5-coap-01", "g5-snmp-01", "g6-air-library", "g6-air-canteen", "g6-air-workshop", "g6-air-carpark", "g6-air-rooftop", "g6-pump-01", "g3-meter-b", "g3-env-03"]
inactive = {"g3-lwm2m-02", "g3-motor-01", "g4-farm-03", "g5-env-03"}
for n, name in enumerate(extra_names):
    if any(d["name"] == name for d in devices):
        continue
    group = int(name[1])
    kind = "Environment sensor (HTTP)" if group >= 4 else "ESP32 3-phase + motor meter"
    project = projects[{3:3,4:4,5:6,6:7}[group]]["name"]
    devices.append(dict(id=f"dev-{len(devices)+1:02}", name=name, profile=kind, status="Inactive" if name in inactive else "Active", power=None if name in inactive else round(2.5+n*.17 if group >= 4 else 800+n*35.1, 1), seen="2026-10-16 09:00" if name in inactive else "2026-10-16 12:00", project=project, protocol="HTTPS" if group >= 4 else "MQTT", group=f"Group {group}"))

data = dict(devices=devices, alarms=alarms, users=users, projects=projects, audit=audit, capturedAt="2026-10-16 12:00", schema=1)
(ROOT / "assets" / "data.js").write_text("// Reference-derived seed data. See README.md for provenance.\nwindow.DEMO_SEED = " + json.dumps(data, ensure_ascii=False, indent=2) + ";\n", encoding="utf-8")
print(f"Wrote {len(devices)} devices, {len(alarms)} alarms, {len(users)} users, {len(projects)} projects.")

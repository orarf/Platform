# Trinergy IoT Platform — local design demo

An interactive redesign of the website captured in `../source`, built with HTML, **Tailwind CSS 3.4.17**, custom CSS and plain JavaScript. The Google Workspace / Gmail-inspired theme uses a light blue-gray shell, rounded blue navigation, prominent search, 14 px table text, and familiar controls. Compact density is the default: a narrower sidebar, shorter headers and cards, smaller gaps, and tighter table rows show more information in the same screen area. All runtime assets are included locally. The captured files are preserved.

## Open for your meeting

Double-click **`OPEN_DEMO.cmd`** or **`index.html`**. Use a current version of Chrome or Edge. No installation, internet, login or build step is required.

Alternatively, open PowerShell in this folder and run:

```powershell
python serve.py
```

This opens `http://127.0.0.1:8080` and serves only on your own computer. Press Ctrl+C to stop. File mode and HTTP mode have separate browser storage, so use the same method throughout your meeting.

## Suggested five-minute walkthrough

1. **Home:** browse public projects, featured dashboards and the carousel.
2. **Projects → Create project:** choose a template, group and members.
3. **Assets → Asset hierarchy:** select a building, room or group, then open one of its active devices. Click **Edit** in Device properties before changing settings. Use **All devices → Add device** to register another device with a profile and asset group.
4. **Projects > Dashboard:** select a dashboard, choose linked device data for widgets, and reorder them.
5. **Alarms:** open an alarm, acknowledge it and add a note. See the action in **Audit log**.
6. **Rule chains:** run sample JSON above and below the voltage threshold to illustrate both paths.

Also included: asset hierarchy, data explorer, analytics service previews, notification rules, users and groups, permission matrix, API key previews, profile and system settings. Search the workspace with **Ctrl+K** (Cmd+K on macOS).

## Administration Theme

Open **Administration → Theme** (`#/theme`; `#/administration/theme` redirects there). Set the browser tab name and upload a local logo (PNG, JPEG, WebP or GIF, up to 300 KB), and customize the primary/action color, workspace background, menu/top-bar background, content/card background and text color. Four presets provide Google blue, Forest green, Soft indigo and Warm graphite palettes. Primary-button text adjusts for contrast, and a text-contrast indicator helps assess readability; device status colors retain their meaning.

Choose Arial, Segoe UI, Tahoma, Verdana or the system font and an interface text size from 13–16 px. Fonts use those installed on the computer and need no network connection. **Menu sequence** has arrow controls to reorder sections and items within each section; the account profile remains in the sidebar footer.

Changes preview immediately across the interface. **Save changes** persists them in this browser and adds an Audit log entry. **Cancel** or leaving the Theme page restores the saved settings. **Restore defaults** previews the original theme and sequence; save to keep that reset. Older saved menu orders automatically include newly added pages. These are local demo settings, with the same illustrative administration permissions as the rest of the mockup.

## Home and public projects

Home (`#/home`) is arranged as an image carousel, workspace News, a public-project grid and a footer. Existing `#/overview` bookmarks redirect to Home. The carousel shows two included clean-energy photographs until a custom slide is added. Photo credits and license links are in `THIRD_PARTY_NOTICES.md`. News lists up to six recent workspace announcements, separate from project posts. The initial announcements are labeled as samples and include illustrative clean-energy and connected-lab stories with locally included photos. Existing untouched placeholder announcements are replaced once; user-created and edited news is retained.

Use the **Home settings** gear > **News** on Home to create an announcement with a title and subtitle. Creating it opens the full article editor in a new tab, using the same visual and Markdown editor as project posts. Use **Open editor** in News management to return to it, or delete an announcement there. In the article editor, use **Thumbnail** to upload, replace or remove the image shown in the Home news list and article header (PNG, JPEG, WebP or GIF, up to 400 KB). Open a news title or **Read news** to read the article in a new browser tab; **Edit article** edits it there. News is stored in this browser and is independent of project updates. Old plain-text news remains readable and can be edited.

Use **Settings → Footer** on Home to change its title, description, information and up to three links. Leave the footer title blank to use the system name from Theme. Changes are saved in the browser.

Home is the local landing page and displays public project cards. Use **Settings → Carousel** to add, edit, reorder or remove up to 10 image slides with optional links to public projects. Use **Settings → Featured dashboard** to select a public project dashboard to show above the cards. In a project's **Project settings** dialog, check **Public project** to include it in Home and enable its visitor view. Choose which of the Information, Dashboard, Alarms, Gallery and Files tabs visitors can open. Existing public projects initially show all five; at least one must be selected when publishing. Devices is shown as unavailable for public viewing because device details can contain access tokens. Clear the checkbox to remove it from Home. Project contents are saved in this browser.

This is an offline demo without login, a shared backend or server-side access control. Public links and publication settings only work in the same browser storage; they do not publish data to other users or protect private data.

## Project profiles and board

The included sample projects use clean-energy and electronics photographs for their header and profile images when no image or header color has been saved. Images uploaded in **Project settings** take precedence, and the remove-image controls remove the sample images as well. The photos are included locally; see `THIRD_PARTY_NOTICES.md` for credits.

Open a project card to see its profile and rating, followed by Information, Dashboard, Devices, Alarms, Gallery and Files tabs. Project alarms are limited to linked devices; Active means not acknowledged, Pending means acknowledged but not cleared, and Critical counts uncleared critical alarms. Information includes the project details and owner updates. Owners can reorder the boxes using their up and down controls. Owners can add gallery images and project files up to 400 KB each through an upload dialog with a title (up to 50 characters), description (up to 200 characters) and date; files are saved in browser storage and can be downloaded from the Files tab. Projects created in this browser belong to the local profile and can be edited from their project page. Owners can customize the project header with a background color or image and upload a project profile image (each image up to 400 KB), change the description, edit the About section with rich text, and publish, edit or delete multiple board updates with their own topics using the locally bundled Summernote Lite editor in modal dialogs. Switch between visual and Markdown modes when editing. Its toolbar supports headings, text formatting, colors, lists, alignment, links, inline image uploads, tables, undo and redo. Insert PNG, JPEG, WebP or GIF images up to 400 KB each with the picture button; images are stored in browser storage with the text. The public project view is read-only: visitors can see existing comments, likes and ratings. Likes and ratings are recorded for the single local profile in this browser. Images also appear on project cards. Sample projects without recorded owners belong to the local demo profile, so they have the same editing controls as p01. Visit counts and profile changes are stored in this browser.

Owner controls are a local demo convention; there is no authenticated account or server-side authorization.

## Archive projects

In **Project settings**, choose **Archive project** and enter the confirmation code. The archived project is hidden from the normal project list and Home, while its devices, device settings and project rule chain remain in place. Existing project content is available read-only through its saved link. Restore it under **Administration > System settings > Archive > Projects**. A project that was public becomes visible on Home again when restored.

## Project rule chains

**System settings → Analytics** contains a configurable, enabled/disabled Energy anomaly demo service. Its endpoint is illustrative and is never contacted. In a project's **Rule chain** tab, create and activate a chain, choose the enabled service in **Analytics node**, and save it. The device must be linked to the project and have a Primary rule chain. Publishing numeric `voltage_V` as demo telemetry then records a local Normal/Anomaly result using the service threshold. The project dashboard's **Add analytics widget** displays the latest saved result for a chosen linked device and service. Disabling the service stops new results; the widget retains and labels its last result. The standard sample-message test previews the rule chain's voltage path and does not generate analytics results. No analytics request is sent to the endpoint.

Each project has a **Rule chain** tab where its owner can create one project rule chain, configure its sample voltage threshold, and activate or deactivate it. New project rule chains start inactive. **Assets management > Shared rule chains** lists chains available as a device Primary. After the Primary runs once, each active rule chain belonging to a linked project receives its own copy of the output; one project branch failing does not block the others. Unlinking a device stops that project branch without changing its Primary or other project links. Archiving a project retains its rule chain and its activation state. Execution is a local simulation, not a backend rule engine.

## Project dashboards

On a project dashboard, **Add example widgets** adds eight local examples based on the saved `source/dashboard editor.html` reference: a digital voltage gauge, relay control, analogue power gauge, energy counter, current-values table, active alarms, and voltage and power trend charts. Existing widgets are retained; repeating the action does not duplicate the examples. The examples use a linked device, favoring `g1-meter-01` when available. Gauge scales are illustrative, the energy card shows the latest value, and the relay uses a simulated RPC. Adding and editing widgets remains browser-local.

Each project can contain multiple dashboards. Open the project's Dashboard tab to select one, add another as the owner, set the selected dashboard as the default, or choose which dashboards appear above Project detail on the Information tab. Each dashboard has its own Information tab visibility checkbox. If Information is public, checked dashboards appear there even when the Dashboard tab is not public. The default opens when returning to the project or opening its dashboard without a specific dashboard ID. Owners can add, edit, remove and reorder widgets on each dashboard. Choose a linked project device, telemetry or attribute key, and either a latest value or numeric telemetry trend. Widgets read the current local demo device data; they show an unavailable message if the device is later unlinked. Each dashboard keeps its own widget configuration in this browser. Seeded telemetry is illustrative, and no backend is connected.

## Device profiles, projects and activation

On **Assets → Device profiles & OTA**, profile settings are grouped into **Profile details**, **Device data policy** and **Firmware settings**, followed by assigned devices and firmware updates. Long device lists scroll within their panel; the package reference appears with the uploaded firmware package.

**Assets → OTA update** lists profiles for shared device configuration. Profiles no longer have a separate sidebar menu. Open a profile to see its devices, default reporting interval, target firmware version, OTA package reference, update channel and required-key policy. Settings start read-only. Click **Edit profile**, review the changes and confirm **Save profile**.

Upload a non-empty **.bin** file up to **32 MB** in a profile's firmware panel. Its actual bytes are saved in browser IndexedDB; the filename, size, SHA-256 checksum and upload time appear in the package reference. Uploading replaces the profile's selected package; existing jobs keep their package metadata snapshot. Files stay on this computer.

Use **Start OTA update** or select **Schedule update**, choose a future Bangkok date/time, then review and confirm. Jobs record their creator, created time, package, target version and per-device results. In this **local simulation**, active online devices receive a mock `firmwareVersion` attribute update; offline devices are deferred; inactive devices are excluded. No physical firmware is sent. **Preview OTA targets** shows the same eligibility rules.

Schedules are saved in UTC from the selected **Bangkok (UTC+7)** time. They run while this demo is open (checked every 15 seconds); overdue schedules run when reopened. Scheduled jobs can be cancelled. Deferred devices are not retried automatically. This local page does not run background jobs after it is closed. Browser storage is specific to the browser and opening method; a workspace JSON export includes package metadata and jobs, but not BIN bytes.

Devices have a **Profile**, not an owning Project. A project can link to any device, and one device can be linked to multiple projects. Open a project and click **Link devices** to select devices by name or add devices from Asset hierarchy groups. Group selection includes child groups and inactive devices while retaining existing links; review additions and removals before confirming. Removing a link from one project preserves links from other projects and keeps the device's profile and data.

The device selector is labeled **OTA Profile**. In **OTA update → a profile → Devices in this profile**, use **Add devices** to select individual devices by name or select Asset hierarchy groups, then review their current profiles and confirm the assignment. A group includes its child groups and inactive devices; overlapping groups do not duplicate devices. A device has one OTA Profile; assigning it elsewhere moves it from its previous profile. **Remove** requires confirmation and sets the device's field to **No OTA profile**. The device, asset group, rule chain, readings and token are preserved. Assignments can also be changed from Device properties, and both views update together.

Scheduled jobs retain their original target list. Devices removed or moved out of the job's profile are excluded at execution; newly assigned devices require a new update job.

- **Active / Inactive** is an operator-controlled setting. Inactive devices are hidden from asset hierarchy tables and tree leaves and excluded from demo control and OTA targets. They remain in **Assets → All devices**, where the Inactive filter lets you find and reactivate them.
- **Online / Offline** is the separate connection state of an active device. An active device may be offline. Newly added devices are active and offline, with no response recorded yet.
- **Last response** appears near the top of Device properties. Successful simulated responses and device-publish previews refresh it. The duplicate Connection lifecycle tab has been removed.
- Device details use one top tab row: **Device properties**, **Telemetry**, **Client attributes**, **Shared attributes**, **Logs**, **Alarms**. The default Property tab contains Description and Installation / maintenance notes alongside device settings. Click **Edit**, make changes, and use **Save properties** or **Cancel**. Saving returns the form to read-only mode. Deactivation requires confirmation.
- The Property tab selects one shared **Primary rule chain**. Active rule chains of linked projects run automatically after the Primary, on separate copies of its output. With no Primary selected, project rule chains do not run. Local telemetry and client-attribute publishing records the stages and project identities in device Logs and can create simulated local alarms with their rule-chain and project origin; no backend processing or notification occurs. Existing secondary assignments activate the corresponding project rule chain during migration, so it applies to every linked device with a Primary, not only devices previously assigned that secondary chain.
- Token reset is enabled only while properties are in Edit mode and has its own confirmation. Merely revealing or copying a token does not change it.

## Archive unused devices

From **Assets management > Devices > All devices**, open a device and use **Archive** at the bottom of its **Device properties** tab and enter the displayed random confirmation code to remove it from the normal device list. Use **Administration > System settings > Archive** or the **Archived** filter to inspect or restore it. Archived devices retain their unique ID, previous active setting, project links, OTA profile, asset assignment, data, alarms and history. Existing projects retain read-only access to archived devices, which cannot be assigned to new projects. Archived devices are excluded from simulated controls and OTA execution. The demo token is revoked on archive and a new demo token is generated on restore. Restored devices retain their previous active setting and start offline until a new response is recorded. Existing scheduled OTA targets remain snapshots; if a device is restored before a job executes, normal eligibility applies again.

This local demo has no authenticated admin roles or backend: archiving does not revoke a real token or disconnect physical hardware. A production system needs server-side authorization and credential revocation.

## Asset and device management

**Assets management** groups Devices, Shared rule chains, All device alarms and Notification channels in the sidebar. The **Asset hierarchy** and **All devices** sections are inside Devices. Old `#/devices`, `#/devices/new` and `#/devices/{id}` bookmarks redirect to their new locations.

- **Three group levels:** Building → Room → Group. Devices are leaves within those groups and do not count as an additional group level. Groups may contain devices directly as well as child groups.
- **Create, update and delete:** create a top-level asset or add a child group, edit its name and description, or move it to a valid parent. Moves that create cycles or exceed three levels are rejected. Sibling names must be unique.
- **Device assignment:** select a group and use **Assign devices**, choose an asset during device setup, or change the asset in a device's properties. Parent views include devices in their descendants.
- **Group deletion:** the confirmation shows affected group and device counts. The group and its descendants are removed; their devices move to **Unassigned**, preserving their properties, tokens, telemetry, attributes and logs.
- **Existing browser data:** the first load adds asset assignments and device metadata to an existing v1 workspace without resetting its saved edits.

Open a device from the tree, the group's device table, or All devices. Online, Offline, Active and Inactive counts summarize the selected group, including descendants. Online + Offline counts active devices; inactive devices are counted separately. Create top-level groups only from the hierarchy panel plus button.

Properties and data tables each use the full available width of the selected top tab. Property drafts survive switching between these tabs; Cancel discards them, and leaving the device page locks editing.

| Area | Local demo behavior |
| --- | --- |
| Properties | Read-only until Edit is clicked. Save device name, label, tags, profile, asset group, Active setting, description and maintenance notes. Every device has a unique, stable ID. Project links, dashboard widgets, OTA targets, alarms and the Data Explorer selection use this ID, so renaming does not change their device association. Existing name-only alarms are matched to an ID only when the device name is unambiguous. |
| Access token | Mask, reveal or copy the per-device `MOCK-` token. Edit mode and explicit confirmation are required to reset it. |
| Telemetry | Current key/value/type/update timestamp table only. Search by key, value or type, filter the value type, and use Edit table to publish sample values or remove an optional key. The historical time-series view has been removed. Existing stored history is preserved during migration. |
| Client attributes | Searchable current device-reported key/value state. Edit table enables key updates and sample JSON publishing; republishing a key overwrites its value and timestamp. |
| Shared attributes | Searchable platform-managed configuration with timestamps and a changed-key subscription preview. Updates require Edit table. |
| Last response | Visible in device details alongside the independent connection state; no separate Connection lifecycle table. |
| Logs | Creation events, actor and created time; device/profile configuration changes, token resets, key edits/deletions, asset assignment changes, BIN uploads and OTA jobs. RPC request IDs, source, parameters, responses, times, status and duration appear in the same table. Offline RPCs produce simulated timeouts. Sample creation events are explicitly illustrative. |

Every device data table (**Telemetry, Client attributes, Shared attributes, Logs, Alarms**) has a consistent search, type/activity/status selector, From/To date range in Bangkok time, sort order and Clear filters button. Current-value date filters use each key's latest update time.

All three key tables start read-only. **Edit table** enables write controls, and **Done editing** locks them again. Required keys are defined by the device's profile and cannot be deleted. Deleting an optional key is a high-impact action: the confirmation requires typing the exact key name. This rule is checked by the handler as well as by the visible controls. Telemetry deletion removes that key's saved readings from the local demo; attribute deletion removes its current key/value entry.

The MQTT topics are **illustrative ThingsBoard-style examples**, based on the primary [attribute API documentation](https://thingsboard.io/docs/reference/mqtt-api/attributes/) and [RPC API documentation](https://thingsboard.io/docs/reference/mqtt-api/rpc/). No MQTT broker is connected, and these examples do not establish a backend configuration for the originally captured server. Shared subscription previews show local changes; they do not prove delivery to a device.

## Demo behavior

**System settings → Notifications → Manage notification integrations** configures the sample Email, LINE, SMS and Webhook channels. Each channel has its own JSON configuration and enabled switch. Configuration must be a non-empty JSON object before the channel can be enabled. These settings are local examples; do not enter real credentials. Previous demo notification rules are retained in stored workspace data.

- Data changes are stored in this browser's `localStorage` (BIN bytes in IndexedDB) when available. Nothing is sent to the captured server.
- The relay, notification, API and analytics controls are local simulations. They do not operate physical devices, authenticate users, send messages or call external services.
- CSV exports work locally. Device, alarm and audit exports follow the current page filters. Readings exported from Data explorer are illustrative samples.
- **System settings → Demo data → Reset demo data** restores the initial records. Export a workspace JSON snapshot there if you want to retain your edits. Import is not provided.
- The language preference is stored; demo text is English. The roles screen illustrates permissions without enforcing access restrictions.
- Rule node selection and the voltage threshold work. The diagram topology is a visual example. Dashboard layout editing reorders the three summary widgets; charts use deterministic sample curves.

## Reference and data provenance

The design retains the captured **Trinergy IoT Platform** name, educational setting, EE-301 course, groups, project names, device profiles and main navigation structure. It is a new design, not a pixel-for-pixel recovery of the original application.

- Several differently named captures (`Overview.html`, `Project.html`, `create peoject.html`) actually show the same create-project form. Overview and project-list layouts were designed from the surrounding reference content.
- The first 15 device rows, 15 alarm rows, 15 visible users and audit records come from the saved HTML tables. Captured pagination describes more users and alarms than are present in those tables; the demo displays the available records.
- Additional device rows and readings are illustrative additions to complete a **35-device, 29-online** workspace. All seeded devices start active; six are offline. Chart curves, project membership previews and setup credentials are illustrative.
- The sample clock is **16 October 2026, 12:00, Asia/Bangkok**. New audit actions use the current Bangkok time and are clearly local demo actions.
- `tools/extract_source.py` rebuilds `assets/data.js` by parsing the captures as inert HTML. It does not run their scripts.

## Files and editing

```text
index.html              Local entry page
assets/app.js           Routes, UI rendering and demo interactions
assets/data.js          Reference-derived initial data
assets/styles.css       Base layout and component styles
assets/google-theme.css Google-inspired colors, typography and proportions
assets/compact.css      Compact spacing and information density
assets/layout-refinements.css Shared responsive page and section layout
assets/asset-workspace.js  Asset CRUD, device metadata and MQTT table interactions
assets/asset-workspace.css Compact tree and device data workspace
assets/device-profiles.js Profile configuration, activity recording and project links
assets/profile-membership.js OTA device assignment, transfer and removal
assets/ota-update.js     Local BIN storage, immediate/scheduled OTA simulations and jobs
assets/device-detail.js Guarded device properties and current key/value tables
assets/device-controls.css Profile and device control layouts
assets/theme-settings.js Local theme preview, saved colors/fonts and navigation order
assets/theme-settings.css Appearance overrides and Theme page layout
assets/tailwind.css     Compiled Tailwind CSS, included for offline use
tailwind.input.css      Tailwind source directives
tailwind.config.js      Utility scanning configuration
build-css.ps1           Optional CSS rebuild helper
preview/                Desktop/mobile screenshots and verification result
tools/                  Data extraction and browser verification scripts
```

HTML, JS and custom CSS can be edited directly. If you introduce new Tailwind utility classes, rebuild the included stylesheet using the [official Tailwind standalone CLI](https://tailwindcss.com/blog/standalone-cli), version 3.4.17:

```powershell
.\build-css.ps1 -TailwindExe C:\path\to\tailwindcss-windows-x64.exe
```

The compiler is an editing tool only; it is unnecessary for opening or presenting the demo. Tailwind CSS is MIT-licensed; see `THIRD_PARTY_NOTICES.md`.

## Verification

The Python Playwright/Chrome suites cover page behavior and offline operation (`tools/verify_demo.py`), asset migration and three-level hierarchy management (`tools/verify_assets.py`), profile configuration, independent activation/connection state, project links, edit locks, current-value searches, protected keys and confirmed deletion (`tools/verify_device_controls.py`), universal health counts, common filters, attributed activity logs, BIN bytes/checksums, immediate results, Bangkok schedules, cancellation and overdue execution (`tools/verify_ota_logs.py`), and the top tab layout, Rule chain assignment, synchronized OTA membership, transfers, removal, unassigned persistence and scheduled target exclusions (`tools/verify_device_membership.py`). Their optional dependencies are not required for presenting. Screenshots and final verification results are in `preview/`.

`tools/verify_theme.py` checks live color/font previews, section/menu ordering, save/cancel/reset, reload persistence, contrast behavior, safe migration of saved settings and offline/mobile use.

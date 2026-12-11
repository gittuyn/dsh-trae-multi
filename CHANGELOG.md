# Changelog

Every release, newest first. Versions follow the plugin's own `package.json`; the
repository tags are `v<version>`.

## v0.13.4 — keep seeded device ids in the 1... range and flag fallback UUID devices

- **Fixed:** `generateUniqueDeviceId()` now generates 16-digit numeric ids in
  the `1...` range (`1000000000000000`–`1999999999999999`), matching real Trae
  CN device ids (`1494...`, `1773...`, `1893...`). Live measurements showed
  high-leading-digit seeded ids (`5925...`, `7693...`) and fallback UUID device
  ids persistently receiving `4011` on `llm_utils_chat`.
- **Improved:** accounts whose resolved `deviceId` is a fallback UUID (e.g.
  from a default `Trae CN` directory with ambiguous device entries) are now
  flagged with an **Invalid device id** badge and a one-click **Re-login
  isolated** action, and retiring a superseded mirror after isolated re-login
  now also cleans up invalid-device and explicitly re-logged-in mirrors inside
  `$DSH_HOME/trae-multi/profiles/`.

## v0.13.3 — cool down rate-limited accounts (429 / 4011) in automatic mode

- **Fixed:** `RotatingClient` now includes `soft_rate` (HTTP 429 / Trae `4011`,
  `3004`, `4017`) in the 60-second account cooldown set, and in automatic mode a
  cooling primary account now genuinely yields to healthy accounts instead of
  being hit first on every turn (explicitly pinned accounts still keep priority).
- **Improved:** manual `/test` probes that return `429` / `401` / `402` / `403`
  now immediately place that account into cooldown (and a passing probe clears
  cooldown immediately); the settings UI no longer suggests **Re-login isolated**
  for a pure `HTTP 429` (`soft_rate`) rate limit so users are not nudged into
  unnecessary re-logins.

## v0.13.2 — prevent EPIPE crash in spawned Trae CN main process

- **Fixed:** `launchIsolatedLogin()` piped `stderr` during the 800 ms startup
  probe and then destroyed the read end, causing Trae CN's Electron main process
  to throw `Error: EPIPE: broken pipe, write` when emitting startup
  `DeprecationWarning` lines. Spawned Trae CN processes now use `stdio: "ignore"`
  (`NUL` / `/dev/null`) while keeping the 800 ms immediate-exit health check.

## v0.13.1 — strip Electron host env vars when launching Trae CN

- **Fixed:** clicking **Sign in new account** or **Re-login isolated** failed to
  open a Trae CN window when launched from DeepSeek Harness's Electron host
  because `Trae CN.exe` inherited `ELECTRON_RUN_AS_NODE=1` (exiting immediately
  with `code 9: bad option: --user-data-dir=...`). `sanitizedTraeLaunchEnv()`
  now strips `ELECTRON_*`, `VSCODE_*`, `NODE_OPTIONS`, `NODE_PATH` and
  `CHROME_CRASHPAD_PIPE_NAME`, passes `--new-window`, adds a Windows uninstall
  registry fallback for custom Trae CN install paths, and waits 800 ms so any
  immediate launch failure surfaces with its exit code and stderr instead of
  silently reporting success.

## v0.13.0 — one-click isolated-device login and same-device conflict detection

- **Added: one-click isolated-device login / re-login.** Clicking **Sign in new
  account** (or **Re-login isolated** on a conflicted/failed account row) now
  creates a brand-new profile under `$DSH_HOME/trae-multi/profiles/`, pre-seeds
  `User/globalStorage/storage.json` with a fresh, non-colliding 16-digit
  `device_id`, and launches the local Trae CN desktop client with
  `--user-data-dir=<new profile>` automatically (no manual PowerShell required).
  Once sign-in finishes, a fast watcher imports the account within seconds,
  clears stale failures, refreshes credits, and removes any obsolete colliding
  mirror inside the plugin's profile root. Added optional `traeExecutable`
  plugin config for custom install locations.
- **Added: same-device conflict detection.** When two or more accounts share the
  same `deviceId` (which causes Trae CN to revoke the older session with `401
  code 1001`), the settings page now surfaces a top-level conflict banner and a
  per-row **Shared device** badge naming the colliding sibling account(s), along
  with a one-click **Re-login isolated** action.
- **Fixed:** fallback `deviceIdentity()` now includes `platform: process.platform`
  so `x-device-type` is never serialized as `undefined`.

## v0.12.2 — per-account test probes work with the default single picker entry

- **Fixed:** clicking **Test** or **Test all** failed with `HTTP 0 · trae shim
  has no route named trae-cn-<short>` under the default config (`perAccount:
  false, aggregate: true`), and then marked every account in the pool as failed.
  `planProviderRoutes()` now separates loopback shim routes from Host
  model-picker providers: every account stays mounted on the local shim so
  per-account probes always reach that exact account, while the model picker
  still shows only the single `Trae CN` aggregate entry unless `perAccount` is
  enabled.
- **Fixed:** `/plugins/dsh-trae-multi/test` now records `result.error` when a
  probe throws before receiving an HTTP response (instead of a bare `HTTP 0`),
  and `RotatingClient` clears any stale failure badge for an account as soon as
  it successfully serves a real chat request.

## v0.12.1 — green CI and prebuilt release tarball

- **Fixed:** `.github/check-manifest.mjs` treated negation patterns in
  `package.json`'s `files[]` (such as `!lib/*.bak-*`) as literal paths on disk,
  causing the `verify` CI workflow to fail on `v0.12.0`. Negation entries are now
  skipped during existence checks.
- **Release packaging:** GitHub Releases now ship a version-free prebuilt
  `dsh-trae-multi.tgz` archive alongside the tag so `dsh-market` can install and
  track updates directly from releases.

## v0.12.0 — standalone bundle, model options, and refresh-first dedup

- **Fixed: duplicate logins were settled by the wrong signal.** When one account
  was signed in on several copies (the client install plus the plugin's mirror),
  the copy with the longest access-token expiry won. Measured on a real machine,
  that rule kept the *only* copy that could not refresh itself: the client
  install, whose `storage.json` names three device entries, so the identity
  reader fell back to `telemetry.devDeviceId` (a UUID upstream never saw) and
  found no device keypair to sign a refresh proof with. The pool therefore ran on
  a login with 4.8 days of runway and no way back, while two clean mirrors with
  3.3 days of access token and ~170 days of refreshable life were discarded as
  duplicates. Selection is now ordered by what actually keeps a login alive: **can
  it refresh itself** (does the storage carry the device keypair), then **is its
  device identity unambiguous**, and only then the longer expiry. A shorter-lived
  token can now displace a longer-lived one — deliberately, because a token that
  outlives its own refreshability is a liability, not an asset.
- **Fixed:** `insideMirror` compared `dir` against `mirrorRoot()` with a raw
  `startsWith`, but the scan yields `C:/` paths while `mirrorRoot()` is built with
  `join()` and carries backslashes on Windows. Every mirror directory was
  therefore treated as an outside source and re-mirrored into itself on each
  pass. Paths are now compared with folded separators and case.
- **Changed:** the skip reasons for duplicate logins now name the winning copy's
  refreshability and identity quality instead of "lives longer".
- **Model options:** per-model reasoning-effort and context-window selectors on the
  Models tab. Choices are validated against capabilities advertised by Trae's own
  model API, persisted in `.trae-multi-preferences.cn.json`, and sent through the
  adapter on later chat calls. Officially published levels use Trae's wire names
  (`low → light`, `xhigh → extra_high`, etc.).
- **Standalone:** the Trae protocol implementation is now vendored as
  `lib/trae-protocol.js` (pinned to `dsh-connect-trae@4.19.3`, MIT, licence text in
  `lib/TRAE-PROTOCOL-LICENSE.txt`). No other plugin is required; the plugin no
  longer goes inactive after a profile update removes `dsh-connect-trae`.
- **Fixed:** the credits popover in the composer now names the account currently
  paying, with an `auto` / `pinned` tag, and marks that account in the row list.

## v0.11.1 — expiry windows narrowed to 1 day / 3 days

- **Changed:** the credit lookout windows are now **1 day** and **3 days** (they were
  1 day and 7 days). Credits beyond three days are treated as safe and are not
  counted, so automatic selection is no longer influenced by a pack expiring months
  out. The `expiring7d` field is renamed `expiring3d`, and `creditWindows` returns
  `oneDay` / `threeDays`.

## v0.11.0 — one picker entry, a mirror, and an explicit billing account

- **One picker entry.** `perAccount` now defaults to `false`: the picker carries a
  single `Trae CN (N)` provider instead of one entry per account. Per-account
  entries remain available behind `perAccount: true`.
- **Rotation became failover.** Exactly one account serves at a time; if it fails
  with an account-level error the next candidate takes the request, so a dead login
  degrades to "the other account answered".
- **Expiring credits first.** Automatic selection prefers the account with the most
  credits expiring within the window, then the largest balance. A pinned account
  always wins, including while cooling.
- **The plugin owns its logins.** A client login is copied — `storage.json`
  verbatim, device identity included — into `$DSH_HOME/trae-multi/profiles/`, and
  billing reads that copy, so signing in to the client can no longer disturb a live
  request.
- **Manual account choice.** A **Billing account** selector on the settings page,
  persisted in `.trae-multi-account.cn.json`, with `auto` / `pinned` shown on both
  the page and the composer pill.
- **Credits expiring soon** are shown per account, split into the two windows.
- **Fixed:** a stale pin pointing at a deleted account now falls back to automatic
  instead of leaving the provider unable to choose.

## v0.10.3 — tabbed settings page

- **Changed:** the settings page is split into four tabs — Accounts, Models, Scan,
  Paths & import — each with a live count, so the page no longer requires scrolling
  past everything to reach one card.
- **Fixed:** the scan card reported `2/6`, mixing "found accounts" against
  "paths probed". Absent probe paths (the macOS/Linux spellings, probed on every
  platform) are now classified as `absent`, counted separately and struck through;
  the card reports found/present instead.
- **Fixed:** `aria-selected` compared the tab object against the active key, so no
  tab ever announced itself as selected.

## v0.10.2 — account status and reading age in the credit pill

- **Added:** each account row in the credit popover carries a status dot
  (`ready` / `cooling` / `failed` / `unknown`) and the age of its own reading.
- **Added:** the footer names the freshest reading as 最近刷新.
- **Fixed:** a row whose read failed shows the failure rather than a stale balance,
  because a stale number is indistinguishable from a real one at a glance.
- **Fixed:** `elapsedLabel` was defined inside the settings component and was
  unreachable from the pill, which threw at render time.
- **Fixed:** `row.at ?? row.atMs === undefined ? … : …` parsed as
  `(row.at ?? (row.atMs === undefined)) ? … : …` and picked the wrong branch.

## v0.10.1 — strict gate, tighter UI

- **Changed:** the credit pill appears only while the session runs on a model this
  plugin serves. The Host's `modelSelection` projection is authoritative when it
  names a provider; otherwise the composer's own model-button label is matched
  against this plugin's model roster.
- **Changed:** the "open plugin settings" control is a small icon in the panel's
  corner instead of a full-width button, and the panel is narrower.
- **Fixed:** a `useProjection` passed from `inject` shadowed the Host's own hook.
- **Fixed:** the popover portal host was created in an effect, so the render that
  followed the click had nowhere to portal into and the panel never appeared.

## v0.10.0 — credit readout in the composer

- **Added:** a pill in the composer showing the total credits left across all
  accounts, with a popover listing each account, a refresh control, and a control
  that jumps to this plugin's settings page.
- **Added:** `POST /plugins/dsh-trae-multi/credits`, reading
  `TraeUsageClient.snapshot()` per account.

## v0.9.0 — refresh on demand, official-only pickers

- **Added:** **Refresh models** and `POST /models/refresh`, which bypasses the
  in-flight dedupe so pressing it mid-fetch still returns a fresh answer.
- **Changed:** `refreshIntervalMinutes` defaults to `120` (two hours).
- **Changed:** `officialModelsOnly` (default `true`) — only the official built-in
  roster reaches the pickers; `onlyCnModels` is retired.
- **Fixed:** `refreshCatalog` replaced `status.catalog` wholesale and dropped
  `nextRefreshAt`, so the schedule was never shown.
- **Fixed:** the models card reported the size of the on-screen grid as "offered to
  pickers"; it now counts official rows the user left ticked.

## v0.8.0 — model billing corrected against the vendor docs

- **Changed:** the billing taxonomy now follows the vendor's own documents. There is
  no "subscription-only" class: every built-in model spends credits, and membership
  buys discounts, not access. `custom_model_*` rows are third-party models the user
  wired up and cost no Trae credits at all.
- **Added:** per-row credits per million tokens, a member-rate tag, and
  cheapest-first ordering within each group.
- **Fixed:** `discountPercent` was divided by ten, turning `25` (pay 25%) into a
  2.5折 claim.

## v0.7.0 — model tiers and credit cost

- **Added:** rows are grouped by what they are (official / legacy / internal /
  custom), each showing its credit rate, with chips filtering by group.

## v0.6.1 — scan button

- **Added:** **Scan accounts** as the page's primary action, with a report panel
  classifying each directory as newly added, already known, duplicate, or
  unreadable with its reason.

## v0.6.0 — the plugin scans the machine itself

- **Changed:** account discovery no longer imports `dsh-connect-trae`'s account
  file. The plugin scans the local Trae client installations and profile
  directories, recording each account together with the device identity from the
  same directory.
- **Added:** `scanLocalSignins` and `scanRoots`.
- **Fixed:** two spellings of one directory (`/` from the page, `\` from `join`)
  were scanned twice and could produce duplicate rows.

## v0.5.0 — settings page rebuilt

- **Added:** KPI tiles, searchable model list with tier chips, inline delete
  confirmation, one-click "test all accounts", and a status banner for non-ready
  phases.
- **Changed:** the page re-reads state every 15 s, but never during an in-flight
  action and never while the tab is hidden.

## v0.4.1 — first published shape

- One provider per signed-in account plus one rotating provider.
- Settings page: accounts, models, check-in, login directories, credential import.

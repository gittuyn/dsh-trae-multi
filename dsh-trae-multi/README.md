# dsh-trae-multi

Several `trae.cn` accounts serving **at the same time**, using each account's own quota.

This bundle keeps the Trae upstream protocol self-contained and inverts the usual
one-provider-per-region mapping: one provider per signed-in account, each with its own
loopback route and its own upstream client bound to that account's credential.

## What you get in the model picker

- `trae-cn-<id>` — one entry per signed-in trae.cn account (`Trae CN · <name>`).
  Requests on different entries run against different accounts concurrently.
- `trae-multi-cn` — one entry that rotates across every account per request, so a
  single conversation also spreads its calls over all accounts.

The **模型** card on the settings page decides which of the discovered models those
entries offer; the **每日签到** card claims each account's daily reward and reports
what the upstream said.

## Settings

| key | default | meaning |
| --- | --- | --- |
| `perAccount` | `false` | also register one provider per account (off: one Trae CN entry) |
| `aggregate` | `true` | register the single Trae CN provider |
| `refreshIntervalMinutes` | `120` | model catalog auto-refresh interval (two hours) |
| `rescanIntervalSeconds` | `30` | how often the account set is re-checked |
| `scanLocalSignins` | `true` | scan this machine's Trae clients for signed-in accounts |
| `scanRoots` | `[]` | extra directories whose subdirectories each hold a Trae profile |
| `officialModelsOnly` | `true` | offer only the official built-in roster in the pickers |
| `thinkingEfforts` | `{}` | seeded defaults for per-model reasoning levels; live choices persist in `.trae-multi-preferences.cn.json` |
| `contextBudgets` | `{}` | seeded defaults for per-model context windows; live choices persist in `.trae-multi-preferences.cn.json` |
| `onlyCnModels` | `true` | deprecated, superseded by `officialModelsOnly` |
| `profileDirs` | `[]` | extra Trae user-data directories to read logins from (see below) |
| `preferredAccountId` | `""` | account to bill when none is pinned (empty = most expiring credits first) |
| `importFromConnectTrae` | `false` | deprecated no-op, kept so an old config still loads |
| `autoCheckin` | `true` | claim each account's daily check-in reward |
| `checkinIntervalMinutes` | `30` | how often a round looks for accounts still needing today's claim |

This plugin is fully standalone. It scans the machine's Trae clients itself, owns its
account store, and bundles the exact pinned Trae protocol implementation it needs
(`lib/trae-protocol.js`, from `dsh-connect-trae@4.19.3`, MIT). No other plugin needs to
be installed, enabled, or configured for this one to work.

## Account discovery

Every rescan (default 30 s) walks these directories, in this order, deduped by
separator- and case-folded path:

1. the CN client's own per-user directory — `%APPDATA%\Trae CN` (and the
   `trae-cn` spelling, plus the macOS/Linux equivalents);
2. every directory listed in `profileDirs` (Config) or added on the settings page
   (`$DSH_HOME/.trae-multi-profiles.cn.json`);
3. every child of `$DSH_HOME/trae-multi/profiles`, and every subdirectory of each
   root in `scanRoots`.

For each one it reads `User/globalStorage/storage.json`, decrypts the login, and —
when the credential actually parses — reads the **device identity from that same
directory**. Both are written into the pool together: a refresh token is only
exchangeable on the device that minted it, so an account without its matching
identity is useless. `$DSH_HOME/.trae-multi-identity.cn.json` keeps that pairing
across restarts.

The scan is additive and honest about failure. A directory with no `storage.json`,
a login that cannot be decrypted, or a credential for the international service is
listed on the settings page with its exact reason instead of being dropped
silently; an existing account row is never erased because a later read failed.

### The client directory is intake, the mirror is the source of truth

The Trae client keeps exactly ONE live login, and the next sign-in there overwrites
it. So the client directory is treated as **intake only**: a login found there is
copied — `storage.json` verbatim, because it carries the device identity (`iCubeAuthInfo://icube-dc:<id>`
plus the signing keypair) alongside the credential — into

    $DSH_HOME/trae-multi/profiles/<name>-<accountId8>/User/globalStorage/storage.json

and everything afterwards bills from that copy. Copying the credential without the
identity would produce a login that cannot refresh (`401 20403 Token device not
match`), which is why the whole file moves rather than a re-serialised credential.
A mirror can no longer be disturbed by signing in to the client again, and several
accounts coexist because each owns a directory.

Accounts land in `$DSH_HOME/.trae-multi-auth.cn.json`.

## Requirements

No other DSH plugin is required. The only dependencies are DSH platform libraries
(`@deepseek-ai/*`, `@earendil-works/pi-ai`) that the host already provides. The Trae
protocol — encrypted `storage.json` parsing, credential refresh, upstream clients and
catalog handling — is vendored into `lib/trae-protocol.js` under the MIT license in
`lib/TRAE-PROTOCOL-LICENSE.txt`, pinned to `dsh-connect-trae@4.19.3`. Its `apply()`
plugin entry was deliberately removed: importing the local copy never registers a
second provider or route set.

## Managing accounts in the GUI

**Settings → Trae CN 多账号** (its own page, right after *Trae*). It lists every
account with a status pill, its provider id, token expiry and the last failure, and
offers per row:

- **测试 / Test** — one tiny upstream request on that account's own provider. The
  verdict is written back into the row, so the pill reflects what a real request saw.
- **续期 / Renew** — forces a token exchange. It reports failure honestly: a store
  that hands back the unchanged token is not a success, so the row says so instead of
  claiming a renewal that did not happen.
- **删除 / Delete** — removes the account from this plugin's copy and tombstones it,
  so a later desktop sign-in cannot silently resurrect it.

The header carries **扫描账号 / Scan accounts** — the primary action. One click
re-walks every Trae directory on this machine and reports what the pass actually did,
in a panel that stays until you close it: which logins were **newly added** (marked
`+ name`), which were **already in the pool**, which **duplicate logins** were dropped
and why, and every directory that could not be read at all with its exact reason.
Classifying against the account ids the page already held is what separates "the
click did nothing" from "there was nothing new" — a bare directory count cannot say
that. The same card is also available further down as **账号扫描**.

The page also has **刷新** (re-read state), **重新发现模型** (re-run catalog
discovery) and a **粘贴凭据导入** box that accepts three shapes: a transfer record
list (`access_token` / `refresh_token` / `uid` / `nickname` / `domain`), this
plugin's own `.trae-auth.cn.json` document, or that document's bare `credentials`
array. Every rejected record is reported with a reason — an import that silently
imports nothing is the worst possible answer.

The page also has a **登录目录** card: add the user-data directory a profile signed
in on and its account shows up on its own row.

### Page layout (0.5.0)

Top to bottom, so the answer to "is this working right now" comes first:

1. **Four KPI tiles** — ready accounts, models enabled, login directories, and how
   many accounts claimed today. One glance, no scanning rows.
2. **账号** — one card per account: name, a status pill (`可用` / `冷却中` / `失败`),
   the provider id (click to copy), token expiry with a remaining-lifetime pill that
   turns amber inside the last day, the device id, the login directory, and today's
   check-in result with the credits it earned. Row actions are **测试 / 续期 / 签到 /
   删除**, with delete asking for a second click in place instead of a browser
   `confirm()` dialog.
3. **模型** — a search box, an "only ticked" switch and a live counter above the
   checkbox grid, so 89 models stay navigable. Ticking edits a draft; **保存选择**
   writes it, and it stays disabled while nothing changed. **恢复默认** clears the
   filter (every model offered again). Rows that advertise it also show a reasoning
   level selector and a context-window selector; **保存模型选项** persists both, and
   an empty choice follows Trae's own default.
4. **每日签到** — one row per account with outcome, credits, timestamp and the
   upstream message, plus a **签到** button per row and **全部签到** at the top.
5. **账号扫描** — how many directories were scanned, which login each one resolved
   to (account name + account id + path), and the reason for every directory that
   was skipped. Its button re-runs discovery without waiting for the timer.
6. **登录目录** — add, copy and remove; each directory is shown as a copyable path.
7. **粘贴凭据导入** — collapsed by default, since it is used once per account.

A header **全部测试** button probes every account in one pass and reports
`ok/total`, so a broken account does not need one row-by-row click each. While the
page is open it re-reads state every 15 s, but never during an in-flight action and
never while the tab is hidden.

The page talks to the host over nine JSON routes under `/plugins/dsh-trae-multi/`
(`state`, `import`, `delete`, `refresh`, `test`, `profiles`, `models`, `checkin`,
`client`), all loopback-origin guarded.

## Why signing in to another account used to kill the previous one

trae.cn keeps **one active session per device**, and "device" is the id the login was
minted on. The id lives in the Trae profile (`iCubeAuthInfo://icube-dc:<id>` in
`User/globalStorage/storage.json`) together with the key pair that signs token
refreshes. This plugin reads that identity from the local Trae installation into each
account's mirror; signing in as a second account in the same client directory made the
server drop the first one's session and the next request came back `401` with `code
1001`.

Deriving a different id per account does **not** work: a refresh token is only
exchangeable by the exact device that minted it, and the same DeviceID with a
different key pair answers `401` `code 20403` `Token device not match.`

The way out is one Trae profile per account — a separate user-data directory, each
signed in once — because the server then sees two independent devices and both
sessions survive:

    Trae CN.exe --user-data-dir=C:\Trae CN profiles\tony
    Trae CN.exe --user-data-dir=C:\Trae CN profiles\wang

Add each directory on the settings page; the account, its device id and its key pair
are read from that directory and replayed on every request and refresh. New
directories can be pre-seeded before the first launch to get a brand-new device id:

```json
{"device_id": "<any new numeric id>", "has_device_id_updated_to_aha": "false"}
```

This only takes effect on a **fresh** directory (the flag is flipped to `"true"` and
the key removed on first launch), and a `state.vscdb` row of the same name must not
already say `true`.

## What each model is, and what it costs

The **模型** card groups every discovered model by **what it is**, because that
decides who bills you and whether the row belongs in a chat picker at all. Counts
on this machine (2026-11-30, 89 rows):

| group | rows | bills Trae credits | meaning |
| --- | --- | --- | --- |
| **Trae CN 官方** | 24 | yes | on the official built-in model list (`docs.trae.cn/ide_trae-built-in-models`) |
| **旧版内置** | 31 | yes | still served by CN, no longer on that list |
| **内部辅助模型** | 13 | mixed | the client's own plumbing (title generation, input optimisation, helper agents) |
| **自定义（第三方）** | 21 | **no** | models the user wired up with their own API key |

The two facts this rests on are the vendor's own, not a guess:

- **Custom models cost no Trae credits.** 《套餐与计费》 states plainly: 仅调用
  TRAE 内置模型时会消耗积分；调用自定义模型不会消耗积分. Trae CN prefixes those
  rows `custom_model_` and describes them under <https://docs.trae.cn/ide_custom-models>.
- **Every built-in model spends credits.** There is no "subscription-only" class.
  Membership buys *discounts*, not access: the pricing page gives `Seed-2.1-Turbo`
  and `Seed-Code` a 2.5折 rate (and lists DeepSeek-V4.1 off-peak pricing), and the
  billing doc names `GLM-5.3`, `Seed-2.1-Turbo`, `Seed-Code` and DeepSeek as the
  models carrying a member subsidy.

So a high rate is what makes a model feel "paid-only": `Kimi-K3.1-Pro` is 1.2
credits/M tokens and `Kimi-K3.1-Pro-Highspeed` is 1.91, against `Seed-Code` at
0.06. Nothing is gated behind a subscription — it simply costs more per call.

### The numbers shown

Every row shows its **积分消耗点数**: `features.consumption_rate.data.rate`,
labelled 积分/百万 token, ordered cheapest-first inside its group. A row whose rate
upstream did not state renders **未标注**, never `0` — every live parse path guards
the rate with `> 0`, so an absent rate means "not stated".

The `member` branch (`features.activity_discount.member`) is rendered as a
**订阅价** tag beside the plain rate. On this machine exactly two rows carry it, and
they are precisely the two the pricing page discounts — which is why it is a
discount label, not a class.

`discountPercent` is a PAY RATIO in percent, printed as written: `25` means you pay
25% of the list price.

### Only the official roster reaches the pickers

`officialModelsOnly` (default `true`) keeps the pickers to the models on Trae CN's
official built-in list. Three groups fall out: `custom_model_*`, the internal helper
models, and retired built-ins Trae still serves. The filter runs inside
`visibleModels()`, not at discovery, so the settings page can still show every row
and say why a row is not offered — hiding a row from the picker is about what a
conversation should offer, not about pretending it does not exist. Set it to
`false` to offer everything.

The card reports **选择器提供 N/M**: the count of official rows the user left
ticked, against every discovered row. It is not the size of the grid on screen —
that would move with the search box instead of describing the picker.

## Credit balance in the composer

A pill sits in the composer row (`conversation.input.right`) showing the **total
credits left across every signed-in account** — the number that matters, because
the aggregate provider spreads requests over all of them. Clicking it opens a panel
with the sum, what has been spent, one row per account, a refresh button and a
button that jumps straight to this plugin's settings page.

Each account row carries a **status dot** (`ready` / `cooling` / `failed` /
`unknown`, taken from the same rows the settings page renders) and the **age of its
own reading** (`刚刚`, `4分钟前`, …). A row whose read failed shows the failure
instead of a stale balance, because a stale number is indistinguishable from a real
one at a glance. The footer repeats the freshest reading's age as 最近刷新.

`POST /plugins/dsh-trae-multi/credits` reads `TraeUsageClient.snapshot()` per
account and returns `total - consumed`; the subtraction happens on the host so the
page never has to know which way round the two upstream numbers go. Readings are
cached 60 s — credits move whenever anyone calls a model, so a reading is only ever
"as of now", and the cache keeps a re-render from firing an upstream request.

Three details are load-bearing:

- **The popover portals to `document.body`.** The composer clips fixed overlays
  (the slot's own contract says so), so a panel rendered in place would be cut off.
  The portal host is created at CLICK time, not in an effect: a render that runs
  before the host exists would draw the pill alone with nothing scheduling another
  pass, and the panel would never appear.
- **`useProjection` is supplied by the Host**, not by `inject`. Passing one from
  `inject` shadows the Host's and breaks the projection it exists to read.
- **The gate is strict, with a fallback.** The pill appears only while the session
  runs on a model this plugin serves, because Trae credits are not what a DeepSeek
  or Codex session spends. Two signals decide it, in order:
  1. the Host's `modelSelection` projection — when it names a provider, that answer
     is authoritative and a label cannot override it;
  2. otherwise the composer's own model-button label, matched against this plugin's
     model roster (the button shows a MODEL name, so a provider label such as
     `Trae CN · 全部账号 (2)` would never match).
  The fallback exists because the projection reports `{lastUsed: null, next: null}`
  on a fresh page even when one of our models is selected (measured on this Host).
  When neither signal resolves, the pill stays hidden: showing a Trae balance to a
  user who is not spending Trae credits is the worse mistake. A MutationObserver on
  the model slot re-evaluates the label when the user switches models.

Nine label cases are covered by a harness (`Kimi-K3` / `DeepSeek-V4.1-Flash` /
`Kimi-K3.1-Pro` show it; a DeepSeek-native id, `GPT-5-Codex`, `claude-sonnet-4.5`
and an empty label do not), plus the two projection-precedence cases.

Jumping to the settings page walks the shell's own DOM, since there is no
client-side navigation Service for a section: the sidebar-foot account menu
(`aria-label="账号菜单"`) → its 设置 row → the section row this plugin registered.
Each step re-tries on a short schedule because the menu and panel mount
asynchronously, and a shell revision that renames any of them leaves the click
doing nothing rather than throwing inside the composer.

## Refreshing the model list

The card has **刷新模型列表 / Refresh models**, which re-runs catalog discovery
against trae.cn immediately instead of waiting for the timer. It reports how many
models came back, how many the pickers now offer, which account served the pass,
and any upstream failure that made a pass fall through to the next account.

The automatic pass runs every `refreshIntervalMinutes`, **default 120 (two hours)**;
one minute is the floor, so a typo in the config cannot become a request loop. The
card shows both `更新于` (last successful pass) and `下次自动刷新` (when the timer
is due). A manual refresh resets that clock, because the answer is now current and
counting to the next pass from the last timer tick would advertise a stale time.

## One picker entry, and which account pays

The model picker carries **one** `trae-multi-cn` entry (`Trae CN (N)`). Picking it is
enough — the account is chosen for you. Per-account entries still exist behind
`perAccount: true` for people who want to pin a billing account per conversation,
but they are off by default.

**Who pays, and why.** Exactly one account serves at a time:

- **pinned** — the account chosen on the page (`Billing account` selector), stored in
  `$DSH_HOME/.trae-multi-account.cn.json`;
- **automatic** (the default) — the account with the **most credits expiring within
  3 days**, then the largest balance. Spending soon-to-die credits first is the only
  ordering rule that saves real money: a balance that expires unused is worth zero,
  a long balance keeps its value.

Rotation survives only as **failover**: if the chosen account answers with an
account-level failure, the next candidate takes the request, so a dead login degrades
to "the other account answered". A pinned account is always tried first, even while
cooling — pinning it means the user wants it tried.

Both the settings page and the composer pill show **当前使用** (`In use`) with the
account name and whether it is `自动` (auto) or `手动指定` (pinned).

### Credits expiring soon

A balance is not one number: each pack carries its own expiry, and only the parts
dying soonest change what you should do next. The page and the pill show, per
account, how many credits expire **within 1 day** and **within 3 days**
(`creditsLimit - consumedCredits` for every pack ending inside the window). Packs
with no stated limit are skipped — they cannot be valued from this data. Credits
beyond 3 days are treated as safe and are not counted.

## Choosing which models appear## Choosing which models appear

The **模型** card on the settings page ticks the models the pickers should offer.
Three states matter, and they are not the same thing:

- nothing chosen yet — every discovered model is offered (89 in a typical cn
  account);
- some ticked — only those are offered;
- nothing ticked — nothing is offered. The host cannot take an empty catalog, so
  the shim keeps its last contents and the adapter answers with an empty list
  instead; picking every model back restores them without a restart.

Saved to `$DSH_HOME/.trae-multi-models.cn.json` and applied to the live catalog,
the adapters and `llm/models-updated` in one step, so the model picker changes
without a restart.

## Daily check-in

The **每日签到** card claims the daily reward per account. Each account sends its
own login device id as `x-device-id` — the id the Trae client registered when that
account signed in on its own profile.

A synthesized id does not work. Measured 2026-11-28 against one token inside one
minute: a derived hash `sha256("trae-checkin\0<device>\0<account>")` (the rule
the connect-trae protocol applies through `perAccountCheckinDevice`) and two freshly
generated ids all answered `9074 当前参与用户太多`, while the account's real login
device answered for the same claim. So `9074` is not only load — it is also what the
gateway returns for a device id no client ever registered, which makes a derived id
turn an honest `9095` into a misleading "upstream busy". Because every account here
signs in on its own profile, its own device id is already a private slot.

Outcomes are reported, never swallowed: `claimed`, `already` (today's reward was
already taken, with the credit count), `device-blocked` (9095 — that device already
claimed today), `busy` (9074 — upstream back-pressure or an unrecognized device,
retried twice five seconds apart and left pending for the next round), `disabled`
(the activity is closed), `no-device` (9004) and `refused`/`failed` with the upstream
message. The timer only visits accounts that have not settled yet, so an idle day
costs no upstream calls; the button always asks again.

Record: `$DSH_HOME/.trae-multi-checkin.cn.json` (`day` in Beijing time, per-account
entry, failure count).

## Checking what is live

Ask the `trae_multi_accounts` tool (read-only, no upstream request, no quota spent):
it lists every account with its provider id, token expiry, cooldown state and last
probe failure.

State is written to `$DSH_HOME/.trae-multi-status.cn.json`; the append-only log is
`$DSH_HOME/.trae-multi.cn.log` (truncated past 512 KiB).

The status file also carries `guiUrl`, the launch-token URL of this Web GUI
(`connection.authenticatedUrl(origin)`). The host only prints that URL on stdout at
startup, so without it a script cannot open the GUI at all. It is process-lifetime
only and it lives in the same file as the account copies, which already hold tokens
with far more authority — so it widens nothing that is not already there.

## Concurrency, precisely

Two requests on two `trae-cn-<id>` entries run on two accounts at the same time.
`trae-multi-cn` advances its cursor on every request (not on failure), so a burst
spreads over the accounts instead of queueing on one. An account that answers with a
credential or credit failure is parked for 60 s and skipped, then retried — the
aggregate entry never keeps handing work to a dead account.

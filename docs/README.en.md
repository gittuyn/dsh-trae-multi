# dsh-trae-multi — English manual

> This is the English translation of the plugin manual. The maintained source of
> truth is [`../README.md`](../README.md); where the two disagree, that file wins.

Several `trae.cn` accounts serving **at the same time**, each spending its own
quota, behind **one** model-picker entry.

## What you get

- `trae-multi-cn` — one entry in the model picker (`Trae CN (N)`). Requests are
  served by one account at a time; see [which account pays](#which-account-pays).
- A **credit pill** in the composer showing the total credits left across all
  accounts, with a popover that breaks it down per account.
- A settings page with four tabs: **Accounts**, **Models**, **Scan**,
  **Paths & import**.

Per-account picker entries still exist behind `perAccount: true`, for people who
want to pin a billing account per conversation. They are off by default.

## Requirements

- DeepSeek Harness with the Web GUI (`dsh web`).
- At least one signed-in `trae.cn` account, obtained either in the Trae CN client or
  by pasting credentials on the settings page. No other plugin is required: the
  Trae protocol implementation is vendored in `dsh-trae-multi/lib/trae-protocol.js`
  (pinned to `dsh-connect-trae@4.19.3`, MIT).

## How accounts are discovered

The plugin owns its account discovery and never reads another plugin's account
file. Every rescan (default 30 s) walks these directories:

1. the CN client's own per-user directory (`%APPDATA%\Trae CN`, plus the `trae-cn`
   spelling and the macOS/Linux equivalents);
2. every directory in `profileDirs` or added on the settings page;
3. every child of `$DSH_HOME/trae-multi/profiles`, and every subdirectory of each
   root in `scanRoots`.

### The client directory is intake, the mirror is the source of truth

The Trae client keeps exactly **one** live login, and the next sign-in there
overwrites it. So a login found in the client directory is copied — `storage.json`
**verbatim**, because it carries the device identity (`iCubeAuthInfo://icube-dc:<id>`
and the signing keypair) alongside the credential — into

```
$DSH_HOME/trae-multi/profiles/<name>-<accountId8>/User/globalStorage/storage.json
```

and everything afterwards bills from that copy. Copying the credential without the
identity would produce a login that cannot refresh (`401 20403 Token device not
match`), which is why the whole file moves rather than a re-serialised credential.

The scan is additive and honest about failure. A directory with no `storage.json`,
a login that cannot be decrypted, or a credential for the international service is
listed on the settings page with its exact reason. Every scanned path is classified:

| outcome | meaning |
| --- | --- |
| found | a usable login; its account is in the pool |
| duplicate | the same account signed in twice; the longer-lived copy wins |
| skipped | the directory exists but holds no readable login |
| absent | the path does not exist on this machine (other-platform fallback) |

`absent` paths are counted separately and shown struck through. They are not
failures — on Windows three of the six probe paths are absent by construction.

## Which account pays

Exactly one account serves at a time.

- **pinned** — the account chosen with the **Billing account** selector, persisted
  in `$DSH_HOME/.trae-multi-account.cn.json`.
- **automatic** (default) — the account with the **most credits expiring within
  3 days**, then the largest remaining balance.

Spending soon-to-die credits first is the only ordering rule that saves real money:
a balance that expires unused is worth zero, while a long balance keeps its value.
A pinned account is always tried first, even while cooling — pinning it means the
user wants it tried.

Rotation survives only as **failover**: if the chosen account answers with an
account-level failure, the next candidate takes the request, so a dead login
degrades to "the other account answered" instead of "nothing works".

Both the settings page and the composer pill show **当前使用 / In use** with the
account name and whether it is `auto` or `pinned`.

### Credits expiring soon

A balance is not one number: each pack carries its own expiry, and only the parts
dying soonest change what you should do next. The page and the pill show, per
account, how many credits expire **within 1 day** and **within 3 days**
(`creditsLimit - consumedCredits` for every pack ending inside the window). Packs
with no stated limit are skipped — they cannot be valued from this data. Credits
beyond 3 days are treated as safe and are not counted.

## Models

### Only the official roster reaches the pickers

`officialModelsOnly` (default `true`) keeps the pickers to the models on Trae CN's
official built-in list. Three groups fall out — `custom_model_*` (third-party models
the user wired up with their own API key), the client's internal helper models, and
retired built-ins Trae still serves. They stay listed on the settings page with the
reason they are not offered, because hiding a row from the picker is about what a
conversation should offer, not about pretending it does not exist.

### What each model costs

Every row shows its **credits per million tokens**
(`features.consumption_rate.data.rate`), ordered cheapest-first inside its group. A
row whose rate upstream did not state renders **未标注 / not stated**, never `0` —
every live parse path guards the rate with `> 0`, so an absent rate means "not
stated", not "free".

`features.activity_discount.member` is a **member discount**, not a
subscription-only gate: it is rendered as a `member rate` tag beside the plain rate.
`discountPercent` is a pay ratio in percent and is printed as written — `25` means
you pay 25% of the list price.

Custom third-party models cost **no Trae credits at all** (calling a custom model
does not consume credits), which is why they are labelled separately and never
sorted as if their absent rate were cheapest.

## Refreshing the model list

**刷新模型列表 / Refresh models** re-runs catalog discovery against trae.cn
immediately. The automatic pass runs every `refreshIntervalMinutes` (default
**120**, two hours); one minute is the floor. The card shows both the last
successful pass and when the next one is due. A manual refresh resets that clock.

## Model options

For models whose official Trae directory advertises reasoning levels or an extended
context window, the Models tab offers a reasoning selector and a context selector.
An empty choice means Trae's own default is applied. Saved choices are validated on
the server; unsupported levels and window sizes are rejected rather than silently
sent upstream. DSH's native reasoning picker also sees the selected default through
the adapter's resolved model info.

## Daily check-in

Each account claims its own daily reward with the device id its own login
registered. Outcomes are reported, never swallowed: `claimed`, `already`,
`device-blocked` (9095), `busy` (9074, retried), `disabled`, `no-device` (9004) and
`refused`/`failed` with the upstream message.

## Configuration

| key | default | meaning |
| --- | --- | --- |
| `perAccount` | `false` | also register one provider per account |
| `aggregate` | `true` | register the single Trae CN provider |
| `preferredAccountId` | `""` | account to bill when none is pinned (empty = most expiring credits first) |
| `refreshIntervalMinutes` | `120` | model catalog auto-refresh interval |
| `rescanIntervalSeconds` | `30` | how often the account set is re-checked |
| `officialModelsOnly` | `true` | offer only the official built-in roster in the pickers |
| `profileDirs` | `[]` | extra Trae user-data directories to read logins from |
| `scanRoots` | `[]` | extra roots whose subdirectories each hold a Trae profile |
| `scanLocalSignins` | `true` | scan this machine's Trae clients |
| `autoCheckin` | `true` | claim each account's daily reward |
| `checkinIntervalMinutes` | `30` | how often a round looks for unclaimed accounts |

## State files

All under `$DSH_HOME`:

| file | contents |
| --- | --- |
| `.trae-multi-auth.cn.json` | the account pool (credentials) |
| `.trae-multi-identity.cn.json` | account id → the device identity that minted it |
| `.trae-multi-profiles.cn.json` | login directories added on the page |
| `.trae-multi-account.cn.json` | the pinned billing account |
| `.trae-multi-models.cn.json` | the model selection |
| `.trae-multi-preferences.cn.json` | per-model reasoning levels and context windows |
| `.trae-multi-checkin.cn.json` | today's check-in outcomes |
| `.trae-multi-status.cn.json` | the last status snapshot |
| `.trae-multi.cn.log` | append-only log (truncated past 512 KiB) |

None of these belong in a repository — see `.gitignore`.

## Testing

The decisions that choose which account spends real credits live in
`lib/decisions.js`, a pure module with no filesystem or network access, so they can
be tested without starting the Host:

```
node test/decisions.test.mjs
```

42 assertions cover model classification, cost labelling, expiry windows,
account ranking, pin handling and id derivation. CI runs them on every push.

## Checking what is live

Ask the `trae_multi_accounts` tool (read-only, no upstream request, no quota
spent): it lists every account with its provider id, token expiry, cooldown state
and last probe failure.

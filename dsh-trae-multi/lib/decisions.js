/**
 * Pure decisions this plugin makes, extracted so they can be tested without a
 * running DeepSeek Harness.
 *
 * Everything here is a function of its arguments: no filesystem, no network, no
 * clock reading except where a timestamp is passed in. That is deliberate — the
 * rules below are the ones that decide which account spends real credits, and a
 * rule that can only be checked by starting the whole Host is a rule nobody
 * checks. `index.js` imports these; the tests import the same file.
 */

/** The official Trae CN built-in roster (docs.trae.cn/ide_trae-built-in-models). */
export const OFFICIAL_MODELS = Object.freeze([
  "Seed-2.1-Turbo",
  "Seed-2.1-Pro-0915",
  "Seed-Evolving",
  "Seed-Code",
  "GLM-5.4",
  "GLM-5.3-Flash",
  "GLM-5.3-FlashX",
  "GLM-5.3",
  "DeepSeek-V4.1-Flash",
  "DeepSeek-V4-Pro",
  "Kimi-K3.1-Pro-Highspeed",
  "Kimi-K3.1-Pro",
  "Kimi-K3",
  "MiMo-V2.6-Flash",
  "MiMo-V2.6-Pro",
  "MiniMax-M3.1-Flash",
  "MiniMax-M3",
  "Step-5-Preview",
  "Qwen4-Max",
  "Qwen3.8-Flash",
  "Qwen3.8-Max",
]);

/**
 * Ids that are internal plumbing rather than a model a user picks in a chat.
 *
 * Measured against a live CN directory (2026-11-30): title rewriting, input
 * optimisation, the fast-apply edit path and the helper agents the client runs
 * behind the scenes all advertise themselves as callable models.
 */
export const INTERNAL_MODEL_IDS = Object.freeze([
  "title_generation",
  "input_optimization",
  "fast_apply",
  "fast_apply_new",
  "summary",
  "aquila",
  "sagitta",
  "browser_use_subagent",
  "computer_use_subagent",
  "explore_sub_agent_v2",
  "search_agent_qwen_fast",
  "search_agent_qwen_fast-0710",
  "file_search_agent",
]);

const OFFICIAL_SET = new Set(OFFICIAL_MODELS);
const INTERNAL_SET = new Set(INTERNAL_MODEL_IDS);

/** Prefix Trae CN uses for a model the USER wired up with their own API key. */
export const CUSTOM_MODEL_PREFIX = "custom_model";

/**
 * Whether a live catalog row is on Trae CN's official built-in roster.
 *
 * A model is not official when it is a custom third-party model or one of the
 * client's own helpers. Everything else that appears in the directory but is not
 * on the published list is `legacy`: still served, no longer advertised.
 */
export function isOfficialModel(model) {
  const id = String(model?.id ?? "");
  if (id.startsWith(CUSTOM_MODEL_PREFIX)) return false;
  if (INTERNAL_SET.has(id)) return false;
  const name = typeof model?.name === "string" ? model.name : id;
  return OFFICIAL_SET.has(name);
}

/** Where a catalog row came from: `custom`, `internal`, `official` or `legacy`. */
export function modelSource(model) {
  const id = String(model?.id ?? "");
  if (id.startsWith(CUSTOM_MODEL_PREFIX)) return "custom";
  if (INTERNAL_SET.has(id)) return "internal";
  return isOfficialModel(model) ? "official" : "legacy";
}

/**
 * What one catalog row is, and what it costs.
 *
 * `creditMultiplier` is upstream's `features.consumption_rate.data.rate`, the
 * credits per million tokens. An ABSENT rate means "upstream did not state one",
 * never "free" — every live parse path guards the rate with `> 0`, so a literal
 * `0` only ever comes from a saved catalog.
 *
 * `activityDiscount.member` is a MEMBER DISCOUNT, not a subscription-only gate:
 * the models carrying it are exactly the ones the pricing page discounts.
 */
export function modelEconomics(model) {
  const id = String(model?.id ?? "");
  const source = modelSource(model);
  const rate = model?.creditMultiplier;
  const hasRate = typeof rate === "number" && Number.isFinite(rate);

  const pick = (branch) => {
    if (branch === undefined || branch === null || typeof branch !== "object") return undefined;
    const out = {};
    if (typeof branch.rate === "number" && Number.isFinite(branch.rate)) out.rate = branch.rate;
    if (typeof branch.beforeRate === "number" && Number.isFinite(branch.beforeRate)) out.beforeRate = branch.beforeRate;
    if (typeof branch.discountPercent === "number" && Number.isFinite(branch.discountPercent)) {
      out.discountPercent = branch.discountPercent;
    }
    return Object.keys(out).length === 0 ? undefined : out;
  };
  const member = pick(model?.activityDiscount?.member);
  const current = pick(model?.activityDiscount?.current);

  // A custom model bills its own provider directly and never touches Trae
  // credits, so it must not be sorted as if its (absent) rate were cheapest.
  const tier = source === "custom" ? "custom" : member !== undefined ? "member" : "credit";
  return {
    source,
    tier,
    /** False means no Trae credits are spent — stronger than "rate unknown". */
    billed: source === "custom" ? false : hasRate,
    ...(hasRate ? { creditRate: rate } : {}),
    ...(member === undefined
      ? {}
      : {
          memberRate: member.rate,
          memberBefore: member.beforeRate,
          memberDiscountPercent: member.discountPercent,
        }),
    ...(current === undefined ? {} : { current }),
    ...(model?.contextWindow === undefined ? {} : { contextWindow: model.contextWindow }),
    ...(model?.multimodal === true ? { multimodal: true } : {}),
    ...(model?.reasoningSupported === true ? { reasoning: true } : {}),
  };
}

/** The two lookout windows, in milliseconds: 1 day and 3 days. */
export const CREDIT_WINDOWS_MS = Object.freeze([1 * 86400000, 3 * 86400000]);

/**
 * Credits from one account that die inside `windowMs`, from `now`.
 *
 * Each pack carries its own expiry, and only the parts dying soonest change what
 * the user should do next. A pack with no stated limit is skipped: it cannot be
 * valued from this data, and guessing would be worse than leaving it out.
 */
export function expiringOf(reading, windowMs, now = Date.now()) {
  if (!Array.isArray(reading?.packs)) return 0;
  const cutoff = now + windowMs;
  let sum = 0;
  for (const pack of reading.packs) {
    const end = typeof pack?.endTimeMs === "number" ? pack.endTimeMs : undefined;
    if (end === undefined || end > cutoff) continue;
    const limit = typeof pack.limit === "number" ? pack.limit : undefined;
    if (limit === undefined) continue;
    const used = typeof pack.consumed === "number" ? pack.consumed : 0;
    sum += Math.max(0, limit - used);
  }
  return Math.round(sum * 100) / 100;
}

/**
 * Order accounts by "who should spend next": the most credits expiring within the
 * 3-day window first, then the largest remaining balance.
 *
 * Expiring credits dominate deliberately. 100 credits dying tomorrow are worth
 * more, in the only sense that matters here, than 5000 credits dying next year:
 * the first are lost if unused, the second keep their value.
 */
export function rankAccounts(entries, now = Date.now()) {
  return [...entries].sort((a, b) => {
    const ea = expiringOf(a.reading, CREDIT_WINDOWS_MS[1], now) * 1e6 + (a.reading?.remaining ?? 0);
    const eb = expiringOf(b.reading, CREDIT_WINDOWS_MS[1], now) * 1e6 + (b.reading?.remaining ?? 0);
    return eb - ea;
  });
}

/**
 * Which account serves right now.
 *
 * Three outcomes the page must be able to tell apart: a pinned account, the
 * automatic winner, and "nothing usable". A pinned id that no longer exists falls
 * back to automatic rather than serving nothing — the account may have been
 * deleted, and refusing to answer would be worse than choosing again.
 */
export function activeAccountOf({ accounts, pinned, readings, now = Date.now() }) {
  const byId = new Map();
  for (const account of accounts) {
    byId.set(account.id, { account, reading: readings?.get?.(account.id) ?? readings?.[account.id] });
  }
  if (typeof pinned === "string" && pinned !== "" && byId.has(pinned)) {
    const { account } = byId.get(pinned);
    return { id: account.id, name: account.accountName ?? String(account.id).slice(0, 8), mode: "pinned" };
  }
  const ranked = rankAccounts(
    [...byId.values()].filter((entry) => entry.reading !== undefined && entry.reading?.error === undefined),
    now,
  );
  const winner = ranked[0];
  if (winner === undefined) return undefined;
  return {
    id: winner.account.id,
    name: winner.account.accountName ?? String(winner.account.id).slice(0, 8),
    mode: "auto",
  };
}

/**
 * One account id from a credential, exactly as the Trae protocol computes it.
 *
 * `edition` + a stable account handle, hashed to 24 hex characters. Kept identical
 * to the upstream helper so an account imported by either plugin is the same row.
 */
export function accountIdOf(credential, createHash) {
  const stable = `${credential.edition}\u0000${credential.userId || credential.accountName || "unknown"}`;
  return createHash("sha256").update(stable).digest("hex").slice(0, 24);
}

/** The provider id that carries one account's requests. */
export function providerIdOf(accountId, prefix = "trae-cn-") {
  return `${prefix}${String(accountId).slice(0, 8)}`;
}

/** Prefix of a Trae device-centre key; the suffix is the did/rdid or an `aha-` ldid. */
export const DEVICE_CENTER_PREFIX = "iCubeAuthInfo://icube-dc:";

/**
 * How trustworthy the device id read from one `storage.json` is.
 *
 * A Trae install can carry SEVERAL `iCubeAuthInfo://icube-dc:` entries at once:
 * a numeric did/rdid (the value upstream judges) and an `aha-`-prefixed ldid
 * (which upstream does not). When two numeric entries sit side by side — which
 * happens after two accounts signed in on the same profile — there is no way to
 * tell which one belongs to the credential now stored there, and the identity
 * reader falls back to `telemetry.devDeviceId`: a UUID upstream has never heard
 * of, so check-in answers 9074 and a refresh answers 20403.
 *
 * The reader cannot resolve that ambiguity, so the SCANNER must: prefer a copy
 * whose storage names exactly one numeric device. Shape only — the numeric id has
 * been observed at 16 digits, so no digit count is assumed.
 *
 * Returns `unique` (exactly one numeric entry — trustworthy), `legacy` (no
 * numeric entry but exactly one entry of any shape — the old contract, preserved
 * because such an install has no ambiguity to resolve) or `ambiguous` (anything
 * else: zero entries, or several with no single numeric winner).
 */
export function deviceIdentityConfidence(storage) {
  if (storage === null || typeof storage !== "object" || Array.isArray(storage)) return "ambiguous";
  const suffixes = Object.keys(storage)
    .filter((key) => key.startsWith(DEVICE_CENTER_PREFIX))
    .map((key) => key.slice(DEVICE_CENTER_PREFIX.length))
    .filter((suffix) => suffix !== "");
  const numeric = suffixes.filter((suffix) => /^\d+$/.test(suffix));
  if (numeric.length === 1) return "unique";
  if (numeric.length === 0 && suffixes.length === 1) return "legacy";
  return "ambiguous";
}

/**
 * Whether `candidate` should displace `incumbent` for one account.
 *
 * THE EXPIRY IS NOT THE PRIZE. An access token lives days; a refresh token lives
 * months. What decides whether a login survives is therefore not which access
 * token currently lasts longest, but whether that copy can RENEW itself at all.
 * Ranking by expiry first gets the observed real-world case exactly backwards:
 *
 *   AppData (client install)  access 4.8d  identity ambiguous  NO keypair
 *   mirror/wang               access 3.3d  identity unique     keypair present
 *
 * Expiry-first keeps AppData, so the pool runs on the one copy that cannot sign a
 * refresh proof. It survives a few days without touching upstream, then the access
 * token expires and there is no way back — the very outcome that looks like "the
 * account died". The mirror lives 1.5 days less today and renews for months.
 *
 * So the rules are ordered by what actually determines survival:
 *
 *   1. A copy that can renew itself beats one that cannot. "Can renew" means the
 *      install's storage carries the device keypair the refresh proof is signed
 *      with; without it the current contract cannot even be attempted.
 *   2. A trustworthy device identity beats an ambiguous one. An ambiguous copy
 *      falls back to `telemetry.devDeviceId`, a UUID upstream has never seen, so
 *      both check-in (9074) and refresh (20403) reject it.
 *   3. Only then does the longer-lived token win — among copies that are equally
 *      able to keep themselves alive, the one with more runway is better.
 *
 * A shorter expiry can therefore lose to a healthier copy. That is deliberate: a
 * token that outlives its own refreshability is a liability, not an asset.
 */
export function prefersCandidate(candidate, incumbent) {
  if (incumbent === undefined) return true;
  const candidateRefreshable = candidate?.refreshable === true;
  const incumbentRefreshable = incumbent?.refreshable === true;
  if (candidateRefreshable !== incumbentRefreshable) return candidateRefreshable;
  const candidateRank = identityRank(candidate?.confidence);
  const incumbentRank = identityRank(incumbent?.confidence);
  if (candidateRank !== incumbentRank) return candidateRank > incumbentRank;
  return (candidate?.expiresAtMs ?? 0) > (incumbent?.expiresAtMs ?? 0);
}

/** Ordering of {@link deviceIdentityConfidence} results, best first. */
export function identityRank(confidence) {
  if (confidence === "unique") return 2;
  if (confidence === "legacy") return 1;
  return 0;
}

/**
 * Separate the loopback shim routes from the Host model-picker providers.
 *
 * Per-account Host entries are off by default so the pickers stay to one
 * `Trae CN` entry, but the settings page's Test / Test All buttons still probe
 * each account directly by its `trae-cn-<short>` route. Keeping every account
 * mounted on the loopback shim — while only registering `providerRoutes` with
 * the Host — lets per-account probes reach the exact account without exposing
 * extra picker entries.
 */
export function planProviderRoutes({ accountRoutes = [], aggregateRoute, perAccount = false, aggregate = true }) {
  const providerRoutes = [];
  if (perAccount === true) providerRoutes.push(...accountRoutes);
  if (aggregate && aggregateRoute !== undefined) providerRoutes.push(aggregateRoute);
  if (providerRoutes.length === 0) return { shimRoutes: [], providerRoutes: [] };
  const shimRoutes = [...accountRoutes];
  if (aggregate && aggregateRoute !== undefined) shimRoutes.push(aggregateRoute);
  return { shimRoutes, providerRoutes };
}

/**
 * Detect accounts that share the same Trae CN device id.
 *
 * Trae CN keeps one live session per device id: when two accounts are signed in
 * inside the same client directory, both mirrors end up carrying the same
 * `deviceId` and the server revokes the older session (`401 code 1001`).
 * Surfacing the collision turns a mysterious auth failure into an actionable
 * one-click re-login prompt.
 */
export function findDeviceConflicts(rows = []) {
  const buckets = new Map();
  for (const row of rows) {
    const deviceId = typeof row?.deviceId === "string" ? row.deviceId.trim() : "";
    if (deviceId === "") continue;
    const id = String(row?.id ?? "");
    if (id === "") continue;
    const name = typeof row?.name === "string" && row.name !== "" ? row.name : id.slice(0, 8);
    const list = buckets.get(deviceId) ?? [];
    if (!list.some((item) => item.id === id)) list.push({ id, name });
    buckets.set(deviceId, list);
  }
  const groups = [];
  const byAccountId = new Map();
  for (const [deviceId, list] of buckets) {
    if (list.length < 2) continue;
    groups.push({ deviceId, accounts: list });
    for (const item of list) {
      byAccountId.set(
        item.id,
        list.filter((other) => other.id !== item.id).map((other) => other.name),
      );
    }
  }
  return { groups, byAccountId };
}

/**
 * Generate a fresh 16-digit numeric Trae device id in the `1...` range that
 * does not collide with any existing account's device id.
 *
 * Measured across live Trae CN accounts: 16-digit ids in the `1...` range
 * (`1494...`, `1773...`, `1893...`) are accepted by `llm_utils_chat`, while
 * high-leading-digit ids (`5925...`, `7693...`) and UUID fallbacks trigger
 * persistent `4011` throttles on the SOLO route.
 */
export function generateUniqueDeviceId(existingIds = [], nextDigit = () => Math.floor(Math.random() * 10)) {
  const taken = new Set(
    [...existingIds].filter((value) => typeof value === "string" && value.trim() !== "").map((value) => value.trim()),
  );
  const digit = (min, max) => {
    const span = max - min + 1;
    const raw = Number(nextDigit(min, max));
    const clamped = Number.isFinite(raw) ? Math.abs(Math.trunc(raw)) : 0;
    return String(min + (clamped % span));
  };
  for (let attempt = 0; attempt < 64; attempt += 1) {
    let id = "1";
    for (let i = 1; i < 16; i += 1) id += digit(0, 9);
    if (!taken.has(id)) return id;
  }
  throw new Error("could not generate a unique Trae device id");
}

/** Pre-seeded `User/globalStorage/storage.json` for a brand-new isolated Trae CN profile. */
export function seedStorageDocument(deviceId) {
  return `${JSON.stringify({
    device_id: String(deviceId),
    has_device_id_updated_to_aha: "false",
  })}\n`;
}

/** Safe pure-ASCII directory name for a newly launched login profile inside the mirror root. */
export function safeProfileSlotName(prefix = "account", suffix = "") {
  const clean = (value) =>
    String(value ?? "")
      .toLowerCase()
      .replace(/[^a-z0-9_-]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 24);
  const head = clean(prefix) || "account";
  const tail = clean(suffix);
  return tail === "" ? `login-${head}` : `login-${head}-${tail}`;
}

/**
 * Candidate paths to the local Trae CN desktop executable, ordered by priority.
 *
 * Pure path generation (no filesystem access) so it stays unit-testable across
 * Windows, macOS and Linux. Only an explicit host-side `configured` path plus
 * well-known install locations are ever considered — never anything supplied by
 * an HTTP client.
 */
export function traeExecutableCandidates({ platform = "win32", env = {}, home = "", configured = "" } = {}) {
  const out = [];
  const push = (value) => {
    if (typeof value !== "string") return;
    const trimmed = value.trim();
    if (trimmed === "") return;
    const key = platform === "win32" ? trimmed.replace(/[\\/]+/g, "\\").toLowerCase() : trimmed;
    if (!out.some((existing) => (platform === "win32" ? existing.replace(/[\\/]+/g, "\\").toLowerCase() : existing) === key)) {
      out.push(trimmed);
    }
  };
  push(configured);
  if (platform === "win32") {
    const winJoin = (...parts) => parts.filter(Boolean).join("\\").replace(/\\+/g, "\\");
    if (env.LOCALAPPDATA) push(winJoin(env.LOCALAPPDATA, "Programs", "Trae CN", "Trae CN.exe"));
    if (home) push(winJoin(home, "AppData", "Local", "Programs", "Trae CN", "Trae CN.exe"));
    if (env.ProgramFiles) push(winJoin(env.ProgramFiles, "Trae CN", "Trae CN.exe"));
    if (env["ProgramFiles(x86)"]) push(winJoin(env["ProgramFiles(x86)"], "Trae CN", "Trae CN.exe"));
    const pathEnv = typeof env.PATH === "string" ? env.PATH : typeof env.Path === "string" ? env.Path : "";
    for (const entry of pathEnv.split(";")) {
      const cleaned = entry.trim().replace(/[\\/]+$/, "");
      if (/[\\/]trae cn[\\/]bin$/i.test(cleaned)) {
        const parent = cleaned.replace(/[\\/]bin$/i, "");
        push(winJoin(parent, "Trae CN.exe"));
      }
    }
  } else if (platform === "darwin") {
    push("/Applications/Trae CN.app");
    if (home) push(`${home.replace(/\/+$/, "")}/Applications/Trae CN.app`);
  } else {
    push("/usr/bin/trae-cn");
    push("/opt/Trae CN/trae-cn");
    push("/usr/local/bin/trae-cn");
    if (home) push(`${home.replace(/\/+$/, "")}/.local/bin/trae-cn`);
  }
  return out;
}

/**
 * Strip Electron / Node / VS Code host environment variables before spawning
 * the Trae CN desktop client.
 *
 * DeepSeek Harness is itself an Electron app whose plugin host frequently runs
 * with `ELECTRON_RUN_AS_NODE=1` (and related `ELECTRON_*` / `NODE_OPTIONS` /
 * `VSCODE_*` variables). Inheriting `ELECTRON_RUN_AS_NODE=1` makes `Trae CN.exe`
 * boot as a headless Node binary, reject `--user-data-dir=...` with exit code 9,
 * and exit without ever opening a window.
 */
export function sanitizedTraeLaunchEnv(env = {}) {
  const out = {};
  for (const [key, value] of Object.entries(env)) {
    if (value === undefined) continue;
    if (/^ELECTRON_/i.test(key)) continue;
    if (/^VSCODE_/i.test(key)) continue;
    if (/^NODE_(OPTIONS|PATH|CHANNEL_|INSPECT)/i.test(key)) continue;
    if (/^CHROME_CRASHPAD_PIPE_NAME$/i.test(key)) continue;
    out[key] = value;
  }
  return out;
}

/**
 * Failure kinds that should put an account into cooldown so automatic failover
 * routes around it instead of hammering a dead or rate-limited account on every
 * turn. Includes `soft_rate` (HTTP 429 / Trae 4011, 3004, 4017).
 */
export const COOLDOWN_FAILURE_KINDS = Object.freeze([
  "authentication",
  "hard_credit",
  "unconfigured",
  "soft_rate",
]);

const COOLDOWN_FAILURE_SET = new Set(COOLDOWN_FAILURE_KINDS);

export function shouldCooldownFailure(kind) {
  return typeof kind === "string" && COOLDOWN_FAILURE_SET.has(kind);
}

/**
 * Order candidate accounts for one chat request, honouring cooldowns.
 *
 * In automatic mode (`pinnedId === ""`), a cooling primary account yields to
 * healthy accounts so a rate-limited (`429 soft_rate`) or broken account stops
 * taking wasted hits on every turn. When the user explicitly pinned an account
 * (`pinnedId === entry.accountId`), the pin stays first so a one-minute
 * cooldown never silently moves billing off the account the user chose.
 */
export function orderRotationCandidates({
  entries = [],
  primaryId,
  pinnedId = "",
  cooledUntilByLabel,
  now = Date.now(),
}) {
  if (entries.length === 0) return [];
  const head = entries.find((entry) => entry.accountId === primaryId) ?? entries[0];
  const rest = entries.filter((entry) => entry !== head);
  const healthy = [];
  const cooling = [];
  const untilOf = (label) =>
    typeof cooledUntilByLabel?.get === "function"
      ? cooledUntilByLabel.get(label) ?? 0
      : cooledUntilByLabel?.[label] ?? 0;
  for (const entry of [head, ...rest]) {
    const isCooling = untilOf(entry.label) > now;
    const isPinned = typeof pinnedId === "string" && pinnedId !== "" && entry.accountId === pinnedId;
    if (isCooling && !isPinned) cooling.push(entry);
    else healthy.push(entry);
  }
  return [...healthy, ...cooling];
}

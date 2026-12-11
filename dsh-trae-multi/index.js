/**
 * dsh-trae-multi — several trae.cn accounts serving at the same time.
 *
 * The usual Trae integration registers exactly one provider per region
 * (`trae`, `trae-global`, `trae-enterprise`) and rotates accounts only *after* a
 * request fails. Every request therefore runs against a single account, and a
 * second account can never serve while the first one is busy.
 *
 * This plugin bundles the same upstream protocol locally (lib/trae-protocol.js)
 * but inverts the mapping: one provider
 * id per signed-in account. Each provider owns its own loopback route and its own
 * upstream client bound to that account's credential, so two concurrent requests on
 * two providers reach two different accounts. On top of that it registers one
 * aggregate provider whose client spreads requests round-robin over all accounts, so
 * a single entry in the model picker also uses every account.
 */
import { appendFileSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import { createHash, randomInt } from "node:crypto";
import { execFileSync, spawn } from "node:child_process";
import { homedir, hostname, userInfo } from "node:os";
import { dirname, join } from "node:path";
import z from "@deepseek-ai/schemastery";
import { resolveDshHome } from "@deepseek-ai/dsh-home-paths";
// Vendored, pinned Trae protocol implementation: no other plugin is required.
// apply() is deliberately not exported by this module, so importing it cannot
// register a second provider/route set.
import * as trae from "./lib/trae-protocol.js";
// Pure decisions (model classification, credit windows, account ranking) live in
// ./lib/decisions.js so they can be exercised without starting the Host. The
// names imported here shadow nothing: index.js keeps its own thin wrappers below.
import {
  CREDIT_WINDOWS_MS as SHARED_CREDIT_WINDOWS_MS,
  activeAccountOf as sharedActiveAccountOf,
  deviceIdentityConfidence,
  expiringOf as sharedExpiringOf,
  findDeviceConflicts,
  generateUniqueDeviceId,
  modelEconomics as sharedModelEconomics,
  planProviderRoutes,
  prefersCandidate,
  orderRotationCandidates,
  safeProfileSlotName,
  sanitizedTraeLaunchEnv,
  seedStorageDocument,
  shouldCooldownFailure,
  traeExecutableCandidates,
} from "./lib/decisions.js";

export const name = "dsh-trae-multi";

/**
 * Normalise a path so two spellings of the same directory compare equal.
 *
 * `localTraeDirs()` yields candidates built with forward slashes on every
 * platform, while `mirrorRoot()` is built with `join()` and therefore carries
 * backslashes on Windows. A raw `startsWith` then never matches on Windows, and
 * every directory inside the mirror is misread as "outside" — so the scanner
 * copies a mirror into itself on each pass. Folding separators and case fixes
 * both halves of that on Windows while staying a no-op on POSIX.
 */
function normalizeForCompare(path) {
  return String(path).replace(/\\/g, "/").replace(/\/+$/, "").toLowerCase();
}

export const inject = ["llm"];

export const Config = z.object({
  perAccount: z
    .boolean()
    .default(false)
    .description(
      "Deprecated and off by default: the pickers now carry ONE Trae CN entry instead of one per account. Set true only if you still want per-account entries beside it.",
    ),
  aggregate: z
    .boolean()
    .default(true)
    .description("Register the single Trae CN provider that serves every account."),
  preferredAccountId: z
    .string()
    .default("")
    .description(
      "Account to bill when nothing is chosen on the page. Empty means automatic: the account whose credits expire soonest (within 3 days) and hold the most balance wins.",
    ),
  profileDirs: z
    .array(z.string())
    .default([])
    .description(
      "Extra Trae CN user-data directories to read signed-in accounts from. Each one holds an independent login that survives sign-ins in the others; run the Trae client with --user-data-dir=<dir> to sign in there.",
    ),
  refreshIntervalMinutes: z
    .number()
    .default(120)
    .description(
      "How often the shared model catalog is refreshed from trae.cn, in minutes. Defaults to 120 (every two hours); the timer never runs faster than once a minute.",
    ),
  rescanIntervalSeconds: z
    .number()
    .default(30)
    .description("How often the signed-in account set is re-checked."),
  officialModelsOnly: z
    .boolean()
    .default(true)
    .description(
      "Offer only the models on Trae CN's official built-in model list in the pickers. Custom third-party models, the client's internal helper models and retired built-ins are hidden from the pickers but stay listed on the settings page.",
    ),
  onlyCnModels: z
    .boolean()
    .default(true)
    .description(
      "Deprecated: superseded by officialModelsOnly. Kept accepting the key so an old config still loads.",
    ),
  scanRoots: z
    .array(z.string())
    .default([])
    .description(
      "Extra directories that each hold Trae profiles. Every subdirectory is scanned, so a whole nest of --user-data-dir profiles can be found in one entry.",
    ),
  scanLocalSignins: z
    .boolean()
    .default(true)
    .description(
      "Scan this machine's Trae client installations (and every profile directory) for signed-in accounts and add them to the pool.",
    ),
  importFromConnectTrae: z
    .boolean()
    .default(false)
    .description(
      "Deprecated and ignored: the plugin now scans the local Trae client itself and never reads another plugin's account file.",
    ),
  autoCheckin: z
    .boolean()
    .default(true)
    .description("Claim the daily trae.cn check-in reward for every account, once per Beijing day."),
  checkinIntervalMinutes: z
    .number()
    .default(30)
    .description("How often a check-in round looks for accounts that still need today's claim."),
  thinkingEfforts: z
    .dict(z.string())
    .default({})
    .description("Saved reasoning-effort level per model id; leave a model out to follow its Trae default."),
  contextBudgets: z
    .dict(z.number().step(1).min(1))
    .default({})
    .description("Saved context window (tokens) per model id, chosen from the windows Trae publishes."),
  imageModelIds: z
    .array(z.string())
    .default([])
    .description("Model ids explicitly enabled for image input; Trae-declared multimodal models stay enabled automatically."),
  traeExecutable: z
    .string()
    .default("")
    .description(
      "Optional path to the local Trae CN executable used by one-click isolated-device login. Leave empty to auto-detect.",
    ),
});

const PROVIDER_PREFIX = "trae-cn-";
const AGGREGATE_PROVIDER = "trae-multi-cn";
const REGION = "cn";
const NUL = String.fromCharCode(0);
const DEBUG_LOG_LIMIT_BYTES = 512 * 1024;

/** Account id, computed exactly like the Trae protocol does (that helper is not exported). */
function accountIdOf(credential) {
  const stable = `${credential.edition}${NUL}${credential.userId || credential.accountName || "unknown"}`;
  return createHash("sha256").update(stable).digest("hex").slice(0, 24);
}

function providerIdOf(accountId) {
  return `${PROVIDER_PREFIX}${accountId.slice(0, 8)}`;
}

function isOurProvider(provider) {
  return provider === AGGREGATE_PROVIDER || provider.startsWith(PROVIDER_PREFIX);
}

/** Stable device identity for upstream headers, persisted so it survives restarts. */
function deviceIdentity() {
  const file = join(resolveDshHome(), ".trae-multi-device.json");
  try {
    const parsed = JSON.parse(readFileSync(file, "utf8"));
    if (typeof parsed?.deviceId === "string" && typeof parsed?.machineId === "string") {
      return { platform: process.platform, ...parsed };
    }
  } catch {
    /* first run */
  }
  let seed = "dsh-trae-multi";
  try {
    seed = `${hostname()}|${userInfo().username}`;
  } catch {
    /* keep the constant seed */
  }
  const identity = {
    deviceId: createHash("sha256").update(`trae-multi-device|${seed}`).digest("hex").slice(0, 32),
    machineId: createHash("sha256").update(`trae-multi-machine|${seed}`).digest("hex").slice(0, 32),
    platform: process.platform,
  };
  try {
    writeFileSync(file, JSON.stringify(identity), "utf8");
  } catch {
    /* best effort */
  }
  return identity;
}

/**
 * Trae CN binds a login session to the DEVICE it was created on.
 *
 * Measured against the live gateway (POST /trae/api/v3/oauth/ExchangeToken):
 *
 *   DeviceID = the id the login used          -> 200, a fresh access token
 *   DeviceID = any other id, even one derived
 *               deterministically from it      -> 401 code 20403
 *                                                "Token device not match."
 *
 * So a device id cannot be invented for an existing credential: a refresh token is
 * only exchangeable on the exact device identity that produced it, and the gateway
 * keeps one live session per device, which is why signing in to a second account on
 * one machine revokes the first account's token (401 code 1001 on the old account).
 *
 * The workable shape is therefore the opposite of inventing ids here: each account
 * must be signed in ONCE on its own device identity, and the plugin has to present
 * that same identity back. `identityFor()` below reads a per-account identity
 * recorded at import time and only falls back to the machine identity when the
 * credential carries no record of its own.
 *
 * `deriveDeviceIdentity` is kept for callers that only need a stable, human-visible
 * label for a device slot; it must never be used to talk to the gateway for a
 * credential that was signed in elsewhere.
 */
function deriveDeviceIdentity(base, accountId) {
  if (base === undefined || accountId === undefined || accountId === "") return base;
  const pick = (kind, value) => createHash("sha256").update(`trae-multi-${kind}|${value}|${accountId}`).digest("hex").slice(0, 32);
  return {
    ...base,
    deviceId: pick("device", base.deviceId ?? ""),
    machineId: pick("machine", base.machineId ?? ""),
  };
}

/**
 * A shim route client that hands each request to the next account in rotation.
 * The cursor advances per request, not per failure, which is what lets concurrent
 * requests land on different accounts.
 */
const ACCOUNT_COOLDOWN_MS = 60_000;

/**
 * The single Trae CN client behind one model-picker entry.
 *
 * It is NOT round-robin. Exactly one account serves at a time — the one the user
 * picked, or, when they picked nothing, the one whose credits expire soonest and
 * hold the most balance. Spending expiring credits first is the only ordering rule
 * that saves real money: a balance that expires unused is worth zero, while a long
 * balance keeps its value.
 *
 * Rotation still exists, but only as FAILOVER: when the chosen account answers with
 * an account-level failure the next candidate takes the request, so a dead login
 * degrades to "the other account answered" instead of "nothing works".
 */
class RotatingClient {
  constructor(entries, options = {}) {
    this.entries = entries;
    this.cursor = 0;
    this.dispatch = [];
    this.served = new Map();
    this.cooledUntil = new Map();
    /** Account id the user pinned, or "" for automatic selection. */
    this.preferred = typeof options.preferred === "function" ? options.preferred : () => "";
    /**
     * Ranking hint supplied by the host: account id → { expiring, ... } describing
     * how many credits expire within the lookout window. The client only reads it
     * to ORDER candidates; it never spends anything by itself.
     */
    this.rank = typeof options.rank === "function" ? options.rank : () => ({});
    /** Who actually answered last; the page and the composer pill both show it. */
    this.lastServed = undefined;
    /** Optional hook invoked when an account serves a request successfully. */
    this.onSuccess = typeof options.onSuccess === "function" ? options.onSuccess : undefined;
  }

  /** The account this request should try first. */
  primary() {
    const pinned = this.preferred();
    if (pinned !== "") {
      const hit = this.entries.find((entry) => entry.accountId === pinned);
      if (hit !== undefined) return hit;
    }
    const ranking = this.rank() ?? {};
    const score = (entry) => {
      const info = ranking[entry.accountId] ?? {};
      // Expiring credits dominate: 100 credits dying tomorrow beat 5000 credits
      // dying next year for the purpose of "which account should I spend first".
      const expiring = typeof info.expiring === "number" ? info.expiring : 0;
      const remaining = typeof info.remaining === "number" ? info.remaining : 0;
      return expiring * 1e6 + remaining;
    };
    return [...this.entries].sort((a, b) => score(b) - score(a))[0];
  }

  /** Put an account into cooldown (e.g. after a 429 rate-limit probe). */
  cool(label, durationMs = ACCOUNT_COOLDOWN_MS) {
    if (typeof label === "string" && label !== "") {
      this.cooledUntil.set(label, Date.now() + durationMs);
    }
  }

  /** Clear cooldown for an account (e.g. after a manual probe succeeds). */
  uncool(label) {
    if (typeof label === "string" && label !== "") {
      this.cooledUntil.delete(label);
    }
  }

  /**
   * Accounts that failed for an account-level or rate-limit reason are skipped
   * for a while in automatic mode so a dead or throttled account stops taking
   * wasted hits on every request. An explicitly pinned account is still tried
   * first so cooldown never silently moves pinned billing.
   */
  order() {
    const head = this.primary();
    return orderRotationCandidates({
      entries: this.entries,
      primaryId: head?.accountId,
      pinnedId: this.preferred(),
      cooledUntilByLabel: this.cooledUntil,
      now: Date.now(),
    });
  }

  /** Which account answered which request, newest last; bounded so it cannot grow. */
  record(entry, ok) {
    const label = entry?.label ?? "unknown";
    this.dispatch.push({ at: new Date().toISOString(), account: label, ok });
    if (this.dispatch.length > 32) this.dispatch.shift();
    if (ok) this.served.set(label, (this.served.get(label) ?? 0) + 1);
  }

  stats() {
    const now = Date.now();
    return {
      dispatch: [...this.dispatch],
      served: Object.fromEntries(this.served),
      cooling: this.entries
        .filter((entry) => (this.cooledUntil.get(entry.label) ?? 0) > now)
        .map((entry) => entry.label),
      preferred: this.preferred() || undefined,
      lastServed: this.lastServed,
      primary: this.primary()?.accountId,
    };
  }

  async chatStream(bodyJson, signal) {
    if (this.entries.length === 0) {
      return { ok: false, kind: "unconfigured", message: "trae-multi: no signed-in account" };
    }
    const order = this.order();
    this.cursor = (this.cursor + 1) % Number.MAX_SAFE_INTEGER;
    let last;
    for (const entry of order) {
      let result;
      try {
        result = await entry.client.chatStream(bodyJson, signal);
      } catch (error) {
        result = { ok: false, kind: "client", message: error?.message ?? String(error) };
      }
      if (result?.ok) {
        this.cooledUntil.delete(entry.label);
        this.lastServed = entry.accountId;
        this.record(entry, true);
        try {
          this.onSuccess?.(entry.accountId);
        } catch {
          /* best effort */
        }
        return result;
      }
      if (shouldCooldownFailure(result?.kind)) {
        this.cooledUntil.set(entry.label, Date.now() + ACCOUNT_COOLDOWN_MS);
      }
      this.record(entry, false);
      last = result;
      if (signal?.aborted) break;
    }
    return last ?? { ok: false, kind: "client", message: "trae-multi: every account failed" };
  }
}

function catalogSignature(models) {
  return models
    .map((model) =>
      JSON.stringify([
        model.id,
        model.name,
        model.contextWindow ?? null,
        model.maxContextWindow ?? null,
        model.maxTokens ?? null,
        model.reasoning ?? null,
        model.reasoningEfforts ?? null,
        model.input ?? null,
        model.multimodal ?? null,
      ]),
    )
    .join("\n");
}

export function apply(ctx, config) {
  const settingsNs = (() => {
    const id = ctx?.fiber?.entry?.options?.id;
    return typeof id === "string" && id !== "" ? id : "dsh-trae-multi";
  })();

  const home = resolveDshHome();
  const statusPath = join(home, `.trae-multi-status.${REGION}.json`);
  const logPath = join(home, `.trae-multi.${REGION}.log`);

  const status = {
    plugin: name,
    updatedAt: new Date().toISOString(),
    settingsNs,
    phase: "starting",
    trae: { loaded: false },
    accounts: [],
    providers: [],
    catalog: { models: 0 },
    failures: [],
    lastError: undefined,
  };

  const persist = () => {
    status.updatedAt = new Date().toISOString();
    try {
      writeFileSync(statusPath, `${JSON.stringify(status, undefined, 2)}\n`, "utf8");
    } catch {
      /* best effort */
    }
  };

  const trace = (message) => {
    ctx.logger?.info?.(`dsh-trae-multi: ${message}`);
    try {
      if (existsSync(logPath) && statSync(logPath).size > DEBUG_LOG_LIMIT_BYTES) {
        writeFileSync(logPath, "", "utf8");
      }
      appendFileSync(logPath, `${new Date().toISOString()} ${message}\n`, "utf8");
    } catch {
      /* best effort */
    }
  };

  let stopped = false;
  let store;
  let catalog;
  let shim;
  let wire = { byId: new Map(), byName: new Map() };
  let rotatorClient;
  let accounts = [];
  let adapters = [];
  let directory;
  let disposeDiscovery;
  let catalogSignatureValue = "";
  /** undefined = never chosen; a list = only those; empty = the user unticked everything. */
  let modelSelection;
  /** The discovered catalog before the selection is applied. */
  let fullModels = [];
  const modelCatalogPath = join(home, `.trae-multi-catalog.${REGION}.json`);
  const loadModelCatalog = () => {
    try {
      const parsed = JSON.parse(readFileSync(modelCatalogPath, "utf8"));
      if (!Array.isArray(parsed?.models)) return;
      const rows = parsed.models.filter((model) =>
        model !== null && typeof model === "object" && typeof model.id === "string" && model.id !== "" &&
        typeof model.name === "string" && model.name !== "",
      );
      fullModels = trae.sanitizeCatalog(rows);
      if (fullModels.length > 0) {
        wire = trae.wireTargetsOf(fullModels);
        status.catalog = {
          ...status.catalog,
          discovered: fullModels.length,
          refreshedAt: typeof parsed.refreshedAt === "string" ? parsed.refreshedAt : undefined,
          metadataSource: "saved-catalog",
        };
        trace(`restored ${fullModels.length} model metadata row(s) from the saved catalog`);
      }
    } catch {
      /* first run, or a damaged cache: refresh from Trae */
    }
  };
  const saveModelCatalog = () => {
    try {
      const body = { version: 1, refreshedAt: status.catalog?.refreshedAt ?? new Date().toISOString(), models: fullModels };
      writeFileSync(modelCatalogPath, `${JSON.stringify(body, null, 2)}\n`, "utf8");
    } catch (error) {
      trace(`cannot persist the model catalog (${error?.message})`);
    }
  };
  let refreshing;
  let lastAccountsKey = "";
  /** accountId -> the device identity its refresh token was minted on. */
  const identityByAccount = new Map();
  /** accountId -> the user-data directory that login lives in, for the settings page. */
  const profileByAccount = new Map();
  const identityPath = join(home, `.trae-multi-identity.${REGION}.json`);
  /**
   * Profile directories the user added from the settings page.
   *
   * Kept beside the identities rather than in the plugin config: adding a login
   * directory is a per-machine action the page drives, and rewriting
   * `cordis.patch.yml` from a plugin is both fragile and forbidden. The Config
   * field stays for people who prefer to declare it declaratively; the two lists
   * are merged.
   */
  const profileDirsPath = join(home, `.trae-multi-profiles.${REGION}.json`);
  const extraProfileDirs = [];

  const cleanups = [];
  const track = (fn) => {
    if (typeof fn === "function") cleanups.push(fn);
  };

  /** Every profile directory we scan: the declarative Config list first, then the page's. */
  const profileDirs = () => {
    const declared = Array.isArray(config.profileDirs)
      ? config.profileDirs.filter((dir) => typeof dir === "string" && dir.trim() !== "")
      : [];
    const merged = [];
    for (const dir of [...declared, ...extraProfileDirs]) {
      const normalized = dir.trim();
      if (normalized !== "" && !merged.includes(normalized)) merged.push(normalized);
    }
    return merged;
  };

  const loadProfileDirs = () => {
    try {
      const parsed = JSON.parse(readFileSync(profileDirsPath, "utf8"));
      const list = Array.isArray(parsed?.dirs) ? parsed.dirs : [];
      for (const dir of list) {
        if (typeof dir === "string" && dir.trim() !== "" && !extraProfileDirs.includes(dir.trim())) {
          extraProfileDirs.push(dir.trim());
        }
      }
      trace(`restored ${extraProfileDirs.length} profile director(ies) added from the settings page`);
    } catch {
      /* first run */
    }
  };

  const saveProfileDirs = () => {
    try {
      writeFileSync(profileDirsPath, `${JSON.stringify({ dirs: extraProfileDirs }, null, 2)}\n`, "utf8");
    } catch (error) {
      trace(`cannot persist the profile directories (${error?.message})`);
    }
  };

  /** Identities are small and must survive restarts; losing one costs a re-login. */
  const loadIdentities = () => {
    try {
      const parsed = JSON.parse(readFileSync(identityPath, "utf8"));
      for (const [accountId, value] of Object.entries(parsed ?? {})) {
        if (value !== null && typeof value === "object") identityByAccount.set(accountId, value);
      }
      trace(`restored ${identityByAccount.size} recorded device identity(ies)`);
    } catch {
      /* first run, or a file we cannot read: identities get re-recorded on the next scan */
    }
  };

  const saveIdentities = () => {
    try {
      const out = {};
      for (const [accountId, value] of identityByAccount) out[accountId] = value;
      writeFileSync(identityPath, `${JSON.stringify(out, null, 2)}\n`, "utf8");
    } catch (error) {
      trace(`cannot persist device identities (${error?.message})`);
    }
  };

  // ---- model selection ---------------------------------------------------

  /**
   * Which models the pickers offer.
   *
   * Three states, and the difference matters: `undefined` means the user has never
   * chosen, so everything discovered is offered. A list means only those models.
   * An EMPTY list means the user unticked everything on purpose, so nothing is
   * offered — widening that back to "no filter" would silently undo the choice.
   */
  const modelsPath = join(home, `.trae-multi-models.${REGION}.json`);

  const loadModelSelection = () => {
    try {
      const parsed = JSON.parse(readFileSync(modelsPath, "utf8"));
      if (Array.isArray(parsed?.enabledModelIds)) {
        modelSelection = parsed.enabledModelIds.filter((id) => typeof id === "string" && id !== "");
      }
      trace(
        `restored the model selection (${
          modelSelection === undefined ? "not chosen yet" : `${modelSelection.length} enabled`
        })`,
      );
    } catch {
      /* never chosen */
    }
  };

  const saveModelSelection = () => {
    try {
      const body = { enabledModelIds: modelSelection === undefined ? null : modelSelection };
      writeFileSync(modelsPath, `${JSON.stringify(body, null, 2)}\n`, "utf8");
    } catch (error) {
      trace(`cannot persist the model selection (${error?.message})`);
    }
  };

  // ---- per-model effort and context preferences -------------------------
  // These are user choices, not catalog data. Keeping them in a dedicated file
  // (like the model selection) avoids rewriting cordis.patch.yml from a plugin,
  // while the Config fields remain useful for declarative defaults.
  const preferencesPath = join(home, `.trae-multi-preferences.${REGION}.json`);
  let thinkingEfforts = { ...(config.thinkingEfforts ?? {}) };
  let contextBudgets = { ...(config.contextBudgets ?? {}) };
  let imageModelIds = new Set(Array.isArray(config.imageModelIds) ? config.imageModelIds : []);

  const loadModelPreferences = () => {
    try {
      const parsed = JSON.parse(readFileSync(preferencesPath, "utf8"));
      if (parsed !== null && typeof parsed === "object") {
        if (parsed.thinkingEfforts !== null && typeof parsed.thinkingEfforts === "object") {
          thinkingEfforts = Object.fromEntries(
            Object.entries(parsed.thinkingEfforts).filter(
              ([id, effort]) => typeof id === "string" && id !== "" && typeof effort === "string" && effort !== "",
            ),
          );
        }
        if (parsed.contextBudgets !== null && typeof parsed.contextBudgets === "object") {
          contextBudgets = Object.fromEntries(
            Object.entries(parsed.contextBudgets).filter(
              ([id, budget]) => typeof id === "string" && id !== "" && Number.isSafeInteger(budget) && budget > 0,
            ),
          );
        }
        if (Array.isArray(parsed.imageModelIds)) {
          imageModelIds = new Set(parsed.imageModelIds.filter((id) => typeof id === "string" && id !== ""));
        }
      }
      trace(
        `restored the model preferences (${Object.keys(thinkingEfforts).length} efforts, ${Object.keys(contextBudgets).length} context budgets)`,
      );
    } catch {
      /* first run, or an unreadable file: declarative Config values stay in force */
    }
  };

  const saveModelPreferences = () => {
    try {
      const body = { thinkingEfforts, contextBudgets, imageModelIds: [...imageModelIds].sort() };
      writeFileSync(preferencesPath, `${JSON.stringify(body, null, 2)}\n`, "utf8");
      trace("saved the model preferences");
    } catch (error) {
      trace(`cannot persist the model preferences (${error?.message})`);
    }
  };

  /** The context window actually advertised to DSH for one catalog row. */
  const servedContextOf = (model) => {
    const budget = contextBudgets[model.id];
    if (Number.isSafeInteger(budget) && trae.contextBudgetOptions(model).includes(budget)) return budget;
    return trae.servedContextWindow(model);
  };

  /**
   * The official Trae CN built-in model names, exactly as the docs list them
   * (docs.trae.cn/ide_trae-built-in-models, read 2026-11-30).
   *
   * Used only to LABEL a row, never to hide one: the live directory is the
   * authority on what can be called, and a model the docs forgot must still be
   * selectable. When the list goes stale the worst outcome is a row labelled
   * `legacy` instead of `official`.
   */
  const OFFICIAL_MODELS = new Set([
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
   * Ids that are internal plumbing, not a model a user picks in the chat picker.
   *
   * Measured against this machine's live directory (2026-11-30): title rewriting,
   * input optimisation, the fast-apply edit path, and the helper agents the
   * client runs behind the scenes all advertise themselves as callable models.
   * They bill credits but answering "which model should I use" is not a question
   * any of them can be an answer to.
   */
  const INTERNAL_MODEL_IDS = new Set([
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

  /**
   * What one catalog row is, and what it costs.
   *
   * Three facts decide the row, all of them measured rather than guessed:
   *
   * 1. WHERE IT COMES FROM. `custom_model_*` is the prefix Trae CN uses for a
   *    model the USER wired up with their own API key (docs.trae.cn/ide_custom-models).
   *    Those are not Trae CN's own models, and the billing doc is explicit:
   *    calling a custom model costs no credits at all. Everything else came from
   *    the CN directory itself.
   *
   * 2. WHETHER IT IS OFFICIAL. `official` = listed in the built-in model docs,
   *    `legacy` = still served by CN but no longer listed, `internal` = plumbing.
   *
   * 3. WHAT IT COSTS. `creditRate` is `features.consumption_rate.data.rate`, the
   *    credits per million tokens. An ABSENT rate means "upstream did not state
   *    one", never "free" — every live parse path guards the rate with `> 0`.
   *
   * The `member` branch (`features.activity_discount.member`) is a MEMBER
   * DISCOUNT, not a subscription-only gate: on this machine exactly two models
   * carry it, and those two are precisely the pair the pricing page discounts to
   * 2.5折 for members. So it is surfaced as `memberRate`, and the row's tier says
   * `member` when that discount exists and `credit` when it does not — both of
   * which still bill credits.
   */
  /** Whether a live catalog row is on Trae CN's official built-in roster. */
  const isOfficialModel = (model) => {
    const id = String(model?.id ?? "");
    if (id.startsWith("custom_model")) return false;
    if (INTERNAL_MODEL_IDS.has(id)) return false;
    const name = typeof model?.name === "string" ? model.name : id;
    return OFFICIAL_MODELS.has(name);
  };

  // Delegates to ./lib/decisions.js — the cost rules are tested there.
  const modelEconomics = (model) => sharedModelEconomics(model);

  const fallbackCatalog = () => {
    try {
      const rows = trae?.fallbackModelsFor?.(REGION);
      return Array.isArray(rows) ? rows : [];
    } catch {
      return [];
    }
  };

  /**
   * The models the pickers should offer right now.
   *
   * Before the first successful directory discovery the plugin only has the
   * built-in fallback list, which shares almost no ids with a real selection.
   * Filtering that guess by the selection would leave a provider with zero models
   * — it would vanish from the pickers entirely, which is worse than briefly
   * showing a model that is about to be filtered out once discovery lands.
   */
  const visibleModels = () => {
    // An explicit empty list means "offer none" and must stay empty even before
    // the first discovery — that is the one case where showing the fallback would
    // silently override the user.
    if (modelSelection !== undefined && modelSelection.length === 0) return [];
    const base = fullModels.length === 0 ? fallbackCatalog() : fullModels;
    // `officialModelsOnly` keeps the pickers to the vendor's own built-in roster.
    // It drops three groups that are not a "pick this to chat" choice: models the
    // user wired up with their own key, the client's internal helpers, and retired
    // built-ins that Trae still serves but no longer lists.
    //
    // Filtering happens HERE, not at discovery, so the settings page can still
    // show every row and explain why a row is not offered.
    const offered =
      config.officialModelsOnly === false ? base : base.filter((model) => isOfficialModel(model));
    if (modelSelection === undefined) return offered;
    const allowed = new Set(modelSelection);
    return offered.filter((model) => allowed.has(model.id));
  };

  /**
   * Push the current selection into the catalog the shim reads.
   *
   * `TraeCatalog.set()` rejects an empty list, and an empty list is exactly what
   * "unticked everything" means, so the catalog keeps its last non-empty contents
   * in that case. Adapters read {@link adapterCatalog} (the filtered view) instead,
   * so a provider with every model disabled really does offer none.
   */
  const applyCatalog = () => {
    if (catalog === undefined) return false;
    const visible = adapterCatalog.current();
    const signature = `${modelSelection === undefined ? "*" : modelSelection.join(",")}\n${catalogSignature(visible)}`;
    if (signature === catalogSignatureValue) return false;
    catalogSignatureValue = signature;
    if (visible.length > 0) catalog.set(visible);
    for (const entry of adapters) entry.adapter.invalidate?.();
    for (const entry of adapters) ctx.emit("llm/models-updated", entry.provider);
    return true;
  };

  /** What createTraeAdapter sees: filtered models with the user's context/image choices. */
  const adapterCatalog = {
    current: () =>
      trae.applyImageSelection(visibleModels(), imageModelIds).map((model) => {
        const selectedEffort = thinkingEfforts[model.id];
        const supported = model.reasoning?.supported ?? [];
        const effectiveDefaultEffort = supported.includes(selectedEffort) ? selectedEffort : model.reasoning?.defaultEffort;
        return {
          ...model,
          contextWindow: servedContextOf(model),
          ...(model.reasoning === undefined
            ? {}
            : { reasoning: { ...model.reasoning, ...(effectiveDefaultEffort === undefined ? {} : { defaultEffort: effectiveDefaultEffort }) } }),
        };
      }),
  };

  // ---- daily check-in ----------------------------------------------------

  /**
   * Today's check-in, per account.
   *
   * Trae counts the day in Beijing time and keys the reward slot on the
   * `x-device-id` header. Now that every account signs in from its own profile it
   * also has its own device id, so each account gets its own slot instead of all
   * of them racing for one machine-wide slot.
   */
  const checkinPath = join(home, `.trae-multi-checkin.${REGION}.json`);
  const BEIJING_OFFSET_MS = 8 * 60 * 60 * 1000;
  const SETTLED = new Set(["claimed", "already", "device-blocked", "disabled"]);

  const dayKey = () => new Date(Date.now() + BEIJING_OFFSET_MS).toISOString().slice(0, 10);

  let checkinState = { day: "", entries: {}, failures: 0 };

  const loadCheckinState = () => {
    try {
      const parsed = JSON.parse(readFileSync(checkinPath, "utf8"));
      if (parsed !== null && typeof parsed === "object") {
        checkinState = {
          day: typeof parsed.day === "string" ? parsed.day : "",
          entries: parsed.entries !== null && typeof parsed.entries === "object" ? parsed.entries : {},
          failures: Number.isFinite(parsed.failures) ? parsed.failures : 0,
          ...(typeof parsed.lastRunAt === "string" ? { lastRunAt: parsed.lastRunAt } : {}),
        };
      }
    } catch {
      /* first run */
    }
  };

  const saveCheckinState = () => {
    try {
      writeFileSync(checkinPath, `${JSON.stringify(checkinState, null, 2)}\n`, "utf8");
    } catch (error) {
      trace(`cannot persist the check-in state (${error?.message})`);
    }
  };

  const checkinFor = (accountId) => (checkinState.day === dayKey() ? checkinState.entries?.[accountId] : undefined);

  /**
   * The `x-device-id` a check-in for this account carries.
   *
   * It has to be the account's own LOGIN device id — the one a real Trae client
   * signed in with. A synthesized id is refused with `9074` every time: measured
   * 2026-11-28 on one token inside one minute, a derived hash
   * (`sha256("trae-checkin\0<device>\0<account>")`, the rule the Trae protocol
   * applies through its perAccountCheckinDevice option) and two freshly generated
   * ids all answered `9074 当前参与用户太多`, while a device id a real client had
   * registered answered `code 0` for that same account.
   *
   * So deriving an id is not a way around the one-slot-per-device rule; it only
   * replaces a truthful `9095` with a misleading "upstream busy". Every account
   * here signs in on its own profile, so its own device id already is a private
   * slot — that is what makes both accounts claimable on one machine.
   */
  const checkinDeviceIdFor = async (accountId) => {
    try {
      return (await identityFor(accountId))?.deviceId ?? "";
    } catch {
      return "";
    }
  };

  const usageClientFor = (accountId) =>
    new trae.TraeUsageClient({
      credential: () => store.resolveCredentialOf(accountId),
      deviceId: () => checkinDeviceIdFor(accountId),
    });

  /**
   * Credit balance cache, keyed by account id.
   *
   * Credits move whenever anyone calls a model — including from the Trae client
   * itself — so a reading is only ever "as of now". The cache exists to keep the
   * composer badge from opening an upstream request on every render: the page
   * sends a reading younger than `CREDITS_FRESH_MS` straight back, and a stale one
   * is re-read in the background while the old number is still shown.
   */
  const CREDITS_FRESH_MS = 60_000;
  const creditsByAccount = new Map();

  /**
   * Read one account's balance from trae.cn.
   *
   * `summary.totalAmount` is what upstream says the account is entitled to and
   * `consumedAmount` is what has been spent, so the remaining balance is the
   * difference. That subtraction is done HERE rather than in the page: a page that
   * received both numbers would have to know which way round they go, and getting
   * it wrong would show a balance that silently grows as the user spends.
   *
   * Never throws: a dead credential must not blank out every other account's
   * badge. A failure is recorded with its reason and reported as no reading.
   */
  const readCredits = async (accountId, { force = false } = {}) => {
    const cached = creditsByAccount.get(accountId);
    if (!force && cached !== undefined && Date.now() - cached.atMs < CREDITS_FRESH_MS) return cached;
    const client = usageClientFor(accountId);
    try {
      const snapshot = await client.snapshot();
      const total = Number(snapshot?.summary?.totalAmount ?? 0);
      const consumed = Number(snapshot?.summary?.consumedAmount ?? 0);
      const remaining = Math.max(0, total - consumed);
      const reading = {
        accountId,
        atMs: Date.now(),
        at: new Date().toISOString(),
        total,
        consumed,
        remaining,
        ratio: typeof snapshot?.summary?.consumptionRatio === "number" ? snapshot.summary.consumptionRatio : undefined,
        isCreditsBilling: snapshot?.isCreditsBilling === true,
        inTrial: snapshot?.inTrial === true,
        packs: Array.isArray(snapshot?.packs)
          ? snapshot.packs.map((pack) => ({
              label: typeof pack?.displayDesc === "string" ? pack.displayDesc : undefined,
              limit: pack?.creditsLimit,
              consumed: pack?.consumedCredits,
              endTimeMs: pack?.endTimeMs,
            }))
          : [],
      };
      creditsByAccount.set(accountId, reading);
      trace(`credits ${accountId.slice(0, 8)}: ${remaining} left of ${total}`);
      return reading;
    } catch (error) {
      const failure = { accountId, atMs: Date.now(), at: new Date().toISOString(), error: error?.message ?? String(error) };
      creditsByAccount.set(accountId, failure);
      trace(`credits ${accountId.slice(0, 8)} failed: ${failure.error}`);
      return failure;
    }
  };

  /**
   * Pull every account's balance once, in the background.
   *
   * Automatic selection needs a ranking, and the ranking needs balances. Doing this
   * at startup means the first request already bills the right account instead of
   * falling back to "the first one in the list". Never awaited by provider
   * registration: a slow upstream must not delay serving models.
   */
  const warmCredits = async () => {
    for (const account of accounts) {
      try {
        await readCredits(account.id, { force: false });
      } catch {
        /* readCredits already records the failure */
      }
    }
  };

  /**
   * Claim today's reward for one account.
   *
   * Never throws: a round visits every account and one dead credential must not
   * stop the rest. The outcome names what actually happened, because "the day was
   * already claimed", "the upstream refused" and "the request never arrived" are
   * three different answers and only one of them is a failure worth retrying.
   */
  const runCheckin = async (account) => {
    const at = new Date().toISOString();
    const client = usageClientFor(account.id);
    try {
      const status = await client.checkinStatus();
      if (status.enabled === false) {
        return { accountId: account.id, at, outcome: "disabled", message: "签到活动未开启" };
      }
      if (status.checkedIn === true) {
        return { accountId: account.id, at, outcome: "already", credits: status.credits, message: `今日已签到（${status.credits} 积分）` };
      }
      let claimed = await client.claimCheckin();
      // 9074 is upstream back-pressure rather than a refusal, and it clears within
      // seconds. The Trae protocol retries twice five seconds apart for the same
      // reason; a single tap here would otherwise report "busy" for a slot that is
      // actually free.
      for (let attempt = 0; claimed.code === 9074 && attempt < 2; attempt += 1) {
        await new Promise((resolve) => setTimeout(resolve, 5_000));
        claimed = await client.claimCheckin();
      }
      if (claimed.claimed === true) {
        let credits = status.credits;
        try {
          credits = (await client.checkinStatus()).credits;
        } catch {
          /* the claim already happened; the re-read is cosmetic */
        }
        return { accountId: account.id, at, outcome: "claimed", credits, message: `签到成功（${credits} 积分）` };
      }
      if (claimed.code === 9095) {
        return { accountId: account.id, at, outcome: "device-blocked", message: "本机今日名额已被占用（9095）" };
      }
      if (claimed.code === 9004) {
        return { accountId: account.id, at, outcome: "no-device", message: "上游要求设备标识（9004）" };
      }
      if (claimed.code === 9074) {
        // Upstream back-pressure ("too many participants right now"), not a
        // refusal: it is deliberately absent from SETTLED so the next round retries.
        return { accountId: account.id, at, outcome: "busy", message: "上游繁忙，稍后重试（9074）" };
      }
      return {
        accountId: account.id,
        at,
        outcome: "refused",
        code: claimed.code,
        message: claimed.message !== "" ? claimed.message : `上游拒绝（${claimed.code}）`,
      };
    } catch (error) {
      return { accountId: account.id, at, outcome: "failed", message: error?.message ?? String(error) };
    }
  };

  let checkinRunning;

  /**
   * One round over the accounts that still need today's claim.
   *
   * `force` exists for the page's button: a manual tap re-asks even for accounts
   * already settled, so "did that really work?" has an answer. The timer never
   * forces, so an idle day costs no upstream calls.
   */
  const runCheckinRound = async (options) => {
    const force = options?.force === true;
    if (checkinRunning !== undefined) return checkinRunning;
    checkinRunning = (async () => {
      if (checkinState.day !== dayKey()) {
        checkinState = { day: dayKey(), entries: {}, failures: 0 };
      }
      const results = [];
      for (const account of accounts) {
        const previous = checkinState.entries[account.id];
        if (!force && previous !== undefined && SETTLED.has(previous.outcome)) continue;
        const result = await runCheckin(account);
        checkinState.entries[account.id] = result;
        results.push(result);
        trace(`check-in ${String(account.id).slice(0, 8)}: ${result.outcome} ${result.message ?? ""}`);
      }
      checkinState.failures = Object.values(checkinState.entries).filter(
        (entry) =>
          entry?.outcome === "failed" ||
          entry?.outcome === "refused" ||
          entry?.outcome === "no-device" ||
          entry?.outcome === "busy",
      ).length;
      checkinState.lastRunAt = new Date().toISOString();
      saveCheckinState();
      persist();
      return { day: checkinState.day, results, checkin: checkinState };
    })();
    try {
      return await checkinRunning;
    } finally {
      checkinRunning = undefined;
    }
  };

  const identity = async () => {
    try {
      const candidates = trae
        .traeStorageCandidates()
        .filter((item) => item.source === "desktop" && trae.regionOfEdition(item.edition) === REGION);
      const resolved = await trae.resolveTraeIdentity(candidates, REGION);
      status.trae.identity = "desktop";
      return resolved;
    } catch (error) {
      trace(`falling back to a generated device identity (${error?.message})`);
      status.trae.identity = "generated";
      return deviceIdentity();
    }
  };

  /**
   * The identity to present for ONE account.
   *
   * A refresh token is only exchangeable by the exact device identity that minted
   * it: the same DeviceID with a different keypair answers 401 code 20403 "Token
   * device not match." That identity lives in the Trae profile the account signed
   * in on, so it is recorded from that directory (see `scanClients()` below) and
   * replayed here. Only an account that never came from a profile falls back to
   * this machine's identity, which is the same thing for the default install.
   */
  const identityFor = async (accountId) => {
    const recorded = identityByAccount.get(accountId);
    if (recorded !== undefined) return recorded;
    return identity();
  };

  const resolveAttachments = () => {
    try {
      return ctx.get("attachments");
    } catch {
      return undefined;
    }
  };

  const displayNameOf = (account) =>
    account?.accountName ? `Trae CN · ${account.accountName}` : `Trae CN · ${String(account?.id ?? "").slice(0, 8)}`;

  /**
   * Every Trae user-data directory this plugin is willing to look at.
   *
   * The plugin owns this list instead of borrowing another plugin's account file:
   * a Trae install keeps exactly ONE live login, and the only way several accounts
   * coexist on one machine is one user-data directory per account. So "which
   * accounts does this host have" is really "which Trae data directories exist".
   *
   * Three sources, deduped in this order — the signed-in install first, because
   * that is the one whose login is live right now:
   *   1. the default per-user install directories of the CN client;
   *   2. the profile directories this plugin is configured to know about (the
   *      Config list plus whatever the settings page added);
   *   3. every child of `$DSH_HOME/trae-multi/profiles`, the layout this plugin's
   *      own launcher helper uses, plus any extra roots from `scanRoots`.
   */
  const localTraeDirs = () => {
    const dirs = [];
    const push = (dir) => {
      if (typeof dir !== "string" || dir.trim() === "") return;
      const normalized = dir.trim().replace(/[\\/]+$/, "");
      // Two spellings of one directory must not become two accounts: the
      // settings page stores "/" paths while `join()` yields "\", so compare
      // with the separator folded and, on Windows, the case folded too.
      const key = (value) => (process.platform === "win32" ? value.replace(/[\\/]+/g, "\\").toLowerCase() : value);
      const wanted = key(normalized);
      if (!dirs.some((existing) => key(existing) === wanted)) dirs.push(normalized);
    };

    // The CN client's own per-user directories. Two spellings because an
    // installer may register `Trae CN` (win32DirName) or the lowercase
    // applicationName; Windows paths are case-insensitive but the two names
    // are genuinely different strings here, and push() dedupes by lowercase.
    const roaming = [process.env["APPDATA"], join(homedir(), "AppData", "Roaming")].filter(
      (value) => typeof value === "string" && value !== "",
    );
    for (const root of roaming) {
      for (const name of ["Trae CN", "trae-cn"]) push(join(root, name));
    }
    // macOS and Linux spellings, so the same scanner works off Windows.
    push(join(homedir(), "Library", "Application Support", "Trae CN"));
    push(join(process.env["XDG_CONFIG_HOME"] ?? join(homedir(), ".config"), "Trae CN"));

    for (const dir of profileDirs()) push(dir);

    const roots = [
      join(home, "trae-multi", "profiles"),
      ...(Array.isArray(config.scanRoots) ? config.scanRoots.filter((item) => typeof item === "string") : []),
    ];
    for (const root of roots) {
      try {
        for (const entry of readdirSync(root, { withFileTypes: true })) {
          if (entry.isDirectory()) push(join(root, entry.name));
        }
      } catch {
        /* the root does not exist on this machine */
      }
    }
    return dirs;
  };

  /**
   * Read every signed-in account the local Trae client(s) hold.
   *
   * A Trae profile keeps its login in `User/globalStorage/storage.json` together
   * with the device identity that login was minted on. Both MUST come from the
   * same directory: a refresh token is only exchangeable by the device that owns
   * it (another id answers `401` `code 20403 Token device not match.`), and the
   * gateway keeps one live session per device — which is exactly why one profile
   * per account is the only way to keep several signed in at once.
   *
   * Every recognised login is written into this plugin's own account pool and its
   * identity recorded, so `identityFor()` can replay it on every request and
   * refresh. The scan is purely additive: a directory that cannot be read is
   * reported with its reason and skipped, never allowed to erase existing rows.
   */
  /** Where a mirrored login lives inside the plugin's own profile tree. */
  /** Where the user's pinned account is persisted (empty = automatic). */
  const accountChoicePath = join(home, `.trae-multi-account.${REGION}.json`);
  /** The Config-declared pin (static; the page writes `persistedAccountId`). */
  const configPreferredAccountId = typeof config.preferredAccountId === "string" ? config.preferredAccountId : "";
  /** The page-chosen pin, loaded at startup; "" means automatic. */
  let persistedAccountId = "";

  const loadAccountChoice = () => {
    try {
      const parsed = JSON.parse(readFileSync(accountChoicePath, "utf8"));
      if (typeof parsed?.accountId === "string") persistedAccountId = parsed.accountId;
      trace(`restored the pinned account: ${persistedAccountId === "" ? "automatic" : persistedAccountId.slice(0, 8)}`);
    } catch {
      /* first run: automatic */
    }
  };

  const saveAccountChoice = (accountId) => {
    persistedAccountId = typeof accountId === "string" ? accountId : "";
    try {
      writeFileSync(accountChoicePath, `${JSON.stringify({ accountId: persistedAccountId }, null, 2)}\n`, "utf8");
    } catch (error) {
      trace(`cannot persist the pinned account (${error?.message})`);
    }
  };

  /** The account id the user pinned on the page; "" means "choose automatically". */
  const chosenAccountId = () => {
    const pinned = typeof configPreferredAccountId === "string" ? configPreferredAccountId : "";
    return pinned !== "" ? pinned : persistedAccountId;
  };

  /**
   * Credits expiring soon, per account.
   *
   * WHY A WINDOW. A balance is not one number: each "pack" carries its own expiry,
   * and the parts that die soonest are the only ones whose ordering matters. Anything
   * beyond the lookout window is treated as safe, so the client is not steered by a
   * pack expiring in three months.
   *
   * Lookout windows are 1 day and 3 days: past three days the balance is treated as
   * safe, so the client is never steered by a pack expiring months out.
   *
   * `remaining` per pack is `creditsLimit - consumedCredits`; a pack with no limit
   * (the plain "免费" grant) is skipped because it cannot be valued from this data.
   */
  const CREDIT_WINDOWS_MS = SHARED_CREDIT_WINDOWS_MS;

  // Delegates to ./lib/decisions.js — the expiry rule is tested there.
  const expiringOf = (reading, windowMs) => sharedExpiringOf(reading, windowMs);

  /** Ranking input for the client: expiring-soon amounts plus total remaining. */
  const creditRanking = () => {
    const out = {};
    for (const account of accounts) {
      const reading = creditsByAccount.get(account.id);
      if (reading === undefined || reading.error !== undefined) continue;
      out[account.id] = {
        expiring: expiringOf(reading, CREDIT_WINDOWS_MS[1]),
        expiring1d: expiringOf(reading, CREDIT_WINDOWS_MS[0]),
        expiring3d: expiringOf(reading, CREDIT_WINDOWS_MS[1]),
        remaining: reading.remaining,
      };
    }
    return out;
  };

  /**
   * Which account serves right now, and why.
   *
   * Three answers a page has to be able to tell apart: a pinned account, the
   * automatic winner (most credits expiring within 3 days, then the biggest
   * balance), and "nothing usable".
   */
  // Delegates to ./lib/decisions.js — the ranking rule is tested there. Note the
  // inherited behaviour: when every balance is unreadable the answer is
  // `undefined` rather than "the first account", because billing an account whose
  // balance nobody could read is the mistake worth avoiding.
  const activeAccount = () => sharedActiveAccountOf({ accounts, pinned: chosenAccountId(), readings: creditsByAccount });

  const mirrorRoot = () => join(home, "trae-multi", "profiles");

  /**
   * Copy a Trae client's login into the plugin's own profile tree.
   *
   * WHY A MIRROR AT ALL. The client keeps exactly ONE live login in its own
   * directory, and the next sign-in there overwrites it. The plugin must own a copy
   * per account for two reasons: several accounts can then coexist, and a client
   * sign-in can no longer pull the credential out from under a request. The mirror
   * is the source of truth for billing — the client directory is only the intake.
   *
   * WHAT MUST BE COPIED. `storage.json` carries BOTH the credential and the device
   * identity (`iCubeAuthInfo://icube-dc:<id>` plus the signing keypair). Copying the
   * credential without the identity produces a login that cannot refresh
   * (`401 20403 Token device not match`), so the whole file is copied verbatim
   * rather than a credential being re-serialised.
   *
   * Returns the mirror directory, or undefined when the copy could not be made.
   */
  const mirrorLogin = (sourceDir, accountId, name) => {
    try {
      const source = join(sourceDir, "User", "globalStorage", "storage.json");
      if (!existsSync(source)) return undefined;
      const slug = `${String(name ?? accountId).replace(/[^\p{L}\p{N}._-]+/gu, "-").replace(/^-+|-+$/g, "") || "account"}-${accountId.slice(0, 8)}`;
      const target = join(mirrorRoot(), slug);
      const targetFile = join(target, "User", "globalStorage", "storage.json");
      if (targetFile === source) return target;
      mkdirSync(join(target, "User", "globalStorage"), { recursive: true });
      writeFileSync(targetFile, readFileSync(source, "utf8"), { encoding: "utf8", mode: 0o600 });
      trace(`mirrored ${name ?? accountId.slice(0, 8)} into ${target}`);
      return target;
    } catch (error) {
      trace(`cannot mirror the login of ${name ?? accountId} (${error?.message ?? String(error)})`);
      return undefined;
    }
  };

  const scanClients = async () => {
    if (config.scanLocalSignins === false) return { found: [], scanned: [], skipped: [] };
    const dirs = localTraeDirs();
    const found = [];
    const scanned = [];
    const skipped = [];
    /** Probe paths that do not exist on this machine; not a failure, not skipped. */
    const absent = [];
    /**
     * One account can be signed in on several devices — the same person on the
     * default install and on their own profile. Both logins share one account id
     * (`edition` + `userId`), but they are DIFFERENT credentials minted on
     * DIFFERENT devices, and only the matching device can refresh its own token.
     *
     * So for each account id exactly one login may enter the pool; the rest are
     * reported as duplicates instead of silently overwriting the identity of the
     * login that was scanned a moment earlier. The winner is the one whose token
     * lives longest, because that is the copy which keeps working without a
     * refresh — and a refresh is the thing that breaks when the identity is wrong.
     */
    const chosen = new Map();
    for (const dir of dirs) {
      const storage = join(dir, "User", "globalStorage", "storage.json");
      if (!existsSync(storage)) {
        // Two very different things shared one bucket here, and the count then read
        // as "2 of 6 directories failed". A path that does not exist on this machine
        // was never a candidate: the scanner probes the macOS and Linux spellings on
        // every platform, so on Windows three of the six paths are absent by
        // construction. Absent paths are recorded separately and do not count
        // against the user.
        if (existsSync(dir)) skipped.push({ dir, reason: "no storage.json — sign in there once" });
        else absent.push(dir);
        continue;
      }
      let raw;
      let document;
      try {
        const text = readFileSync(storage, "utf8");
        raw = trae.parseTraeStorageDocument(text);
        // The credential blob is not the whole document: the device entries sit
        // beside it, one key per `iCubeAuthInfo://icube-dc:` value. Read the same
        // text twice rather than re-reading the file, so one login can never be
        // judged from two different snapshots.
        document = JSON.parse(text);
      } catch (error) {
        skipped.push({ dir, reason: `cannot read the login (${error?.message ?? String(error)})` });
        continue;
      }
      if (raw === undefined || raw === null) {
        skipped.push({ dir, reason: "storage.json holds no usable login" });
        continue;
      }
      const normalized = trae.normalizeTraeCredential(raw, "cn", "dsh");
      if (normalized === undefined || normalized.accessToken === undefined) {
        skipped.push({ dir, reason: "login could not be normalized" });
        continue;
      }
      // Only the CN service is served here. An international install in the same
      // app-name family must not be mistaken for a CN account.
      let region;
      try {
        region = trae.regionOfCredential(normalized);
      } catch {
        region = undefined;
      }
      if (region !== undefined && region !== REGION) {
        skipped.push({ dir, reason: `credential belongs to the ${region} service, not ${REGION}` });
        continue;
      }
      let identity;
      try {
        identity = await trae.resolveTraeIdentity([{ edition: "cn", path: storage, source: "desktop" }], "cn");
      } catch (error) {
        skipped.push({ dir, reason: `cannot read the device identity (${error?.message ?? String(error)})` });
        continue;
      }
      const accountId = accountIdOf(normalized);
      const name = normalized.accountName ?? accountId.slice(0, 8);
      // How much the device id read from THIS copy can be trusted. A copy whose
      // storage names several device entries cannot be attributed to the
      // credential beside it, and the identity reader then falls back to a UUID
      // the upstream has never seen (check-in 9074, refresh 20403). Recorded per
      // copy so duplicates are settled by identity quality instead of by
      // whichever directory the scan reached first.
      const confidence = deviceIdentityConfidence(document);
      // Whether this copy can renew its own access token. The current refresh
      // contract signs a proof with the install's device keypair; without one
      // there is nothing to sign and the request is not even attempted. An
      // access token that outlives its refreshability is a dead end, so this
      // outranks expiry when choosing between two logins for one account.
      const refreshable = identity.deviceKeyPair !== undefined;
      trace(`scanned ${dir}: ${name} (device ${identity.deviceId}, identity ${confidence}, ${refreshable ? "refreshable" : "cannot refresh"})`);
      // Mirror the client's login into the plugin's own tree and bill from there.
      // A directory already inside the mirror is its own source; only outside
      // directories (the client install) are copied in.
      //
      // Compare with normalised separators: `localTraeDirs()` can yield `C:/...`
      // while `mirrorRoot()` is built with `join()` and carries `C:\...`. A raw
      // `startsWith` then reports every mirror directory as "outside", so the
      // scanner re-mirrors a mirror into itself.
      const insideMirror = normalizeForCompare(dir).startsWith(normalizeForCompare(mirrorRoot()));
      const billedDir = insideMirror ? dir : mirrorLogin(dir, accountId, name);
      if (billedDir === undefined) {
        skipped.push({ dir, reason: `cannot mirror this login into ${mirrorRoot()}` });
        continue;
      }
      const previous = chosen.get(accountId);
      if (previous !== undefined) {
        // A copy that can renew itself wins, then the cleaner identity, and only
        // then the longer expiry. See `prefersCandidate` for why expiry is last:
        // ranking by it kept the one copy in the pool that could never refresh.
        if (prefersCandidate(
          { expiresAtMs: normalized.expiresAtMs, confidence, refreshable },
          {
            expiresAtMs: previous.credential.expiresAtMs,
            confidence: previous.confidence,
            refreshable: previous.refreshable,
          },
        )) {
          skipped.push({
            dir: previous.dir,
            reason: `duplicate login for ${name} (account ${accountId.slice(0, 8)}) — superseded by ${dir}, which can ${refreshable ? "refresh itself" : "not refresh"} with a ${confidence} device identity`,
          });
        } else {
          skipped.push({
            dir,
            reason: `duplicate login for ${name} (account ${accountId.slice(0, 8)}) — the copy in ${previous.dir} can ${previous.refreshable ? "refresh itself" : "not refresh"} with a ${previous.confidence} device identity`,
          });
          continue;
        }
      }
      chosen.set(accountId, { dir: billedDir, sourceDir: dir, credential: normalized, identity, confidence, refreshable, name });
    }

    for (const [accountId, entry] of chosen) {
      identityByAccount.set(accountId, entry.identity);
      profileByAccount.set(accountId, entry.dir);
      scanned.push({ dir: entry.dir, sourceDir: entry.sourceDir, accountId, name: entry.name, mirrored: entry.sourceDir !== entry.dir });
      found.push(entry.credential);
    }
    if (found.length > 0) {
      await store.importAccounts(found);
      saveIdentities();
      trace(`pool now has ${found.length} account(s) from ${dirs.length} Trae director(ies)`);
    }
    // `present` is the number a user cares about: how many Trae data directories
    // exist here. `probed` keeps the raw candidate count for diagnostics.
    const present = dirs.length - absent.length;
    status.scan = {
      at: new Date().toISOString(),
      dirs: dirs.length,
      present,
      absent,
      found: scanned,
      skipped,
    };
    return { found, scanned, skipped, absent, present, probed: dirs.length };
  };

  /** Read the account list from the local Trae client(s). */
  const readAccounts = async () => {
    await scanClients();
    const list = await store.accounts();
    status.accounts = list.map((account) => ({
      id: account.id,
      name: account.accountName,
      edition: account.edition,
      provider: providerIdOf(account.id),
      tokenExpiresAt: account.tokenExpiresAtMs === undefined ? undefined : new Date(account.tokenExpiresAtMs).toISOString(),
    }));
    persist();
    return list;
  };

  /** Discover the shared model catalog, tolerating accounts that are currently unusable. */
  /**
   * The auto-refresh interval, resolved once so the timer and a manual refresh
   * agree on it. One minute is the floor: a typo must not become a request loop.
   */
  const refreshEveryMs = Math.max(60_000, (config.refreshIntervalMinutes ?? 120) * 60_000);

  /** Record when the next automatic refresh is due. */
  const noteNextRefresh = (from = Date.now()) => {
    status.catalog = { ...(status.catalog ?? {}), nextRefreshAt: new Date(from + refreshEveryMs).toISOString() };
  };

  const refreshCatalog = async (signal) => {
    if (refreshing !== undefined) return refreshing;
    refreshing = (async () => {
      const chatFunctions = trae.TRAE_CHANNEL_PRIORITY[REGION];
      const failures = [];
      for (const account of accounts) {
        const short = account.id.slice(0, 8);
        const credential = () => store.resolveCredentialOf(account.id);
        const client = new trae.TraeSoloUpstreamClient({
          credential,
          identity: () => identityFor(account.id),
          log: (message, detail) => trace(`[${short}] ${message} ${detail === undefined ? "" : JSON.stringify(detail)}`),
        });
        const remoteCatalog = new trae.TraeSoloRemoteCatalogClient({
          credential,
          log: (message, detail) => trace(`[${short}] ${message} ${detail === undefined ? "" : JSON.stringify(detail)}`),
        });
        const [remoteResult, wireResult] = await Promise.allSettled([
          remoteCatalog.fetchModels(signal),
          client.fetchModels(signal),
        ]);
        if (wireResult.status === "rejected") {
          failures.push(`${short}: ${wireResult.reason?.message ?? String(wireResult.reason)}`);
          continue;
        }
        const rows = wireResult.value;
        if (!Array.isArray(rows) || rows.length === 0) {
          failures.push(`${short}: empty directory`);
          continue;
        }
        let metadataError;
        let merged;
        if (remoteResult.status === "fulfilled" && Array.isArray(remoteResult.value) && remoteResult.value.length > 0) {
          try {
            merged = trae.mergeTraeModelSources(remoteResult.value, rows, { allowTenantConfigured: false });
          } catch (error) {
            metadataError = error?.message ?? String(error);
          }
        } else {
          metadataError = remoteResult.status === "rejected"
            ? remoteResult.reason?.message ?? String(remoteResult.reason)
            : "remote model directory was empty";
        }
        const metadataSource = merged === undefined ? "wire-fallback" : "remote+wire";
        if (merged === undefined) {
          trace(`[${short}] remote model metadata unavailable; using the wire catalogue (${metadataError})`);
          merged = rows.map((row) => ({ ...row, wireFunction: row.wireFunction ?? row.function, wireMetadata: row }));
        }
        const callable = trae.withChatCallableFunctions(merged, chatFunctions);
        const ordered = trae.orderTraeModels(callable, REGION);
        const visible = trae.sanitizeCatalog(ordered);
        if (visible.length === 0) {
          failures.push(`${short}: no callable model`);
          continue;
        }
        const targets = trae.wireTargetsOf(visible);
        wire = { byId: targets.byId, byName: targets.byName };
        // Keep the whole discovered directory: the selection filter is applied on
        // top of it, so unticking a model must not shrink what a later refresh can
        // offer once it is ticked again.
        fullModels = visible;
        status.failures = failures;
        status.catalog = {
          ...status.catalog,
          models: visibleModels().length,
          discovered: visible.length,
          viaAccount: short,
          metadataSource,
          ...(metadataError === undefined ? { metadataError: undefined } : { metadataError: String(metadataError).slice(0, 300) }),
          refreshedAt: new Date().toISOString(),
        };
        saveModelCatalog();
        if (applyCatalog()) trace(`catalog refreshed with ${visibleModels().length}/${visible.length} model(s) via ${short}`);
        if (failures.length > 0) trace(`catalog discovery skipped unusable accounts: ${failures.join("; ")}`);
        persist();
        return visible;
      }
      status.failures = failures;
      if (fullModels.length === 0) fullModels = fallbackCatalog();
      status.catalog = {
        ...status.catalog,
        models: visibleModels().length,
        discovered: fullModels.length,
        refreshedAt: new Date().toISOString(),
      };
      persist();
      trace(`no account could provide a model catalog (${failures.join("; ")})`);
      return undefined;
    })();
    try {
      return await refreshing;
    } finally {
      refreshing = undefined;
    }
  };

  const wireResolver = (displayId) => {
    if (typeof displayId !== "string") return undefined;
    return wire.byId.get(displayId) ?? wire.byName.get(displayId.trim().toLowerCase());
  };

  /**
   * Send one tiny request through every route at the same time and record which
   * account answered each. Triggered by creating `$DSH_HOME/.trae-multi-selftest`
   * (the marker is removed afterwards), so it never spends quota on a normal start.
   */
  const selfTest = async () => {
    const marker = join(home, ".trae-multi-selftest");
    if (!existsSync(marker)) return;
    let request;
    try {
      request = readFileSync(marker, "utf8").trim();
    } catch {
      return;
    }
    if (request !== "") return;
    try {
      writeFileSync(marker, "running", "utf8");
    } catch {
      /* best effort */
    }
    const model = catalog.current()[0]?.id;
    if (model === undefined || shim === undefined) return;
    const routeLabels = adapters.map((entry) => entry.provider);
    const startedAt = Date.now();
    const results = await Promise.all(
      routeLabels.map(async (label) => {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 30_000);
        const started = Date.now();
        try {
          const response = await fetch(`${shim.baseUrl()}/v1/chat/completions`, {
            method: "POST",
            headers: {
              "content-type": "application/json",
              authorization: `Bearer ${shim.tokenOf(label)}`,
            },
            body: JSON.stringify({ model, messages: [{ role: "user", content: "ping" }], stream: true }),
            signal: controller.signal,
          });
          const text = await response.text();
          return {
            provider: label,
            status: response.status,
            ms: Date.now() - started,
            bodyHead: text.slice(0, 400),
          };
        } catch (error) {
          return { provider: label, status: 0, ms: Date.now() - started, error: error?.message };
        } finally {
          clearTimeout(timer);
        }
      }),
    );
    // A second phase: four concurrent requests on the aggregate provider, so the
    // recorded dispatch order shows the rotator actually spreading load.
    const burstStartedAt = Date.now();
    const burst = await Promise.all(
      [0, 1, 2, 3].map(async (index) => {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 60_000);
        const started = Date.now();
        try {
          const response = await fetch(`${shim.baseUrl()}/v1/chat/completions`, {
            method: "POST",
            headers: {
              "content-type": "application/json",
              authorization: `Bearer ${shim.tokenOf(AGGREGATE_PROVIDER)}`,
            },
            body: JSON.stringify({ model, messages: [{ role: "user", content: `ping ${index}` }], stream: true }),
            signal: controller.signal,
          });
          const text = await response.text();
          return {
            index,
            status: response.status,
            ms: Date.now() - started,
            ok: text.includes("chat.completion.chunk"),
            bodyHead: text.slice(0, 300),
          };
        } catch (error) {
          return { index, status: 0, ms: Date.now() - started, error: error?.message };
        } finally {
          clearTimeout(timer);
        }
      }),
    );

    status.selfTest = {
      at: new Date().toISOString(),
      totalMs: Date.now() - startedAt,
      model,
      results,
      burst: { totalMs: Date.now() - burstStartedAt, results: burst },
      rotation: rotatorClient?.stats(),
    };
    persist();
    trace(`self-test finished in ${status.selfTest.totalMs}ms: ${JSON.stringify(results.map((r) => [r.provider, r.status, r.ms]))}`);
    try {
      writeFileSync(marker, "done", "utf8");
    } catch {
      /* best effort */
    }
  };

  /** Tear down the current provider set (adapters, directory entries, shim). */
  const disposeProviders = () => {
    for (const entry of adapters) {
      try {
        entry.handle?.();
      } catch (error) {
        trace(`adapter dispose failed (${error?.message})`);
      }
    }
    adapters = [];
    try {
      directory?.();
    } catch (error) {
      trace(`directory dispose failed (${error?.message})`);
    }
    directory = undefined;
    if (shim !== undefined) {
      try {
        shim.close();
      } catch (error) {
        trace(`shim close failed (${error?.message})`);
      }
      shim = undefined;
    }
    status.providers = [];
  };

  /** Build one shim route + adapter per account, plus the aggregate provider. */
  const buildProviders = async () => {
    disposeProviders();
    if (accounts.length === 0) {
      trace("no signed-in trae.cn account; nothing registered");
      status.phase = "no-account";
      persist();
      return;
    }

    const accountRoutes = [];
    const clientsByAccount = new Map();
    for (const account of accounts) {
      const short = account.id.slice(0, 8);
      const client = new trae.TraeSoloUpstreamClient({
        credential: () => store.resolveCredentialOf(account.id),
        identity: () => identityFor(account.id),
        log: (message, detail) => trace(`[${short}] ${message} ${detail === undefined ? "" : JSON.stringify(detail)}`),
      });
      const bridge = new trae.TraeSoloBridge(client, catalog, wireResolver, (message, detail) =>
        trace(`[${short}] ${message} ${detail === undefined ? "" : JSON.stringify(detail)}`),
      );
      clientsByAccount.set(account.id, bridge);
      accountRoutes.push({ label: providerIdOf(account.id), client: bridge });
    }
    const clearFailureFor = (accountId) => {
      const short = String(accountId).slice(0, 8);
      const before = Array.isArray(status.failures) ? status.failures : [];
      const after = before.filter((line) => typeof line !== "string" || !line.startsWith(`${short}:`));
      if (after.length !== before.length) {
        status.failures = after;
        persist();
      }
    };
    let rotator;
    let aggregateRoute;
    if (config.aggregate) {
      rotator = new RotatingClient(
        [...clientsByAccount.entries()].map(([accountId, client]) => ({
          label: providerIdOf(accountId),
          accountId,
          client,
        })),
        {
          preferred: () => chosenAccountId(),
          rank: () => creditRanking(),
          onSuccess: clearFailureFor,
        },
      );
      // Try to have a balance in hand before the first request, so automatic
      // selection is not blind on a cold start. Never blocks provider registration.
      void warmCredits();
      aggregateRoute = { label: AGGREGATE_PROVIDER, client: rotator };
    }
    // Off by default: the pickers carry ONE Trae CN entry. Per-account routes
    // still stay mounted on the loopback shim so /test ("测试" / "全部测试") can
    // probe each account directly even when perAccount is false.
    const { shimRoutes, providerRoutes } = planProviderRoutes({
      accountRoutes,
      aggregateRoute,
      perAccount: config.perAccount === true,
      aggregate: Boolean(config.aggregate),
    });
    if (providerRoutes.length === 0) {
      trace("both perAccount and aggregate are disabled; nothing registered");
      status.phase = "disabled";
      persist();
      return;
    }

    rotatorClient = rotator;
    shim = trae.createTraeShim({ catalog, routes: shimRoutes, logger: ctx.logger });
    await shim.ready;
    if (stopped) {
      shim.close();
      shim = undefined;
      return;
    }

    const entries = [];
    for (const route of providerRoutes) {
      const displayName =
        route.label === AGGREGATE_PROVIDER
          ? `Trae CN (${accounts.length})`
          : displayNameOf(accounts.find((account) => providerIdOf(account.id) === route.label));
      const built = trae.createTraeAdapter({
        shim,
        // The filtered view, not the raw catalog: a model the user unticked must not
        // appear in the picker, and a catalog that cannot be emptied must not leak
        // "all models" back into a provider whose owner disabled everything.
        catalog: adapterCatalog,
        provider: route.label,
        displayName,
        secret: shim.tokenOf(route.label),
        resolveAttachments,
        defaultEfforts: () => thinkingEfforts,
      });
      try {
        const handle = ctx.llm.registerAdapter([route.label], built.adapter);
        adapters.push({ provider: route.label, adapter: built, handle });
        entries.push({ provider: route.label, displayName, settingsNs, settingsPath: [], declared: false });
      } catch (error) {
        trace(`cannot register provider ${route.label}: ${error?.message}`);
        status.lastError = `registerAdapter ${route.label}: ${error?.message}`;
      }
    }

    if (entries.length > 0) {
      try {
        directory = ctx.llm.registerConfigurableProviders(entries);
      } catch (error) {
        trace(`cannot register provider directory: ${error?.message}`);
        status.lastError = `registerConfigurableProviders: ${error?.message}`;
      }
    }
    status.providers = entries.map((entry) => ({ provider: entry.provider, displayName: entry.displayName }));
    status.phase = entries.length > 0 ? "ready" : "register-failed";
    persist();

    // Read the registry back so the recorded state describes what the host really
    // holds, not what this plugin believes it registered.
    try {
      const known = ctx.llm.listProviders().map((item) => item?.id ?? item?.provider);
      status.registered = {
        at: new Date().toISOString(),
        providersVisibleToHost: known.filter((provider) => isOurProvider(provider)),
        totalHostProviders: known.length,
      };
      const counts = {};
      for (const entry of entries) {
        try {
          counts[entry.provider] = (await ctx.llm.listModels(entry.provider)).length;
        } catch (error) {
          counts[entry.provider] = `error: ${error?.message}`;
        }
      }
      status.registered.modelCounts = counts;
    } catch (error) {
      status.registered = { at: new Date().toISOString(), error: error?.message };
    }
    persist();
    trace(`registered ${entries.length} provider(s) for ${accounts.length} account(s): ${entries.map((e) => e.provider).join(", ")}`);
  };

  /** Re-check the account set and rebuild providers only when it actually changed. */
  const sync = async () => {
    if (stopped) return;
    let next;
    try {
      next = await readAccounts();
    } catch (error) {
      trace(`cannot read accounts (${error?.message})`);
      status.lastError = `readAccounts: ${error?.message}`;
      persist();
      return;
    }
    const key = next
      .map((account) => `${account.id}:${account.accountName ?? ""}`)
      .sort()
      .join("|");
    if (key === lastAccountsKey && shim !== undefined) return;
    lastAccountsKey = key;
    accounts = next;
    await buildProviders();
    void refreshCatalog();
  };

  /** One row per account, shared by the tool and the settings page so they cannot drift. */
  const accountRows = () => {
    const stats = rotatorClient?.stats?.();
    const coolingSet = new Set(Array.isArray(stats?.cooling) ? stats.cooling : []);
    const failures = Array.isArray(status.failures) ? status.failures : [];
    const base = accounts.map((account) => {
      const short = String(account.id).slice(0, 8);
      const provider = providerIdOf(account.id);
      const failure = failures.find((line) => typeof line === "string" && line.startsWith(`${short}:`));
      const deviceId = identityByAccount.get(account.id)?.deviceId;
      const invalidDevice = typeof deviceId === "string" && deviceId !== "" && !/^\d+$/.test(deviceId);
      return {
        id: account.id,
        short,
        name: account.accountName ?? short,
        provider,
        deviceId,
        ...(invalidDevice ? { invalidDevice: true } : {}),
        profileDir: profileByAccount.get(account.id),
        cooling: coolingSet.has(provider),
        ...(account.tokenExpiresAtMs === undefined
          ? {}
          : { tokenExpiresAt: new Date(account.tokenExpiresAtMs).toISOString() }),
        ...(failure === undefined ? {} : { lastFailure: failure.slice(short.length + 2).slice(0, 300) }),
      };
    });
    const conflicts = findDeviceConflicts(base);
    return base.map((row) => {
      const peers = conflicts.byAccountId.get(row.id);
      return peers === undefined ? row : { ...row, deviceConflictWith: peers };
    });
  };

  /** Locate the local Trae CN desktop executable from host config + standard OS paths (+ Windows registry fallback). */
  const findTraeExecutable = () => {
    const candidates = traeExecutableCandidates({
      platform: process.platform,
      env: process.env,
      home: homedir(),
      configured: config.traeExecutable,
    });
    for (const candidate of candidates) {
      try {
        if (existsSync(candidate)) return candidate;
      } catch {
        /* unreadable candidate */
      }
    }
    if (process.platform === "win32") {
      for (const hive of [
        "HKCU\\Software\\Microsoft\\Windows\\CurrentVersion\\Uninstall",
        "HKLM\\Software\\Microsoft\\Windows\\CurrentVersion\\Uninstall",
      ]) {
        try {
          const output = execFileSync("reg", ["query", hive, "/s", "/f", "Trae CN.exe", "/d"], {
            encoding: "utf8",
            timeout: 2_500,
            windowsHide: true,
          });
          for (const match of output.matchAll(/REG_SZ\s+([^\r\n]+Trae CN\.exe)/gi)) {
            const candidate = match[1].trim().replace(/^"|"$/g, "");
            if (candidate !== "" && existsSync(candidate)) return candidate;
          }
        } catch {
          /* registry key absent or reg unavailable */
        }
      }
    }
    return undefined;
  };

  let lastLaunchAtMs = 0;

  /**
   * Launch Trae CN in a brand-new `--user-data-dir` profile pre-seeded with a
   * unique 16-digit `device_id`, so signing in there never kicks any existing
   * account offline. Strips `ELECTRON_*` / `NODE_OPTIONS` so the Electron child
   * opens as a real GUI window instead of inheriting `ELECTRON_RUN_AS_NODE=1`.
   */
  const launchIsolatedLogin = async ({ accountId } = {}) => {
    const now = Date.now();
    if (now - lastLaunchAtMs < 5_000) {
      const error = new Error("please wait a few seconds before launching another Trae CN login window");
      error.statusCode = 429;
      throw error;
    }
    const executable = findTraeExecutable();
    if (executable === undefined) {
      const error = new Error(
        "Trae CN desktop client not found on this machine; install Trae CN or set traeExecutable in the plugin configuration",
      );
      error.statusCode = 404;
      throw error;
    }
    const targetAccount = accountId ? accounts.find((item) => item.id === accountId) : undefined;
    if (accountId && targetAccount === undefined) {
      const error = new Error("unknown account");
      error.statusCode = 404;
      throw error;
    }

    const usedDeviceIds = new Set();
    for (const item of identityByAccount.values()) {
      if (typeof item?.deviceId === "string" && item.deviceId.trim() !== "") usedDeviceIds.add(item.deviceId.trim());
    }
    const deviceId = generateUniqueDeviceId(usedDeviceIds, (min, max) => randomInt(min, max + 1));
    const slot = safeProfileSlotName(
      targetAccount ? targetAccount.id.slice(0, 8) : "account",
      `${Date.now().toString(36)}-${randomInt(1000, 9999)}`,
    );
    const profileDir = join(mirrorRoot(), slot);
    const storageDir = join(profileDir, "User", "globalStorage");
    const storageFile = join(storageDir, "storage.json");
    mkdirSync(storageDir, { recursive: true });
    writeFileSync(storageFile, seedStorageDocument(deviceId), { encoding: "utf8", mode: 0o600 });

    const useMacOpen = process.platform === "darwin" && executable.endsWith(".app");
    const cmd = useMacOpen ? "open" : executable;
    const args = useMacOpen
      ? ["-na", executable, "--args", `--user-data-dir=${profileDir}`, "--new-window"]
      : [`--user-data-dir=${profileDir}`, "--new-window"];
    // Use "ignore" (NUL / /dev/null), NEVER a pipe that gets closed later:
    // Trae CN's Electron main process writes DeprecationWarnings to stderr after
    // startup and crashes with `Error: EPIPE: broken pipe, write` if stderr's
    // read end is destroyed while it is still running.
    const child = spawn(cmd, args, {
      detached: true,
      env: sanitizedTraeLaunchEnv(process.env),
      stdio: "ignore",
      shell: false,
      windowsHide: false,
    });
    // Wait briefly so an immediate spawn error or non-zero crash surfaces to the
    // settings page instead of silently reporting success.
    await new Promise((resolve, reject) => {
      let settled = false;
      const done = (fn) => {
        if (settled) return;
        settled = true;
        clearTimeout(probeTimer);
        fn();
      };
      const probeTimer = setTimeout(() => done(resolve), 800);
      probeTimer.unref?.();
      child.once("error", (error) => {
        done(() => reject(new Error(`failed to launch Trae CN (${error?.message ?? String(error)})`)));
      });
      child.once("exit", (code, signal) => {
        if (code === 0) {
          done(resolve);
          return;
        }
        done(() =>
          reject(
            new Error(`Trae CN exited immediately (${signal ? `signal ${signal}` : `code ${code}`})`),
          ),
        );
      });
    }).catch((error) => {
      try {
        rmSync(profileDir, { recursive: true, force: true });
      } catch {
        /* best effort */
      }
      trace(`isolated login launch failed: ${error?.message ?? String(error)}`);
      throw error;
    });
    child.unref();
    lastLaunchAtMs = now;
    trace(
      `launched isolated Trae CN login${targetAccount ? ` for ${targetAccount.accountName ?? targetAccount.id.slice(0, 8)}` : ""} in ${profileDir} (seeded device ${deviceId}, pid ${child.pid ?? "?"})`,
    );

    // Poll the newly created profile so the login lands within seconds instead of
    // waiting for the 30-second periodic scan, and retire any stale colliding
    // mirror inside mirrorRoot() once the new login is confirmed on disk.
    const startedAt = Date.now();
    const watchLimitMs = 10 * 60_000;
    const timer = setInterval(() => {
      if (stopped || Date.now() - startedAt > watchLimitMs) {
        clearInterval(timer);
        return;
      }
      try {
        if (!existsSync(storageFile)) return;
        const raw = trae.parseTraeStorageDocument(readFileSync(storageFile, "utf8"));
        if (raw === undefined || raw === null) return;
        const normalized = trae.normalizeTraeCredential(raw, REGION, "dsh");
        if (normalized === undefined || !normalized.accessToken) return;
        clearInterval(timer);
        const signedId = accountIdOf(normalized);
        const signedShort = signedId.slice(0, 8);
        const existingConflicts = findDeviceConflicts(accountRows()).byAccountId;
        const oldDir = profileByAccount.get(signedId);
        const oldDeviceId = identityByAccount.get(signedId)?.deviceId;
        const oldInvalid = typeof oldDeviceId === "string" && oldDeviceId !== "" && !/^\d+$/.test(oldDeviceId);
        const mirrorPrefix = `${normalizeForCompare(mirrorRoot())}/`;
        if (
          typeof oldDir === "string" &&
          normalizeForCompare(oldDir) !== normalizeForCompare(profileDir) &&
          normalizeForCompare(oldDir).startsWith(mirrorPrefix) &&
          (existingConflicts.has(signedId) || oldInvalid || targetAccount?.id === signedId)
        ) {
          try {
            rmSync(oldDir, { recursive: true, force: true });
            trace(`removed superseded mirror ${oldDir} after isolated login for ${signedShort}`);
          } catch (error) {
            trace(`could not remove superseded mirror ${oldDir} (${error?.message ?? String(error)})`);
          }
        }
        status.failures = (Array.isArray(status.failures) ? status.failures : []).filter(
          (line) => typeof line !== "string" || !line.startsWith(`${signedShort}:`),
        );
        creditsByAccount.delete(signedId);
        void sync().then(() => {
          void refreshCatalog();
          void readCredits(signedId, { force: true });
        });
        trace(`isolated login completed for ${normalized.accountName ?? signedShort} in ${profileDir}`);
      } catch {
        /* Trae may still be writing storage.json */
      }
    }, 3_000);
    timer.unref?.();
    track(() => clearInterval(timer));

    return {
      launched: true,
      profileDir,
      deviceId,
      executable,
      ...(targetAccount === undefined ? {} : { accountId: targetAccount.id, accountName: targetAccount.accountName ?? targetAccount.id.slice(0, 8) }),
    };
  };

  /**
   * Turn whatever the settings page pasted into credentials this store can hold.
   *
   * Three shapes are accepted because all three are things a user actually has:
   * a transfer record list (the format other tools exchange), the plugin's own
   * `.trae-auth.cn.json` document, or that document's bare `credentials` array.
   * Anything that cannot name an account is reported back instead of silently
   * dropped — an import that "worked" while importing nothing is the worst answer.
   */
  const credentialsFromPayload = (payload) => {
    const accepted = [];
    const rejected = [];
    const list = (() => {
      if (Array.isArray(payload)) return payload;
      if (payload === null || typeof payload !== "object") return [];
      if (Array.isArray(payload.records)) return payload.records;
      if (Array.isArray(payload.credentials)) return payload.credentials;
      if (Array.isArray(payload.accounts)) return payload.accounts;
      return [payload];
    })();
    for (const raw of list) {
      if (raw === null || typeof raw !== "object" || Array.isArray(raw)) {
        rejected.push("not an object");
        continue;
      }
      const isTransfer = typeof raw["access_token"] === "string";
      const accessToken = isTransfer ? raw["access_token"] : raw["accessToken"];
      if (typeof accessToken !== "string" || accessToken === "") {
        rejected.push(`${raw["nickname"] ?? raw["accountName"] ?? raw["uid"] ?? "record"}: no access token`);
        continue;
      }
      const host = (isTransfer ? raw["domain"] : raw["host"]) ?? "https://api.trae.cn";
      const edition = (() => {
        if (typeof raw["edition"] === "string") return raw["edition"];
        try {
          return trae.regionOfHost(host) === "ai" ? "sg" : "cn";
        } catch {
          return "cn";
        }
      })();
      if (edition !== REGION) {
        rejected.push(`${raw["nickname"] ?? raw["accountName"] ?? "record"}: edition ${edition} is not ${REGION}`);
        continue;
      }
      const refreshToken = isTransfer ? raw["refresh_token"] : raw["refreshToken"];
      const userId = isTransfer ? raw["uid"] : raw["userId"];
      const accountName = isTransfer ? raw["nickname"] : raw["accountName"];
      const expiresAtMs = (() => {
        const value = isTransfer ? raw["expiresAt"] : raw["expiresAtMs"];
        return typeof value === "number" && Number.isFinite(value) && value > 0 ? value : 0;
      })();
      const refreshExpiresAtMs = (() => {
        const value = isTransfer ? raw["refreshExpiresAt"] : raw["refreshExpiredAtMs"];
        return typeof value === "number" && Number.isFinite(value) && value > 0 ? value : undefined;
      })();
      const credential = {
        accessToken,
        ...(typeof refreshToken === "string" && refreshToken !== "" ? { refreshToken } : {}),
        ...(userId === undefined || userId === "" ? {} : { userId: String(userId) }),
        ...(typeof accountName !== "string" || accountName === "" ? {} : { accountName }),
        host,
        ...(typeof raw["userRegion"] === "string" ? { userRegion: raw["userRegion"] } : {}),
        expiresAtMs,
        ...(refreshExpiresAtMs === undefined ? {} : { refreshExpiresAtMs }),
        edition,
        source: "dsh",
      };
      if (credential.userId === undefined && credential.accountName === undefined) {
        rejected.push("record has neither uid nor nickname, so it cannot be addressed");
        continue;
      }
      accepted.push(credential);
    }
    return { accepted, rejected };
  };

  const sendJson = (res, statusCode, body) => {
    const payload = `${JSON.stringify(body)}\n`;
    res.writeHead(statusCode, {
      "content-type": "application/json; charset=utf-8",
      "content-length": Buffer.byteLength(payload),
      "cache-control": "no-store",
    });
    res.end(payload);
  };

  /** Same trust rule the Trae protocol applies: loopback origins only. */
  const loopbackOrigin = (req) => {
    const raw = req.headers.origin;
    if (typeof raw !== "string" || raw === "") return true;
    try {
      const host = new URL(raw).hostname;
      if (host === "localhost" || host === "127.0.0.1" || host === "::1") return true;
      const own = typeof req.headers.host === "string" ? req.headers.host.replace(/:\d+$/, "") : "";
      if (host === own) return true;
      if (host === req.socket?.localAddress) return true;
    } catch {
      return false;
    }
    return false;
  };

  const readJsonBody = async (req) => {
    const chunks = [];
    let size = 0;
    for await (const chunk of req) {
      size += chunk.length;
      if (size > 4 * 1024 * 1024) throw new Error("request body is larger than 4 MiB");
      chunks.push(chunk);
    }
    const text = Buffer.concat(chunks).toString("utf8").trim();
    if (text === "") return {};
    return JSON.parse(text);
  };

  /** One tiny request through one provider, so "is this account alive" has an answer. */
  const probeProvider = async (provider, content) => {
    if (shim === undefined) return { provider, status: 0, error: "no shim (no provider registered)" };
    const model = catalog.current()[0]?.id;
    if (model === undefined) return { provider, status: 0, error: "model catalog is empty" };
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 45_000);
    const started = Date.now();
    try {
      const response = await fetch(`${shim.baseUrl()}/v1/chat/completions`, {
        method: "POST",
        headers: { "content-type": "application/json", authorization: `Bearer ${shim.tokenOf(provider)}` },
        body: JSON.stringify({ model, messages: [{ role: "user", content: content ?? "ping" }], stream: true }),
        signal: controller.signal,
      });
      const text = await response.text();
      return {
        provider,
        status: response.status,
        ok: response.ok && text.includes("chat.completion.chunk"),
        ms: Date.now() - started,
        bodyHead: text.slice(0, 600),
      };
    } catch (error) {
      return { provider, status: 0, ms: Date.now() - started, error: error?.message ?? String(error) };
    } finally {
      clearTimeout(timer);
    }
  };

  const stateSnapshot = () => {
    const rows = accountRows();
    const deviceConflicts = findDeviceConflicts(rows).groups;
    return {
    plugin: name,
    phase: status.phase,
    updatedAt: new Date().toISOString(),
    trae: { loaded: status.trae?.loaded === true, source: status.trae?.source, identity: status.trae?.identity },
    canLaunchLogin: findTraeExecutable() !== undefined,
    deviceConflicts,
    profileDirs: profileDirs(),
    // Every directory the scanner looked at, so the page can show "found 2 of 3"
    // instead of hiding why a login the user expects is absent.
    scan: {
      at: status.scan?.at,
      present: status.scan?.present,
      absent: Array.isArray(status.scan?.absent) ? status.scan.absent : [],
      dirs: Array.isArray(status.scan?.dirs) ? status.scan.dirs : localTraeDirs().length,
      found: Array.isArray(status.scan?.found) ? status.scan.found : [],
      skipped: Array.isArray(status.scan?.skipped) ? status.scan.skipped : [],
    },
    profileCount: profileByAccount.size,
    // Who serves right now and why, plus the expiry buckets the page draws.
    activeAccount: activeAccount(),
    creditWindows: { oneDay: CREDIT_WINDOWS_MS[0], threeDays: CREDIT_WINDOWS_MS[1] },
    accounts: rows.map((row) => {
      const reading = creditsByAccount.get(row.id);
      return {
        ...row,
        active: activeAccount()?.id === row.id,
        ...(reading === undefined || reading.error !== undefined
          ? {}
          : {
              remaining: reading.remaining,
              total: reading.total,
              expiring1d: expiringOf(reading, CREDIT_WINDOWS_MS[0]),
              expiring3d: expiringOf(reading, CREDIT_WINDOWS_MS[1]),
              creditsAt: reading.at,
            }),
      };
    }),
    aggregateProvider: config.aggregate ? AGGREGATE_PROVIDER : undefined,
    // The labels the composer's own model button may show for a model of this
    // plugin. The client-side gate matches the button's label against this list,
    // because the Host's `modelSelection` projection is empty on a fresh page.
    providerDisplayNames: (Array.isArray(status.providers) ? status.providers : [])
      .map((entry) => entry?.displayName)
      .filter((name) => typeof name === "string" && name !== ""),
    catalog: {
      models: visibleModels().length,
      discovered: fullModels.length > 0 ? fullModels.length : fallbackCatalog().length,
      viaAccount: status.catalog?.viaAccount,
      refreshedAt: status.catalog?.refreshedAt,
      nextRefreshAt: status.catalog?.nextRefreshAt,
      intervalMinutes: config.refreshIntervalMinutes ?? 120,
      officialOnly: config.officialModelsOnly !== false,
      metadataSource: status.catalog?.metadataSource,
      metadataError: status.catalog?.metadataError,
      metadataFile: modelCatalogPath,
    },
    models: {
      selection: modelSelection === undefined ? null : modelSelection,
      thinkingEfforts: { ...thinkingEfforts },
      contextBudgets: { ...contextBudgets },
      imageModelIds: [...imageModelIds],
      all: (fullModels.length > 0 ? fullModels : fallbackCatalog()).map((model) => {
        const imageEnabled = model.multimodal === true || imageModelIds.has(model.id);
        return {
          ...model,
          id: model.id,
          name: model.name,
          enabled: modelSelection === undefined || modelSelection.includes(model.id),
          ...modelEconomics(model),
          effortOptions: model.reasoningEfforts ?? trae.wireEffortsOf(model.reasoning?.supported ?? []),
          upstreamDefaultEffort: model.reasoning?.defaultEffort,
          contextOptions: trae.contextBudgetOptions(model),
          contextWindow: servedContextOf(model),
          imageEnabled,
          imageSupportedByTrae: model.multimodal === true,
          inputModalities: imageEnabled ? ["text", "image"] : ["text"],
          ...(model.maxContextWindow === undefined ? {} : { maxContextWindow: model.maxContextWindow }),
        };
      }),
    },
    checkin: {
      enabled: config.autoCheckin !== false,
      day: checkinState.day === dayKey() ? checkinState.day : dayKey(),
      lastRunAt: checkinState.lastRunAt,
      rows: accounts.map((account) => {
        const entry = checkinFor(account.id);
        return {
          accountId: account.id,
          name: account.accountName ?? String(account.id).slice(0, 8),
          ...(entry === undefined
            ? {}
            : {
                outcome: entry.outcome,
                message: entry.message,
                at: entry.at,
                ...(entry.credits === undefined ? {} : { credits: entry.credits }),
              }),
        };
      }),
    },
    failures: Array.isArray(status.failures) ? status.failures : [],
    lastError: status.lastError,
    selfTest: status.selfTest,
    };
  };

  /**
   * The settings page's data channel.
   *
   * HTTP routes rather than the typert RPC: this is the same seam the Trae protocol
   * uses, it needs no generated codec, and the page can be reloaded independently
   * of the host bundle. Every route is loopback-only and none of them run on their
   * own — the page drives them, so an idle GUI costs nothing.
   */
  let routesRegistered = false;

  const registerRoutes = (webServer) => {
    // `ctx.inject` re-runs its callback whenever the service is re-created, and the
    // web server rejects a second registration of the same (kind, path). Keeping the
    // routes bound to the live server is enough: they read module state, not a
    // captured snapshot, so a rebind would only duplicate them.
    if (routesRegistered) return;
    if (webServer === undefined || typeof webServer.register !== "function") {
      trace("webServer service is unavailable; the settings page will show no live data");
      status.webRoutes = "unavailable";
      return;
    }
    const base = "/plugins/dsh-trae-multi";
    const guard = (handler) => async (req, res) => {
      try {
        if (!loopbackOrigin(req)) return sendJson(res, 403, { error: "origin-not-trusted" });
        await handler(req, res);
      } catch (error) {
        sendJson(res, 500, { error: error?.message ?? String(error) });
      }
    };
    const routes = [
      {
        kind: "exact",
        path: `${base}/state`,
        handler: guard(async (req, res) => {
          if (req.method !== "GET") return sendJson(res, 405, { error: "method not allowed" });
          sendJson(res, 200, stateSnapshot());
        }),
      },
      {
        kind: "exact",
        path: `${base}/import`,
        handler: guard(async (req, res) => {
          if (req.method !== "POST") return sendJson(res, 405, { error: "method not allowed" });
          if (store === undefined) return sendJson(res, 503, { error: "credential store is not ready" });
          const body = await readJsonBody(req);
          const { accepted, rejected } = credentialsFromPayload(body);
          if (accepted.length === 0) {
            return sendJson(res, 400, { error: "no usable credential in the payload", rejected });
          }
          const ids = await store.importAccounts(accepted);
          trace(`imported ${ids.length} credential(s) from the settings page`);
          await sync();
          void refreshCatalog();
          sendJson(res, 200, { imported: ids, rejected, state: stateSnapshot() });
        }),
      },
      {
        kind: "exact",
        path: `${base}/delete`,
        handler: guard(async (req, res) => {
          if (req.method !== "POST") return sendJson(res, 405, { error: "method not allowed" });
          if (store === undefined) return sendJson(res, 503, { error: "credential store is not ready" });
          const body = await readJsonBody(req);
          const accountId = typeof body?.accountId === "string" ? body.accountId : "";
          if (accountId === "") return sendJson(res, 400, { error: "accountId is required" });
          const outcome = await store.deleteAccount(accountId);
          trace(`removed account ${accountId.slice(0, 8)}: ${JSON.stringify(outcome)}`);
          await sync();
          sendJson(res, 200, { outcome, state: stateSnapshot() });
        }),
      },
      {
        kind: "exact",
        path: `${base}/refresh`,
        handler: guard(async (req, res) => {
          if (req.method !== "POST") return sendJson(res, 405, { error: "method not allowed" });
          if (store === undefined) return sendJson(res, 503, { error: "credential store is not ready" });
          const body = await readJsonBody(req);
          const accountId = typeof body?.accountId === "string" ? body.accountId : "";
          // `force` matters: resolveCredentialOf only exchanges a token that is close
          // to expiry, so a credential the upstream revoked early would otherwise look
          // "renewed" while nothing was actually renewed.
          const force = body?.force === true;
          const renewed = [];
          const failed = [];
          for (const account of accounts) {
            if (accountId !== "" && account.id !== accountId) continue;
            try {
              if (force) {
                const before = await store.credentialOf(account.id);
                if (before === undefined) throw new Error("account is not in the credential store");
                const after = await store.refreshNow(before);
                // refreshNow() swallows an upstream rejection and hands back the old
                // credential while it is still inside its own expiry, so the only
                // honest success signal is that the token actually changed.
                if (after === undefined || after.accessToken === before.accessToken) {
                  throw new Error("upstream did not issue a new token; sign in again in the Trae client, or import fresh credentials");
                }
              } else {
                await store.resolveCredentialOf(account.id);
              }
              renewed.push(account.id.slice(0, 8));
            } catch (error) {
              failed.push(`${account.id.slice(0, 8)}: ${error?.message ?? String(error)}`);
              trace(`token refresh failed for ${account.id.slice(0, 8)}: ${error?.message}`);
            }
          }
          await sync();
          await refreshCatalog();
          sendJson(res, 200, { renewed, failed, state: stateSnapshot() });
        }),
      },
      {
        kind: "exact",
        path: `${base}/account`,
        handler: guard(async (req, res) => {
          if (req.method !== "POST") return sendJson(res, 405, { error: "method not allowed" });
          const body = await readJsonBody(req);
          const accountId = body?.accountId === null ? "" : typeof body?.accountId === "string" ? body.accountId : undefined;
          if (accountId === undefined) return sendJson(res, 400, { error: "accountId is required (null clears the pin)" });
          if (accountId !== "" && !accounts.some((account) => account.id === accountId)) {
            return sendJson(res, 404, { error: "unknown account" });
          }
          saveAccountChoice(accountId);
          trace(`pinned account: ${accountId === "" ? "automatic" : accountId.slice(0, 8)}`);
          sendJson(res, 200, { accountId, activeAccount: activeAccount(), state: stateSnapshot() });
        }),
      },
      {
        kind: "exact",
        path: `${base}/credits`,
        handler: guard(async (req, res) => {
          if (req.method !== "POST") return sendJson(res, 405, { error: "method not allowed" });
          if (store === undefined) return sendJson(res, 503, { error: "credential store is not ready" });
          const body = await readJsonBody(req);
          const accountId = typeof body?.accountId === "string" ? body.accountId : "";
          const force = body?.force === true;
          // No accountId means "every account", which is what the composer badge
          // asks for: it shows one total but must be able to list each account's
          // own balance when the popover opens.
          const targets = accountId === "" ? accounts : accounts.filter((account) => account.id === accountId);
          if (targets.length === 0) return sendJson(res, 404, { error: "unknown account" });
          const readings = [];
          for (const account of targets) readings.push(await readCredits(account.id, { force }));
          sendJson(res, 200, {
            at: new Date().toISOString(),
            activeAccount: activeAccount(),
            creditWindows: { oneDay: CREDIT_WINDOWS_MS[0], threeDays: CREDIT_WINDOWS_MS[1] },
            // The pill needs to know which provider labels belong to this plugin,
            // and the projection it would otherwise read is empty on a fresh page.
            providerDisplayNames: (Array.isArray(status.providers) ? status.providers : [])
              .map((entry) => entry?.displayName)
              .filter((name) => typeof name === "string" && name !== ""),
            // The model NAMES this plugin serves. The composer's model button shows
            // a model name ("Kimi-K3 · x1.83"), not a provider name, so the names
            // are what a label-based gate has to compare against.
            modelNames: (fullModels.length > 0 ? fullModels : fallbackCatalog())
              .map((model) => model?.name)
              .filter((name) => typeof name === "string" && name !== ""),
            accounts: readings.map((reading) => {
              const account = targets.find((item) => item.id === reading.accountId);
              const row = accountRows().find((entry) => entry.id === reading.accountId);
              return {
                accountId: reading.accountId,
                name: account?.accountName ?? String(reading.accountId).slice(0, 8),
                provider: providerIdOf(reading.accountId),
                // Account health, from the same rows the settings page renders:
                // `cooling` means the rotator parked it after an account-level
                // failure, and the expiry lets the page warn before a login dies.
                state: row === undefined ? "unknown" : row.cooling ? "cooling" : row.lastFailure ? "failed" : "ready",
                ...(row?.lastFailure === undefined ? {} : { lastFailure: row.lastFailure }),
                ...(row?.tokenExpiresAt === undefined ? {} : { tokenExpiresAt: row.tokenExpiresAt }),
                active: activeAccount()?.id === reading.accountId,
                ...(reading.error === undefined
                  ? {
                      total: reading.total,
                      consumed: reading.consumed,
                      remaining: reading.remaining,
                      at: reading.at,
                      atMs: reading.atMs,
                      packs: reading.packs,
                      // Credits that die inside the lookout windows; the page shows
                      // these two numbers so "spend this one first" is visible.
                      expiring1d: expiringOf(reading, CREDIT_WINDOWS_MS[0]),
                      expiring3d: expiringOf(reading, CREDIT_WINDOWS_MS[1]),
                    }
                  : { error: reading.error }),
              };
            }),
          });
        }),
      },
      {
        kind: "exact",
        path: `${base}/models/refresh`,
        handler: guard(async (req, res) => {
          if (req.method !== "POST") return sendJson(res, 405, { error: "method not allowed" });
          // A manual refresh must bypass the in-flight dedupe, otherwise pressing
          // the button while the background timer happens to be mid-fetch would
          // hand back the older pass's answer and look like nothing happened.
          refreshing = undefined;
          const rows = await refreshCatalog();
          noteNextRefresh();
          persist();
          const failures = Array.isArray(status.failures) ? status.failures : [];
          sendJson(res, 200, {
            models: Array.isArray(rows) ? rows.length : 0,
            offered: visibleModels().length,
            refreshedAt: status.catalog?.refreshedAt,
            viaAccount: status.catalog?.viaAccount,
            failures,
            state: stateSnapshot(),
          });
        }),
      },
      {
        kind: "exact",
        path: `${base}/scan`,
        handler: guard(async (req, res) => {
          if (req.method !== "POST") return sendJson(res, 405, { error: "method not allowed" });
          if (store === undefined) return sendJson(res, 503, { error: "credential store is not ready" });
          // A manual scan must also pick up an account whose login changed since
          // the last automatic pass, so it re-runs the whole discovery and then
          // rebuilds providers — never just reports what the previous scan left.
          await sync();
          void refreshCatalog();
          const scan = status.scan ?? {};
          sendJson(res, 200, {
            scanned: Array.isArray(scan.found) ? scan.found : [],
            skipped: Array.isArray(scan.skipped) ? scan.skipped : [],
            dirs: scan.dirs ?? 0,
            state: stateSnapshot(),
          });
        }),
      },
      {
        kind: "exact",
        path: `${base}/profiles`,
        handler: guard(async (req, res) => {
          if (req.method !== "POST") return sendJson(res, 405, { error: "method not allowed" });
          if (store === undefined) return sendJson(res, 503, { error: "credential store is not ready" });
          const body = await readJsonBody(req);
          const remove = typeof body?.remove === "string" ? body.remove.trim() : "";
          if (remove !== "") {
            const index = extraProfileDirs.indexOf(remove);
            if (index >= 0) extraProfileDirs.splice(index, 1);
            saveProfileDirs();
            await sync();
            return sendJson(res, 200, { removed: remove, state: stateSnapshot() });
          }
          const dir = typeof body?.dir === "string" ? body.dir.trim() : "";
          if (dir === "") return sendJson(res, 400, { error: "dir is required" });
          if (!existsSync(join(dir, "User", "globalStorage", "storage.json"))) {
            return sendJson(res, 400, {
              error: `no Trae login found in ${dir}`,
              hint: "Start the Trae client with --user-data-dir=<this directory>, sign in there once, then add it again.",
            });
          }
          if (!extraProfileDirs.includes(dir)) extraProfileDirs.push(dir);
          saveProfileDirs();
          await sync();
          await refreshCatalog();
          sendJson(res, 200, { added: dir, state: stateSnapshot() });
        }),
      },
      {
        kind: "exact",
        path: `${base}/models`,
        handler: guard(async (req, res) => {
          if (req.method !== "POST") return sendJson(res, 405, { error: "method not allowed" });
          const body = await readJsonBody(req);
          const raw = body?.enabledModelIds;
          if (raw === null) {
            modelSelection = undefined;
          } else if (Array.isArray(raw)) {
            const ids = raw.filter((id) => typeof id === "string" && id !== "");
            if (ids.length !== raw.length) return sendJson(res, 400, { error: "enabledModelIds must be a list of model ids" });
            modelSelection = ids;
          } else {
            return sendJson(res, 400, { error: "enabledModelIds must be a list of model ids, or null for \"not chosen yet\"" });
          }
          saveModelSelection();
          applyCatalog();
          // Emitting after the catalogue changed is what makes the composer
          // picker re-read each model's new default effort.
          for (const entry of adapters) ctx.emit("llm/models-updated", entry.provider);
          persist();
          trace(
            `model selection: ${
              modelSelection === undefined ? "not chosen (all offered)" : `${modelSelection.length} enabled`
            }`,
          );
          sendJson(res, 200, { state: stateSnapshot() });
        }),
      },
      {
        kind: "exact",
        path: `${base}/models/preferences`,
        handler: guard(async (req, res) => {
          if (req.method !== "POST") return sendJson(res, 405, { error: "method not allowed" });
          const body = await readJsonBody(req);
          const patch = body?.thinkingEfforts;
          const budgets = body?.contextBudgets;
          const imageIds = body?.imageModelIds;
          if (patch !== undefined && (patch === null || typeof patch !== "object" || Array.isArray(patch))) {
            return sendJson(res, 400, { error: "thinkingEfforts must be an object" });
          }
          if (budgets !== undefined && (budgets === null || typeof budgets !== "object" || Array.isArray(budgets))) {
            return sendJson(res, 400, { error: "contextBudgets must be an object" });
          }
          if (imageIds !== undefined && !Array.isArray(imageIds)) {
            return sendJson(res, 400, { error: "imageModelIds must be a list of model ids" });
          }
          const allowedIds = new Set(
            (fullModels.length > 0 ? fullModels : fallbackCatalog()).map((model) => model.id),
          );
          const modelRows = fullModels.length > 0 ? fullModels : fallbackCatalog();
          const modelById = new Map(modelRows.map((model) => [model.id, model]));
          const nextThinkingEfforts = { ...thinkingEfforts };
          const nextContextBudgets = { ...contextBudgets };
          const nextImageModelIds = imageIds === undefined ? new Set(imageModelIds) : new Set(imageIds);
          if (imageIds !== undefined) {
            for (const id of imageIds) {
              if (typeof id !== "string" || id === "" || !allowedIds.has(id)) {
                return sendJson(res, 400, { error: "imageModelIds must contain only known model ids" });
              }
            }
          }
          if (patch !== undefined) {
            for (const [id, effort] of Object.entries(patch)) {
              if (!allowedIds.has(id)) return sendJson(res, 400, { error: `unknown model id: ${id}` });
              if (effort === null) {
                delete nextThinkingEfforts[id];
              } else if (
                typeof effort === "string" &&
                trae.TRAE_REASONING_EFFORTS.includes(effort)
              ) {
                const model = modelById.get(id);
                if (
                  model === undefined ||
                  (model.reasoning?.supported?.includes(effort) !== true && model.reasoningEfforts?.[effort] === undefined)
                ) {
                  return sendJson(res, 400, { error: `unsupported reasoning effort ${effort} for ${id}` });
                }
                nextThinkingEfforts[id] = effort;
              } else {
                return sendJson(res, 400, { error: `invalid reasoning effort for ${id}` });
              }
            }
          }
          if (budgets !== undefined) {
            for (const [id, budget] of Object.entries(budgets)) {
              if (!allowedIds.has(id)) return sendJson(res, 400, { error: `unknown model id: ${id}` });
              if (budget === null) {
                delete nextContextBudgets[id];
              } else if (Number.isSafeInteger(budget)) {
                const model = modelById.get(id);
                if (model === undefined || !trae.contextBudgetOptions(model).includes(budget)) {
                  return sendJson(res, 400, { error: `unsupported context budget ${budget} for ${id}` });
                }
                nextContextBudgets[id] = budget;
              } else {
                return sendJson(res, 400, { error: `invalid context budget for ${id}` });
              }
            }
          }
          thinkingEfforts = nextThinkingEfforts;
          contextBudgets = nextContextBudgets;
          imageModelIds = nextImageModelIds;
          saveModelPreferences();
          applyCatalog();
          for (const entry of adapters) ctx.emit("llm/models-updated", entry.provider);
          persist();
          sendJson(res, 200, { state: stateSnapshot() });
        }),
      },
      {
        kind: "exact",
        path: `${base}/checkin`,
        handler: guard(async (req, res) => {
          if (req.method !== "POST") return sendJson(res, 405, { error: "method not allowed" });
          if (store === undefined) return sendJson(res, 503, { error: "credential store is not ready" });
          const body = await readJsonBody(req);
          const accountId = typeof body?.accountId === "string" ? body.accountId : "";
          // `force` re-asks the upstream even for an account today's record already
          // settled, which is what a manual "claim now" button has to do.
          const force = body?.force !== false;
          if (accountId !== "") {
            const account = accounts.find((item) => item.id === accountId);
            if (account === undefined) return sendJson(res, 404, { error: "unknown account" });
            const result = await runCheckin(account);
            if (checkinState.day !== dayKey()) checkinState = { day: dayKey(), entries: {}, failures: 0 };
            checkinState.entries[account.id] = result;
            checkinState.failures = Object.values(checkinState.entries).filter(
              (entry) =>
                entry?.outcome === "failed" ||
                entry?.outcome === "refused" ||
                entry?.outcome === "no-device" ||
                entry?.outcome === "busy",
            ).length;
            checkinState.lastRunAt = new Date().toISOString();
            saveCheckinState();
            return sendJson(res, 200, { result, state: stateSnapshot() });
          }
          const round = await runCheckinRound({ force });
          sendJson(res, 200, { ...round, state: stateSnapshot() });
        }),
      },
      {
        kind: "exact",
        path: `${base}/client`,
        handler: guard(async (req, res) => {
          // Diagnostics for the Client half: the composed boot graph decides whether
          // the settings panel is served at all, and it reads the package manifest at
          // reconciliation time rather than at startup.
          let graph;
          try {
            graph = ctx.get("clientModules")?.graph?.();
          } catch (error) {
            graph = { error: error?.message ?? String(error) };
          }
          const row = Array.isArray(graph?.entries)
            ? graph.entries.find((entry) => entry?.id === "dsh-trae-multi")
            : undefined;
          sendJson(res, 200, { self: row ?? null, entries: Array.isArray(graph?.entries) ? graph.entries.map((entry) => entry?.id) : [] });
        }),
      },
      {
        kind: "exact",
        path: `${base}/launch-login`,
        handler: guard(async (req, res) => {
          if (req.method !== "POST") return sendJson(res, 405, { error: "method not allowed" });
          const body = await readJsonBody(req);
          const accountId = typeof body?.accountId === "string" ? body.accountId.trim() : "";
          try {
            const outcome = await launchIsolatedLogin({ accountId: accountId === "" ? undefined : accountId });
            sendJson(res, 200, { ...outcome, state: stateSnapshot() });
          } catch (error) {
            const code = typeof error?.statusCode === "number" ? error.statusCode : 500;
            sendJson(res, code, { error: error?.message ?? String(error) });
          }
        }),
      },
      {
        kind: "exact",
        path: `${base}/test`,
        handler: guard(async (req, res) => {
          if (req.method !== "POST") return sendJson(res, 405, { error: "method not allowed" });
          const body = await readJsonBody(req);
          const accountId = typeof body?.accountId === "string" ? body.accountId : "";
          if (accountId === "") return sendJson(res, 400, { error: "accountId is required" });
          const account = accounts.find((item) => item.id === accountId);
          if (account === undefined) return sendJson(res, 404, { error: "unknown account" });
          const result = await probeProvider(providerIdOf(account.id), body?.content);
          trace(
            `probe ${accountId.slice(0, 8)} -> ${result.status} in ${result.ms ?? "?"}ms${
              result.error ? ` (${result.error})` : ""
            }`,
          );
          // A manual probe is the strongest evidence the page can get, so let it
          // overwrite the row's verdict: the pill then shows what the last real
          // request saw instead of an unrelated catalog-discovery failure.
          const short = String(account.id).slice(0, 8);
          const others = (Array.isArray(status.failures) ? status.failures : []).filter(
            (line) => typeof line !== "string" || !line.startsWith(`${short}:`),
          );
          if (result.ok === true) {
            status.failures = others;
            rotatorClient?.uncool?.(providerIdOf(account.id));
          } else {
            const detail = String(result.error ?? result.bodyHead ?? "").replace(/\s+/g, " ").trim().slice(0, 300);
            status.failures = [...others, `${short}: HTTP ${result.status} ${detail}`.trim()];
            if (result.status === 429 || result.status === 401 || result.status === 402 || result.status === 403) {
              rotatorClient?.cool?.(providerIdOf(account.id));
            }
          }
          persist();
          sendJson(res, 200, { result, state: stateSnapshot() });
        }),
      },
    ];
    // Verification aid: the settings page is only reachable through the
    // launch-token URL the Host prints on stdout, which a local script cannot
    // otherwise obtain. Recording it in the status file (the same trust domain
    // as every other file this plugin writes) lets a local check open the GUI.
    // The token is process-lifetime only, so it never outlives this run.
    try {
      const connection = ctx.get("connection");
      const origin = typeof webServer.getOrigin === "function" ? webServer.getOrigin() : "";
      if (typeof connection?.authenticatedUrl === "function" && origin !== "") {
        status.guiUrl = connection.authenticatedUrl(origin);
      }
    } catch (error) {
      trace(`could not resolve the GUI url: ${error?.message ?? String(error)}`);
    }

    let registered = 0;
    for (const route of routes) {
      try {
        track(webServer.register(route));
        registered += 1;
      } catch (error) {
        trace(`cannot register ${route.path} (${error?.message})`);
      }
    }
    routesRegistered = registered > 0;
    status.webRoutes = `${registered}/${routes.length}`;
    trace(`registered ${registered}/${routes.length} settings route(s) under ${base}`);
  };

  void (async () => {
    status.trae = { loaded: true, source: "bundled lib/trae-protocol.js (dsh-connect-trae 4.19.3)" };
    persist();
    if (stopped) return;
    trace("using bundled Trae protocol implementation (no external plugin required)");

    catalog = new trae.TraeCatalog(REGION);
    const fallback = trae.fallbackModelsFor(REGION);
    if (Array.isArray(fallback) && fallback.length > 0) catalog.set(fallback);

    // `ownPath` (not `storagePath`) is the right knob here: it makes this store keep
    // its OWN per-account copies in .trae-multi-auth.<region>.json instead of writing
    // into the generic .trae-auth.<region>.json of a single-account plugin, while `candidates()` keeps
    // reading the real Trae desktop storage so a new client login is mirrored in
    // automatically. Sharing one file with a single-account plugin would make both plugins
    // rewrite each other's copies on every refresh.
    store = new trae.TraeCredentialStore({
      region: REGION,
      ownPath: join(home, `.trae-multi-auth.${REGION}.json`),
      edition: "auto",
      refresh: async (credential) =>
        trae.refreshTraeCredential(credential, undefined, await identityFor(accountIdOf(credential))),
    });

    try {
      disposeDiscovery = ctx.llm.registerModelDiscovery(settingsNs, async (request) => {
        const provider = request?.provider ?? "";
        if (!isOurProvider(provider)) return [];
        return adapterCatalog.current().map((model) => ({
          id: model.id,
          name: model.name,
          contextWindow: model.contextWindow,
          ...(model.maxTokens === undefined ? {} : { maxTokens: model.maxTokens }),
          inputModalities: trae.traeInputModalities(model),
        }));
      });
    } catch (error) {
      trace(`cannot register model discovery (${error?.message})`);
      status.lastError = `registerModelDiscovery: ${error?.message}`;
    }

    loadProfileDirs();
    loadIdentities();
    loadAccountChoice();
    loadModelPreferences();
    loadModelSelection();
    loadModelCatalog();
    loadCheckinState();
    applyCatalog();

    // `ctx.get("webServer")` may be undefined while the boot is still composing the
    // browser carrier: on a cold start this plugin's async startup can finish before
    // that service binds, and then every route silently disappears until the next
    // restart. `ctx.inject` waits for the service and re-runs on re-activation.
    ctx.inject(["webServer"], (webCtx) => {
      if (stopped) return;
      try {
        registerRoutes(webCtx.webServer);
      } catch (error) {
        trace(`cannot register the settings routes (${error?.message ?? String(error)})`);
        status.webRoutes = "unavailable";
      }
    });

    await sync();
    noteNextRefresh();
    persist();
    void refreshCatalog().then(() => {
      // The check-in runs after the first catalog pass so the page has account rows
      // by the time a result arrives; failures stay inside the record.
      if (config.autoCheckin !== false) void runCheckinRound({ force: false });
      void selfTest();
    });

    // A read-only window into what this plugin holds, so "which account serves which
    // provider, and why is one of them quiet" never needs a log dig. Registering it
    // through ctx.inject keeps `tools` an optional dependency: without that service the
    // plugin still serves models, it just has no query tool.
    ctx.inject(["tools"], (toolsCtx) => {
      try {
        const disposeTool = toolsCtx.tools.register({
          name: "trae_multi_accounts",
          description:
            "列出 dsh-trae-multi 当前掌握的 trae.cn 账号：每个账号对应的模型入口 provider、token 到期时间、最近一次探测失败原因、以及是否处于失败冷却中。只读，不消耗额度，不发任何上游请求。",
          parameters: { type: "object", properties: {}, additionalProperties: false },
          output: {
            schema: {
              type: "object",
              properties: {
                accounts: {
                  type: "array",
                  items: {
                    type: "object",
                    properties: {
                      id: { type: "string", description: "账号 id（accountIdOf 算出的 24 位十六进制）" },
                      name: { type: "string", description: "账号名" },
                      provider: { type: "string", description: "该账号的模型入口 provider id" },
                      tokenExpiresAt: { type: "string", description: "token 到期时间（ISO 8601）" },
                      cooling: { type: "boolean", description: "是否因账号级失败处于冷却中" },
                      lastFailure: { type: "string", description: "最近一次模型目录探测的失败原因" },
                    },
                    required: ["id", "provider"],
                    additionalProperties: false,
                  },
                },
                aggregateProvider: { type: "string", description: "在所有账号之间轮转的汇总 provider" },
                catalogModels: { type: "number", description: "共享模型目录中的模型数量" },
                hint: { type: "string", description: "如何新增账号的说明" },
              },
              required: ["accounts", "aggregateProvider"],
              additionalProperties: false,
            },
            render(_args, value) {
              const rows = Array.isArray(value?.accounts) ? value.accounts : [];
              const lines = [
                `trae.cn 账号 ${rows.length} 个 · 共享模型目录 ${value?.catalogModels ?? 0} 个模型`,
              ];
              for (const row of rows) {
                const parts = [`\`${row.provider}\``];
                if (row.tokenExpiresAt) parts.push(`token 到期 ${row.tokenExpiresAt}`);
                if (row.cooling) parts.push("冷却中");
                if (row.lastFailure) parts.push(row.lastFailure);
                lines.push(`- ${row.name ?? row.id} → ${parts.join(" · ")}`);
              }
              if (value?.aggregateProvider) {
                lines.push(`- 汇总入口 \`${value.aggregateProvider}\` 在这些账号之间轮转，并自动跳过失效账号。`);
              }
              if (value?.hint) lines.push("", value.hint);
              return [{ type: "text", text: lines.join("\n") }];
            },
          },
          async execute() {
            const rows = accountRows().map((row) => ({
              id: row.id,
              name: row.name,
              provider: row.provider,
              ...(row.tokenExpiresAt === undefined ? {} : { tokenExpiresAt: row.tokenExpiresAt }),
              cooling: row.cooling,
              ...(row.lastFailure === undefined ? {} : { lastFailure: row.lastFailure }),
            }));
            return {
              accounts: rows,
              aggregateProvider: AGGREGATE_PROVIDER,
              catalogModels: catalog?.current?.().length ?? 0,
              hint: "每个账号一个模型入口，可以同时使用。新增账号有两种方式：在「设置 → Trae CN 多账号」里粘贴凭据导入，或在 Trae 桌面客户端里登录另一个账号后等下一次账号重扫（默认 30 秒）自动镜像进来。每个账号都有独立的设备标识，所以登录一个不会把另一个踢下线。",
            };
          },
        });
        track(disposeTool);
      } catch (error) {
        trace(`cannot register trae_multi_accounts (${error?.message})`);
      }
    });

    // Automatic catalog refresh, every `refreshIntervalMinutes` (default 2 h).
    noteNextRefresh();
    persist();
    const catalogTimer = setInterval(() => {
      void refreshCatalog().then(() => {
        noteNextRefresh();
        void selfTest();
      });
    }, refreshEveryMs);
    catalogTimer.unref?.();
    track(() => clearInterval(catalogTimer));

    const accountTimer = setInterval(() => {
      void sync();
    }, Math.max(10_000, config.rescanIntervalSeconds * 1000));
    accountTimer.unref?.();
    track(() => clearInterval(accountTimer));

    const checkinTimer = setInterval(() => {
      if (config.autoCheckin === false) return;
      void runCheckinRound({ force: false });
    }, Math.max(5 * 60_000, (config.checkinIntervalMinutes ?? 30) * 60_000));
    checkinTimer.unref?.();
    track(() => clearInterval(checkinTimer));
  })().catch((error) => {
    status.phase = "failed";
    status.lastError = error?.message ?? String(error);
    persist();
    trace(`startup failed (${error?.message})`);
  });

  ctx.effect(() => () => {
    stopped = true;
    for (const cleanup of cleanups) {
      try {
        cleanup();
      } catch {
        /* best effort */
      }
    }
    cleanups.length = 0;
    try {
      disposeDiscovery?.();
    } catch {
      /* best effort */
    }
    disposeProviders();
    status.phase = "stopped";
    persist();
  });
}

export { AGGREGATE_PROVIDER, PROVIDER_PREFIX, accountIdOf, providerIdOf, RotatingClient };

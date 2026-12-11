// Behaviour tests for the pure decisions in ../dsh-trae-multi/lib/decisions.js
//
// No test framework and no dependencies: the file runs under plain `node` and
// exits non-zero on the first failure. That keeps CI honest without adding a
// package manager to a bundle that otherwise has none.
import { createHash } from "node:crypto";
import {
  CREDIT_WINDOWS_MS,
  DEVICE_CENTER_PREFIX,
  activeAccountOf,
  accountIdOf,
  deviceIdentityConfidence,
  expiringOf,
  findDeviceConflicts,
  generateUniqueDeviceId,
  identityRank,
  isOfficialModel,
  modelEconomics,
  modelSource,
  orderRotationCandidates,
  planProviderRoutes,
  prefersCandidate,
  providerIdOf,
  rankAccounts,
  safeProfileSlotName,
  sanitizedTraeLaunchEnv,
  seedStorageDocument,
  shouldCooldownFailure,
  traeExecutableCandidates,
} from "../dsh-trae-multi/lib/decisions.js";

let failures = 0;
let checks = 0;

const eq = (label, actual, expected) => {
  checks += 1;
  const a = JSON.stringify(actual);
  const e = JSON.stringify(expected);
  if (a === e) {
    console.log(`ok    ${label}`);
  } else {
    failures += 1;
    console.log(`FAIL  ${label}\n        actual:   ${a}\n        expected: ${e}`);
  }
};

const ok = (label, condition) => eq(label, Boolean(condition), true);

const DAY = 86400000;
// A fixed clock so no test depends on when it runs.
const NOW = Date.UTC(2026, 10, 30, 12, 0, 0);

const model = (over = {}) => ({ id: "x", name: "x", ...over });

// ---------------------------------------------------------------------------
console.log("\n# where a catalog row came from");
// ---------------------------------------------------------------------------
eq("a custom third-party model", modelSource(model({ id: "custom_model_kimi", name: "custom_model_kimi" })), "custom");
ok("a custom model is never official", !isOfficialModel(model({ id: "custom_model_gpt-6", name: "GPT-6" })));
eq("an internal helper", modelSource(model({ id: "title_generation", name: "title_generation" })), "internal");
ok("an internal helper is never official", !isOfficialModel(model({ id: "fast_apply", name: "fast_apply" })));
eq("an official model", modelSource(model({ id: "kimi-k3", name: "Kimi-K3" })), "official");
eq(
  "a retired built-in is legacy, not official",
  modelSource(model({ id: "glm-5", name: "GLM-5" })),
  "legacy",
);
// A model whose id looks official but whose name is not on the list: the NAME is
// the authority, because that is what the vendor publishes.
eq(
  "official id with an unpublished name is legacy",
  modelSource(model({ id: "kimi-k3", name: "Kimi-K3-Unlisted" })),
  "legacy",
);

// ---------------------------------------------------------------------------
console.log("\n# what a row costs");
// ---------------------------------------------------------------------------
const plain = modelEconomics(model({ id: "kimi-k3.1-pro", name: "Kimi-K3.1-Pro", creditMultiplier: 1.2 }));
eq("tier is credit when there is no member branch", plain.tier, "credit");
eq("an absent member branch leaves no memberRate", plain.memberRate, undefined);
eq("the credit rate is carried", plain.creditRate, 1.2);
ok("a rated model is billed", plain.billed === true);

const noRate = modelEconomics(model({ id: "custom_model_1M", name: "custom_model_1M" }));
eq("a custom model is not billed", noRate.billed, false);
eq("a custom model has tier custom", noRate.tier, "custom");
eq("no rate means no creditRate key", "creditRate" in noRate, false);

const memberRow = modelEconomics(
  model({
    id: "Doubao-Seed-2.1-Turbo",
    name: "Seed-2.1-Turbo",
    creditMultiplier: 0.2,
    activityDiscount: { member: { rate: 0.1, beforeRate: 0.4, discountPercent: 25 } },
  }),
);
eq("a member branch makes the tier member", memberRow.tier, "member");
eq("the member rate is exposed", memberRow.memberRate, 0.1);
eq("the member discount ratio is passed through literally", memberRow.memberDiscountPercent, 25);
ok("a member-discounted model still bills credits", memberRow.billed === true);

// ---------------------------------------------------------------------------
console.log("\n# credits expiring inside a window");
// ---------------------------------------------------------------------------
const pack = (limit, consumed, endsInMs) => ({ limit, consumed, endTimeMs: NOW + endsInMs });

eq("no packs is zero", expiringOf({ packs: [] }, DAY, NOW), 0);
eq("no reading is zero", expiringOf(undefined, DAY, NOW), 0);
eq(
  "a pack inside the window counts its remainder",
  expiringOf({ packs: [pack(500, 36.55, 0.2 * DAY)] }, DAY, NOW),
  463.45,
);
eq(
  "a pack outside the window is ignored",
  expiringOf({ packs: [pack(500, 0, 30 * DAY)] }, DAY, NOW),
  0,
);
eq(
  "a pack without a limit is skipped, not guessed",
  expiringOf({ packs: [{ endTimeMs: NOW + 1000 }] }, DAY, NOW),
  0,
);
eq(
  "an already-expired pack contributes nothing negative",
  expiringOf({ packs: [pack(100, 200, -DAY)] }, DAY, NOW),
  0,
);
eq(
  "sums across several packs inside the window",
  expiringOf({ packs: [pack(100, 0, DAY), pack(50, 10, 2 * DAY)] }, CREDIT_WINDOWS_MS[1], NOW),
  140,
);

// ---------------------------------------------------------------------------
console.log("\n# who should spend next");
// ---------------------------------------------------------------------------
const account = (id, name, reading) => ({ id, accountName: name, reading });
const ranked = rankAccounts(
  [
    account("a-big-long", "Long", { packs: [], remaining: 5000 }),
    account("b-small-soon", "Soon", { packs: [pack(100, 0, DAY)], remaining: 100 }),
  ],
  NOW,
);
eq("expiring credits outrank a larger long balance", ranked[0].id, "b-small-soon");

const tie = rankAccounts(
  [
    account("c-small", "Small", { packs: [], remaining: 100 }),
    account("d-big", "Big", { packs: [], remaining: 900 }),
  ],
  NOW,
);
eq("with nothing expiring, the larger balance wins", tie[0].id, "d-big");

// ---------------------------------------------------------------------------
console.log("\n# which account is in use");
// ---------------------------------------------------------------------------
const accounts = [
  { id: "acct-a", accountName: "A" },
  { id: "acct-b", accountName: "B" },
];
const readings = {
  "acct-a": { packs: [], remaining: 100 },
  "acct-b": { packs: [pack(300, 0, DAY)], remaining: 300 },
};

const auto = activeAccountOf({ accounts, pinned: "", readings, now: NOW });
eq("automatic picks the expiring one", auto.id, "acct-b");
eq("automatic is reported as auto", auto.mode, "auto");
eq("the display name comes from the account", auto.name, "B");

const pinned = activeAccountOf({ accounts, pinned: "acct-a", readings, now: NOW });
eq("a pin wins over the ranking", pinned.id, "acct-a");
eq("a pin is reported as pinned", pinned.mode, "pinned");

// A pin pointing at a deleted account must not leave the provider serving nothing.
const stalePin = activeAccountOf({ accounts, pinned: "acct-gone", readings, now: NOW });
eq("a stale pin falls back to automatic", stalePin.mode, "auto");
eq("a stale pin still yields an account", stalePin.id, "acct-b");

eq(
  "no accounts means no answer",
  activeAccountOf({ accounts: [], pinned: "", readings: {}, now: NOW }),
  undefined,
);
const allFailed = activeAccountOf({
  accounts,
  pinned: "",
  readings: { "acct-a": { error: "boom" }, "acct-b": { error: "boom" } },
  now: NOW,
});
eq("every failed reading means no automatic answer", allFailed, undefined);

// ---------------------------------------------------------------------------
console.log("\n# ids");
// ---------------------------------------------------------------------------
const idA = accountIdOf({ edition: "cn", userId: "608474972302107" }, createHash);
const idB = accountIdOf({ edition: "cn", userId: "608474972302107" }, createHash);
const idC = accountIdOf({ edition: "cn", userId: "1062575563870548" }, createHash);
eq("the same credential gives the same id", idA, idB);
ok("different users give different ids", idA !== idC);
eq("the id is 24 hex characters", idA.length, 24);
ok("the id is hex only", /^[0-9a-f]{24}$/.test(idA));

const idByName = accountIdOf({ edition: "cn", accountName: "someone" }, createHash);
ok("a credential without a userId falls back to its name", /^[0-9a-f]{24}$/.test(idByName));
eq(
  "the provider id is the id prefix",
  providerIdOf(idA),
  `trae-cn-${idA.slice(0, 8)}`,
);

// ---------------------------------------------------------------------------
console.log("\n# device identity confidence");
// ---------------------------------------------------------------------------
const dc = (suffix) => `${DEVICE_CENTER_PREFIX}${suffix}`;
const storageWith = (...suffixes) => {
  const storage = { "theme": "dark", "iCubeAuthInfo://usertag": "{}" };
  for (const suffix of suffixes) storage[dc(suffix)] = "{\"privateKeyPEM\":\"p\"}";
  return storage;
};

eq("one numeric device is unambiguous", deviceIdentityConfidence(storageWith("1893271566521547")), "unique");
eq(
  "a single aha-prefixed device keeps the legacy contract",
  deviceIdentityConfidence(storageWith("aha-67f33bb672a26d68824fffed160aa441")),
  "legacy",
);
eq(
  "two numeric devices cannot be attributed",
  deviceIdentityConfidence(storageWith("1773927092467619", "1893271566521547")),
  "ambiguous",
);
eq(
  "the observed three-entry install is ambiguous",
  deviceIdentityConfidence(
    storageWith("aha-67f33bb672a26d68824fffed160aa441", "1773927092467619", "1893271566521547"),
  ),
  "ambiguous",
);
eq(
  "one numeric plus one aha entry resolves to the numeric one",
  deviceIdentityConfidence(storageWith("aha-67f33bb672a26d68824fffed160aa441", "1893271566521547")),
  "unique",
);
eq("no device entry at all is ambiguous", deviceIdentityConfidence(storageWith()), "ambiguous");
eq("an empty document is ambiguous", deviceIdentityConfidence({}), "ambiguous");
eq("a null document is ambiguous", deviceIdentityConfidence(null), "ambiguous");
eq("an array is not a document", deviceIdentityConfidence([]), "ambiguous");
eq(
  "a key with an empty suffix names no device",
  deviceIdentityConfidence({ [DEVICE_CENTER_PREFIX]: "{}" }),
  "ambiguous",
);
eq(
  "an unrelated key that merely contains the prefix is ignored",
  deviceIdentityConfidence({ "x-iCubeAuthInfo://icube-dc:123": "{}", [dc("456")]: "{}" }),
  "unique",
);
eq("a 16-digit id is numeric", deviceIdentityConfidence(storageWith("1234567890123456")), "unique");
eq("a short numeric id is numeric too", deviceIdentityConfidence(storageWith("42")), "unique");

eq("unique ranks above legacy", identityRank("unique") > identityRank("legacy"), true);
eq("legacy ranks above ambiguous", identityRank("legacy") > identityRank("ambiguous"), true);
eq("an unknown rank is the lowest", identityRank("nonsense"), 0);

// ---------------------------------------------------------------------------
console.log("\n# duplicate login preference");
// ---------------------------------------------------------------------------
const login = (expiresAtMs, confidence, refreshable) => ({ expiresAtMs, confidence, refreshable });

eq("no incumbent means the candidate wins", prefersCandidate(login(NOW, "ambiguous", false), undefined), true);

// Rule 1: refreshability outranks everything else.
eq(
  "a refreshable copy beats a longer-lived one that cannot refresh",
  prefersCandidate(login(NOW - DAY, "unique", true), login(NOW + DAY, "unique", false)),
  true,
);
eq(
  "a copy that cannot refresh never displaces a refreshable one",
  prefersCandidate(login(NOW + DAY, "unique", false), login(NOW - DAY, "unique", true)),
  false,
);
eq(
  "refreshability outranks a cleaner identity too",
  prefersCandidate(login(NOW, "ambiguous", true), login(NOW, "unique", false)),
  true,
);
eq(
  "the measured case: refreshable mirror beats the non-refreshable client install",
  prefersCandidate(login(NOW - 1.5 * DAY, "unique", true), login(NOW, "ambiguous", false)),
  true,
);

// Rule 2: among equally refreshable copies the cleaner identity wins.
eq(
  "among refreshable copies the cleaner identity wins",
  prefersCandidate(login(NOW, "unique", true), login(NOW, "ambiguous", true)),
  true,
);
eq(
  "among refreshable copies a dirtier identity loses",
  prefersCandidate(login(NOW, "ambiguous", true), login(NOW, "unique", true)),
  false,
);

// Rule 3: expiry only settles a full tie on the first two rules.
eq(
  "with equal health the longer-lived token wins",
  prefersCandidate(login(NOW + DAY, "unique", true), login(NOW, "unique", true)),
  true,
);
eq(
  "with equal health the shorter-lived token loses",
  prefersCandidate(login(NOW - DAY, "unique", true), login(NOW, "unique", true)),
  false,
);
eq(
  "a full tie keeps the incumbent",
  prefersCandidate(login(NOW, "unique", true), login(NOW, "unique", true)),
  false,
);
eq(
  "two copies that can neither refresh nor identify themselves fall back to expiry",
  prefersCandidate(login(NOW + DAY, "ambiguous", false), login(NOW, "ambiguous", false)),
  true,
);

// Missing fields must not make a copy look healthy.
eq(
  "an absent refreshable flag is not refreshable",
  prefersCandidate(login(NOW, "unique", true), { expiresAtMs: NOW, confidence: "unique" }),
  true,
);
eq(
  "a missing expiry is treated as epoch zero",
  prefersCandidate({ confidence: "unique", refreshable: true }, { confidence: "unique", refreshable: true }),
  false,
);

// ---------------------------------------------------------------------------
console.log("\n# shim routes vs registered Host providers");
// ---------------------------------------------------------------------------
const acctRouteA = { label: "trae-cn-4b8b948d", client: "a" };
const acctRouteB = { label: "trae-cn-fab37cc7", client: "b" };
const aggRoute = { label: "trae-multi-cn", client: "rotator" };

const defaultPlan = planProviderRoutes({
  accountRoutes: [acctRouteA, acctRouteB],
  aggregateRoute: aggRoute,
  perAccount: false,
  aggregate: true,
});
eq(
  "default config mounts every account and the aggregate route on the shim for probing",
  defaultPlan.shimRoutes.map((r) => r.label),
  ["trae-cn-4b8b948d", "trae-cn-fab37cc7", "trae-multi-cn"],
);
eq(
  "default config registers only the aggregate provider with the Host picker",
  defaultPlan.providerRoutes.map((r) => r.label),
  ["trae-multi-cn"],
);

const perAccountPlan = planProviderRoutes({
  accountRoutes: [acctRouteA, acctRouteB],
  aggregateRoute: aggRoute,
  perAccount: true,
  aggregate: true,
});
eq(
  "perAccount=true exposes per-account and aggregate providers",
  perAccountPlan.providerRoutes.map((r) => r.label),
  ["trae-cn-4b8b948d", "trae-cn-fab37cc7", "trae-multi-cn"],
);
eq(
  "perAccount=true keeps every route on the shim",
  perAccountPlan.shimRoutes.map((r) => r.label),
  ["trae-cn-4b8b948d", "trae-cn-fab37cc7", "trae-multi-cn"],
);

const perAccountOnlyPlan = planProviderRoutes({
  accountRoutes: [acctRouteA, acctRouteB],
  aggregateRoute: undefined,
  perAccount: true,
  aggregate: false,
});
eq(
  "aggregate=false mounts only per-account routes",
  perAccountOnlyPlan.shimRoutes.map((r) => r.label),
  ["trae-cn-4b8b948d", "trae-cn-fab37cc7"],
);
eq(
  "aggregate=false registers only per-account providers",
  perAccountOnlyPlan.providerRoutes.map((r) => r.label),
  ["trae-cn-4b8b948d", "trae-cn-fab37cc7"],
);

const disabledPlan = planProviderRoutes({
  accountRoutes: [acctRouteA, acctRouteB],
  aggregateRoute: aggRoute,
  perAccount: false,
  aggregate: false,
});
eq("both disabled starts no shim routes", disabledPlan.shimRoutes, []);
eq("both disabled registers no Host providers", disabledPlan.providerRoutes, []);

// ---------------------------------------------------------------------------
console.log("\n# same-device conflict detection");
// ---------------------------------------------------------------------------
const noConflict = findDeviceConflicts([
  { id: "4b8b948d", name: "王少", deviceId: "1893271566521547" },
  { id: "fab37cc7", name: "Tony", deviceId: "1773927092467619" },
]);
eq("distinct device ids produce no conflicts", noConflict.groups, []);
eq("distinct device ids leave byAccountId empty", noConflict.byAccountId.size, 0);

const sharedDevice = findDeviceConflicts([
  { id: "4b8b948d", name: "王少", deviceId: "2147820654619257" },
  { id: "fab37cc7", name: "Tony", deviceId: "2147820654619257" },
  { id: "99999999", name: "Solo", deviceId: "3333333333333333" },
  { id: "00000000", name: "NoDev", deviceId: undefined },
]);
eq("shared device id is grouped as a single conflict", sharedDevice.groups.length, 1);
eq("conflict group reports the shared device id", sharedDevice.groups[0].deviceId, "2147820654619257");
eq("王少 sees Tony as its conflict sibling", sharedDevice.byAccountId.get("4b8b948d"), ["Tony"]);
eq("Tony sees 王少 as its conflict sibling", sharedDevice.byAccountId.get("fab37cc7"), ["王少"]);
eq("unrelated account is not flagged", sharedDevice.byAccountId.has("99999999"), false);
eq("missing deviceId is not flagged", sharedDevice.byAccountId.has("00000000"), false);

// ---------------------------------------------------------------------------
console.log("\n# isolated login profile seeding and executable discovery");
// ---------------------------------------------------------------------------
let seq = 0;
const deterministicDid = generateUniqueDeviceId([], () => (seq += 1));
eq("generated device id is 16 digits", deterministicDid.length, 16);
ok("generated device id is numeric with non-zero first digit", /^[1-9]\d{15}$/.test(deterministicDid));

// Collision avoidance: first generated candidate collides, second succeeds.
let attemptIndex = 0;
const avoided = generateUniqueDeviceId(["2222222222222222"], (min) => {
  const firstBatch = attemptIndex < 16;
  attemptIndex += 1;
  return firstBatch ? (min === 1 ? 1 : 2) : (min === 1 ? 3 : 4);
});
ok("collision is skipped for a fresh device id", avoided !== "2222222222222222" && /^[1-9]\d{15}$/.test(avoided));

const seeded = JSON.parse(seedStorageDocument("1893271566521547"));
eq("seeded storage sets device_id", seeded.device_id, "1893271566521547");
eq("seeded storage sets has_device_id_updated_to_aha to string false", seeded.has_device_id_updated_to_aha, "false");

eq("safe slot name strips traversal and non-ASCII", safeProfileSlotName("../王少/..", "ab12"), "login-account-ab12");
eq("safe slot name keeps clean ascii prefix and suffix", safeProfileSlotName("4b8b948d", "k9x1"), "login-4b8b948d-k9x1");

const winCandidates = traeExecutableCandidates({
  platform: "win32",
  home: "C:\\Users\\Tony",
  env: {
    LOCALAPPDATA: "C:\\Users\\Tony\\AppData\\Local",
    ProgramFiles: "C:\\Program Files",
    PATH: "C:\\Windows;D:\\Custom\\Trae CN\\bin",
  },
  configured: "E:\\MyTrae\\Trae CN.exe",
});
eq("configured executable comes first on Windows", winCandidates[0], "E:\\MyTrae\\Trae CN.exe");
ok("default LocalAppData executable is included", winCandidates.includes("C:\\Users\\Tony\\AppData\\Local\\Programs\\Trae CN\\Trae CN.exe"));
ok("PATH Trae CN\\bin parent executable is discovered", winCandidates.includes("D:\\Custom\\Trae CN\\Trae CN.exe"));

const macCandidates = traeExecutableCandidates({ platform: "darwin", home: "/Users/tony" });
eq("macOS checks /Applications/Trae CN.app first", macCandidates[0], "/Applications/Trae CN.app");

const cleanEnv = sanitizedTraeLaunchEnv({
  PATH: "C:\\Windows",
  LOCALAPPDATA: "C:\\Users\\Tony\\AppData\\Local",
  ELECTRON_RUN_AS_NODE: "1",
  electron_no_asar: "1",
  NODE_OPTIONS: "--max-old-space-size=4096",
  NODE_PATH: "C:\\foo",
  VSCODE_IPC_HOOK: "\\\\.\\pipe\\x",
  CHROME_CRASHPAD_PIPE_NAME: "pipe",
  CUSTOM_OK: "keep",
});
eq("sanitized env strips ELECTRON_RUN_AS_NODE", "ELECTRON_RUN_AS_NODE" in cleanEnv, false);
eq("sanitized env strips lowercase electron_*", "electron_no_asar" in cleanEnv, false);
eq("sanitized env strips NODE_OPTIONS", "NODE_OPTIONS" in cleanEnv, false);
eq("sanitized env strips VSCODE_*", "VSCODE_IPC_HOOK" in cleanEnv, false);
eq("sanitized env keeps normal OS vars", cleanEnv.LOCALAPPDATA, "C:\\Users\\Tony\\AppData\\Local");
eq("sanitized env keeps unrelated vars", cleanEnv.CUSTOM_OK, "keep");

// ---------------------------------------------------------------------------
console.log("\n# rate-limit cooldown and automatic failover ordering");
// ---------------------------------------------------------------------------
eq("soft_rate (429 / 4011) triggers account cooldown", shouldCooldownFailure("soft_rate"), true);
eq("authentication (401) triggers account cooldown", shouldCooldownFailure("authentication"), true);
eq("hard_credit (4008) triggers account cooldown", shouldCooldownFailure("hard_credit"), true);
eq("client error (400) does not cool the whole account", shouldCooldownFailure("client"), false);

const rotEntries = [
  { accountId: "wang", label: "trae-cn-wang" },
  { accountId: "tony", label: "trae-cn-tony" },
];
const cooledWang = new Map([["trae-cn-wang", NOW + 60_000]]);

eq(
  "auto mode moves a cooling primary account behind healthy accounts",
  orderRotationCandidates({
    entries: rotEntries,
    primaryId: "wang",
    pinnedId: "",
    cooledUntilByLabel: cooledWang,
    now: NOW,
  }).map((e) => e.accountId),
  ["tony", "wang"],
);

eq(
  "pinned mode still tries the explicitly pinned account first even while cooling",
  orderRotationCandidates({
    entries: rotEntries,
    primaryId: "wang",
    pinnedId: "wang",
    cooledUntilByLabel: cooledWang,
    now: NOW,
  }).map((e) => e.accountId),
  ["wang", "tony"],
);

eq(
  "expired cooldown restores primary account to the front",
  orderRotationCandidates({
    entries: rotEntries,
    primaryId: "wang",
    pinnedId: "",
    cooledUntilByLabel: cooledWang,
    now: NOW + 61_000,
  }).map((e) => e.accountId),
  ["wang", "tony"],
);

eq(
  "when every account is cooling, all entries are still tried in priority order",
  orderRotationCandidates({
    entries: rotEntries,
    primaryId: "wang",
    pinnedId: "",
    cooledUntilByLabel: new Map([
      ["trae-cn-wang", NOW + 60_000],
      ["trae-cn-tony", NOW + 60_000],
    ]),
    now: NOW,
  }).map((e) => e.accountId),
  ["wang", "tony"],
);

// ---------------------------------------------------------------------------
console.log(`\n${checks} checks, ${failures} failure(s)`);
if (failures > 0) process.exit(1);
console.log("decisions OK");

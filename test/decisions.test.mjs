// Behaviour tests for the pure decisions in ../dsh-trae-multi/lib/decisions.js
//
// No test framework and no dependencies: the file runs under plain `node` and
// exits non-zero on the first failure. That keeps CI honest without adding a
// package manager to a bundle that otherwise has none.
import { createHash } from "node:crypto";
import {
  CREDIT_WINDOWS_MS,
  activeAccountOf,
  accountIdOf,
  expiringOf,
  isOfficialModel,
  modelEconomics,
  modelSource,
  providerIdOf,
  rankAccounts,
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
console.log(`\n${checks} checks, ${failures} failure(s)`);
if (failures > 0) process.exit(1);
console.log("decisions OK");

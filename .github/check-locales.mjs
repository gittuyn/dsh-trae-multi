// Check that every `t("key")` the client asks for exists in both locale tables.
//
// The client bundle registers its own zh/en dictionaries and calls them through a
// `t()` passed down as a prop. A key present in one language and missing in the
// other renders as the raw key in that language — a bug that is invisible in
// whichever language the author was testing, which is why it is checked in CI.
import { readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const clientPath = join(root, "dsh-trae-multi", "client.js");
const source = readFileSync(clientPath, "utf8");

/** Extract `const <lang> = { ... };` up to the closing brace at column 4. */
const tableOf = (lang) => {
  const start = source.indexOf(`const ${lang} = {`);
  if (start < 0) return undefined;
  const end = source.indexOf("\n    };", start);
  if (end < 0) return undefined;
  return source.slice(start, end);
};

const keysOf = (block) => {
  const keys = new Map();
  for (const match of block.matchAll(/^\s+"([^"]+)":/gm)) {
    const key = match[1];
    keys.set(key, (keys.get(key) ?? 0) + 1);
  }
  return keys;
};

const zhBlock = tableOf("zh");
const enBlock = tableOf("en");
if (zhBlock === undefined || enBlock === undefined) {
  console.error("could not locate the zh/en locale tables in client.js");
  process.exit(1);
}
const zh = keysOf(zhBlock);
const en = keysOf(enBlock);

const failures = [];

// 1) Duplicate keys: the later definition silently wins, so one of the two texts
//    the author wrote is dead code and the pair has drifted.
for (const [lang, table] of [["zh", zh], ["en", en]]) {
  for (const [key, count] of table) {
    if (count > 1) failures.push(`${lang}: duplicate key "${key}" (${count}×)`);
  }
}

// 2) Parity: a key in one language must exist in the other.
for (const [key] of zh) if (!en.has(key)) failures.push(`en is missing "${key}"`);
for (const [key] of en) if (!zh.has(key)) failures.push(`zh is missing "${key}"`);

// 3) Every static t("…") call site must resolve. Dynamic keys built from a
//    template literal are verified separately below by shape.
const used = new Set();
for (const match of source.matchAll(/\bt\("([^"]+)"\)/g)) {
  const key = match[1];
  // `t("div")`-style calls do not exist; skip obvious DOM vocabulary so a
  // createElement argument is never mistaken for a locale key.
  if (["div", "span", "button", "style", "textarea", "input"].includes(key)) continue;
  used.add(key);
}
for (const key of used) {
  if (!zh.has(key)) failures.push(`t("${key}") is not in the zh table`);
  if (!en.has(key)) failures.push(`t("${key}") is not in the en table`);
}

// 4) Template-built keys: `composer.state.${state}` must have one entry per value
//    the code can produce. Only check the known families.
const families = [
  { pattern: /t\(`composer\.state\.\$\{[^}]+\}`\)/, prefix: "composer.state.", values: ["ready", "cooling", "failed", "unknown"] },
  { pattern: /t\(`label\.checkinOutcome\.\$\{[^}]+\}`\)/, prefix: "label.checkinOutcome.", values: ["claimed", "already", "device-blocked", "disabled", "refused", "no-device", "busy", "failed"] },
  { pattern: /t\(`phase\.\$\{[^}]+\}`\)/, prefix: "phase.", values: ["starting", "no-connect-trae", "no-account", "disabled", "register-failed", "failed", "stopped"] },
];
for (const family of families) {
  if (!family.pattern.test(source)) continue;
  for (const value of family.values) {
    const key = `${family.prefix}${value}`;
    if (!zh.has(key)) failures.push(`dynamic key "${key}" is not in the zh table`);
    if (!en.has(key)) failures.push(`dynamic key "${key}" is not in the en table`);
  }
}

console.log(`locale keys: zh=${zh.size} en=${en.size} call sites=${used.size}`);
if (failures.length > 0) {
  console.error(`\n${failures.length} locale problem(s):`);
  for (const failure of failures) console.error(`  - ${failure}`);
  process.exit(1);
}
console.log("locales OK");

// Check that the manifest describes files that are actually present.
//
// A bundle that declares a `files` entry, a `main`, an export or a patch path
// which does not exist installs "successfully" and then fails at runtime, which
// is the most expensive kind of mistake to find. Everything here is a claim the
// package makes about itself; this script checks the claim against the disk.
import { existsSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const pkgDir = join(root, "dsh-trae-multi");
const pkgPath = join(pkgDir, "package.json");

const failures = [];
const check = (label, ok, detail) => {
  if (ok) {
    console.log(`ok    ${label}`);
  } else {
    failures.push(`${label}${detail === undefined ? "" : ` — ${detail}`}`);
    console.log(`FAIL  ${label}${detail === undefined ? "" : ` — ${detail}`}`);
  }
};

if (!existsSync(pkgPath)) {
  console.error(`missing ${pkgPath}`);
  process.exit(1);
}
const pkg = JSON.parse(readFileSync(pkgPath, "utf8"));

check("package name is dsh-trae-multi", pkg.name === "dsh-trae-multi", pkg.name);
check("package is type: module", pkg.type === "module", pkg.type);
check("version looks like semver", /^\d+\.\d+\.\d+/.test(String(pkg.version)), pkg.version);

// main / exports
const main = typeof pkg.main === "string" ? pkg.main : undefined;
check("main exists", main !== undefined && existsSync(join(pkgDir, main)), main);
for (const [key, value] of Object.entries(pkg.exports ?? {})) {
  const target = typeof value === "string" ? value : value?.import ?? value?.default;
  if (typeof target !== "string") continue;
  if (target.includes("*")) continue; // glob exports are checked via `files` below
  check(`export "${key}" exists`, existsSync(join(pkgDir, target)), target);
}

// files[]
for (const entry of pkg.files ?? []) {
  if (typeof entry !== "string" || entry.startsWith("!")) continue;
  check(`files[] entry exists: ${entry}`, existsSync(join(pkgDir, entry)), join(pkgDir, entry));
}

// The bundle patch the host reads.
const patch = pkg.dsh?.bundle?.patch;
check("dsh.bundle.patch is declared", typeof patch === "string", patch);
if (typeof patch === "string") {
  check("dsh.bundle.patch exists", existsSync(join(pkgDir, patch)), patch);
  const text = existsSync(join(pkgDir, patch)) ? readFileSync(join(pkgDir, patch), "utf8") : "";
  check(`patch registers ${pkg.name}`, text.includes(pkg.name), "entry name");
}

// Client half: the web loader needs the module and the slots locales.
const client = pkg.dsh?.client;
check("dsh.client.platform is web", client?.platform === "web", client?.platform);
check("dsh.client.inject lists ui-slots", Array.isArray(client?.inject) && client.inject.includes("@deepseek-ai/dsh-client-ui-slots"));
check("dsh.client.inject lists locale", Array.isArray(client?.inject) && client.inject.includes("@deepseek-ai/dsh-client-locale"));
check("declared client entry exists", existsSync(join(pkgDir, "client.js")));

// The vendored protocol bundle is the reason this plugin is standalone. Keep a
// check that it exists and does not re-export the peer's apply(), which would
// register a second provider set behind the host's back.
const protocolPath = join(pkgDir, "lib", "trae-protocol.js");
check("vendored protocol exists", existsSync(protocolPath));
if (existsSync(protocolPath)) {
  const source = readFileSync(protocolPath, "utf8");
  const exportMatch = source.match(/export\s*\{([^}]*)\}\s*;?\s*$/);
  const exported = (exportMatch?.[1] ?? "").split(",").map((item) => item.trim()).filter(Boolean);
  check("vendored protocol exports a symbol list", exported.length > 0, `${exported.length} symbol(s)`);
  check("vendored protocol does not export apply", !exported.includes("apply"));
  check("vendored protocol exports TraeCatalog", exported.includes("TraeCatalog"));
}

// Locale resources referenced by the exports glob.
for (const lang of ["en", "zh"]) {
  check(`locale/${lang}.json exists`, existsSync(join(pkgDir, "locale", `${lang}.json`)));
}

if (failures.length > 0) {
  console.error(`\n${failures.length} manifest problem(s):`);
  for (const failure of failures) console.error(`  - ${failure}`);
  process.exit(1);
}
console.log("\nmanifest OK");

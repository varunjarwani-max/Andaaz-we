import { cpSync, existsSync, mkdirSync, readdirSync, rmSync } from "node:fs";
import { execFileSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const DIST_DIR = path.join(ROOT, "dist");

function collectScripts(dir, ext) {
  const full = path.join(ROOT, dir);
  if (!existsSync(full)) return [];
  return readdirSync(full)
    .filter((name) => name.endsWith(ext))
    .map((name) => path.join(dir, name));
}

const filesToCheck = [
  "server.mjs",
  ...collectScripts("lib", ".mjs"),
  ...collectScripts("assets/js", ".js"),
  ...collectScripts("scripts", ".mjs"),
];

for (const file of filesToCheck) {
  execFileSync(process.execPath, ["--check", path.join(ROOT, file)], {
    stdio: "inherit",
  });
}

// Build a clean public-only static output directory for AWS Amplify (dist/).
// Never copy server.mjs, lib/, backend/, package.json, or .env* into dist/.
rmSync(DIST_DIR, { recursive: true, force: true });
mkdirSync(DIST_DIR, { recursive: true });
cpSync(path.join(ROOT, "index.html"), path.join(DIST_DIR, "index.html"));
cpSync(path.join(ROOT, "assets"), path.join(DIST_DIR, "assets"), {
  recursive: true,
});

console.log("Build passed: all scripts valid and static site written to dist/.");

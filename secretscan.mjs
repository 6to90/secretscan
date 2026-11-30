#!/usr/bin/env node
// secretscan [dir] [--json] : find leaked API keys / private keys in a project. Zero dependencies.
import { realpathSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

const RULES = [
  ["AWS access key", /\bAKIA[0-9A-Z]{16}\b/],
  ["GitHub token", /\bgh[pousr]_[A-Za-z0-9]{36,}\b/],
  ["Private key block", /-----BEGIN (?:RSA |EC |OPENSSH |DSA )?PRIVATE KEY-----/],
  ["Slack token", /\bxox[abprs]-[A-Za-z0-9-]{10,}\b/],
  ["Stripe live key", /\b[sr]k_live_[A-Za-z0-9]{20,}\b/],
  ["Google API key", /\bAIza[0-9A-Za-z_-]{35}\b/],
  ["Groq API key", /\bgsk_[A-Za-z0-9]{40,}\b/],
  ["Anthropic API key", /\bsk-ant-[A-Za-z0-9_-]{20,}\b/],
  ["OpenAI API key", /\bsk-(?:proj-)?[A-Za-z0-9_-]{32,}\b/],
  ["Crypto private key (64 hex)", /(?:private[_-]?key|secret)["']?\s*[:=]\s*["']?(?:0x)?[0-9a-fA-F]{64}\b/i],
];
const SKIP_DIRS = new Set(["node_modules", ".git", ".next", "dist", "build", "coverage", ".vercel"]);
const MAX_BYTES = 1_000_000; // shortcut: skip files over 1MB, raise if secrets hide in big bundles

export const mask = (s) => (s.length <= 8 ? "****" : `${s.slice(0, 4)}…${s.slice(-2)}`);

export function scanText(text) {
  const hits = [];
  text.split("\n").forEach((line, i) => {
    if (line.length > 2000) return; // minified line
    for (const [rule, re] of RULES) {
      const m = line.match(re);
      if (m) { hits.push({ line: i + 1, rule, preview: mask(m[0]) }); break; }
    }
  });
  return hits;
}

function* walk(dir) {
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    if (e.isDirectory()) { if (!SKIP_DIRS.has(e.name)) yield* walk(join(dir, e.name)); }
    else if (e.isFile()) yield join(dir, e.name);
  }
}

export function scanDir(root) {
  const out = [];
  for (const f of walk(root)) {
    if (statSync(f).size > MAX_BYTES) continue;
    const buf = readFileSync(f);
    if (buf.includes(0)) continue; // binary
    for (const h of scanText(buf.toString("utf8"))) out.push({ file: f, ...h });
  }
  return out;
}

if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) { // realpath: npx runs us through a symlink
  const args = process.argv.slice(2);
  const json = args.includes("--json");
  const hits = scanDir(args.find((a) => !a.startsWith("--")) ?? ".");
  if (json) console.log(JSON.stringify(hits, null, 2));
  else {
    for (const h of hits) console.log(`${h.file}:${h.line}  ${h.rule}  ${h.preview}`);
    console.log(hits.length ? `\n${hits.length} potential secret(s). Rotate them, then remove from history.` : "No secrets found.");
  }
  process.exit(hits.length ? 1 : 0);
}

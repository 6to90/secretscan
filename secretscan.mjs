#!/usr/bin/env node
// secretscan [dir] [--staged] [--json] : find leaked API keys / private keys before you commit. Zero dependencies.
import { execFileSync } from "node:child_process";
import { readdirSync, readFileSync, realpathSync, statSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const PLACEHOLDER = /^(?:password|pass|passwd|changeme|secret|xxx+|\*+|your[-_]?\w*|<[^>]*>|\[[^\]]*\]|\$\{?\w+\}?)$/i;
// [name, regex, optional filter(match) -> false to drop (placeholders)]
const RULES = [
  ["AWS access key", /\bAKIA[0-9A-Z]{16}\b/],
  ["GitHub token", /\bgh[pousr]_[A-Za-z0-9]{36,}\b/],
  ["GitHub fine-grained token", /\bgithub_pat_[A-Za-z0-9_]{50,}\b/],
  ["Private key block", /-----BEGIN (?:RSA |EC |OPENSSH |DSA |PGP )?PRIVATE KEY(?: BLOCK)?-----/],
  ["Slack token", /\bxox[abprs]-[A-Za-z0-9-]{10,}\b/],
  ["Stripe live key", /\b[sr]k_live_[A-Za-z0-9]{20,}\b/],
  ["Google API key", /\bAIza[0-9A-Za-z_-]{35}\b/],
  ["Groq API key", /\bgsk_[A-Za-z0-9]{40,}\b/],
  ["Anthropic API key", /\bsk-ant-[A-Za-z0-9_-]{20,}\b/],
  ["OpenAI API key", /\bsk-(?:proj-)?[A-Za-z0-9_-]{32,}\b/],
  ["npm token", /\bnpm_[A-Za-z0-9]{36}\b/],
  ["SendGrid API key", /\bSG\.[A-Za-z0-9_-]{22}\.[A-Za-z0-9_-]{43}\b/],
  ["Twilio API key", /\bSK[0-9a-f]{32}\b/],
  ["Database URL with password", /\b(?:postgres(?:ql)?|mysql|mongodb(?:\+srv)?|redis|amqp):\/\/[^\s:@/'"]+:([^\s@/'"]{3,})@/i, (m) => !PLACEHOLDER.test(m[1])],
  ["Crypto private key (64 hex)", /(?:private[_-]?key|secret)["']?\s*[:=]\s*["']?(?:0x)?[0-9a-fA-F]{64}\b/i],
];
const SKIP_DIRS = new Set(["node_modules", ".git", ".next", "dist", "build", "coverage", ".vercel", ".turbo"]);
const MAX_BYTES = 1_000_000; // shortcut: skip files over 1MB, raise if secrets hide in big bundles
export const IGNORE_MARK = "secretscan:ignore"; // put on the same line to silence a known false positive

export const mask = (s) => (s.length <= 8 ? "****" : `${s.slice(0, 4)}…${s.slice(-2)}`);
export const clean = (v) => String(v).replace(/[\x00-\x1f\x7f-\x9f]/g, "?"); // paths are untrusted: no terminal escapes

export function scanText(text) {
  const hits = [];
  text.split("\n").forEach((line, i) => {
    if (line.length > 2000 || line.includes(IGNORE_MARK)) return; // minified line / explicitly ignored
    const seen = [];
    for (const [rule, re, keep] of RULES) {
      const m = line.match(re);
      if (!m || (keep && !keep(m)) || seen.some((s) => s.includes(m[0]))) continue; // a more specific rule already took it
      seen.push(m[0]);
      hits.push({ line: i + 1, rule, preview: mask(m[0]) });
    }
  });
  return hits;
}

function* walk(dir, skipped) {
  let entries;
  try { entries = readdirSync(dir, { withFileTypes: true }); } catch (e) { skipped.push(`${dir} (${e.code})`); return; }
  for (const e of entries) {
    if (e.isDirectory()) { if (!SKIP_DIRS.has(e.name)) yield* walk(join(dir, e.name), skipped); }
    else if (e.isFile()) yield join(dir, e.name);
  }
}

function scanFile(path, read, out, skipped) {
  try {
    const buf = read(path);
    if (buf.length > MAX_BYTES || buf.includes(0)) return; // too big / binary
    for (const h of scanText(buf.toString("utf8"))) out.push({ file: path, ...h });
  } catch (e) { skipped.push(`${path} (${e.code ?? "unreadable"})`); }
}

// Unreadable files are reported, never silently treated as clean.
export function scanDir(root) {
  const out = [], skipped = [];
  statSync(root); // throws a clear error for a bad path
  for (const f of walk(root, skipped)) scanFile(f, readFileSync, out, skipped);
  return { hits: out, skipped };
}

// Scans the staged (index) content, which is exactly what a commit would contain.
export function scanStaged() {
  const files = execFileSync("git", ["diff", "--cached", "--name-only", "--diff-filter=ACM", "-z"], { encoding: "utf8" }).split("\0").filter(Boolean);
  const out = [], skipped = [];
  for (const f of files) scanFile(f, (p) => execFileSync("git", ["show", `:${p}`], { maxBuffer: 2 * MAX_BYTES, stdio: ["ignore", "pipe", "ignore"] }), out, skipped);
  return { hits: out, skipped };
}

const HELP = `secretscan [dir] [--staged] [--json]
  dir       folder to scan (default: .)
  --staged  scan only what is staged for commit (use in a pre-commit hook)
  --json    machine-readable output
Exit: 0 clean, 1 secrets found, 2 error / unreadable files.
Silence a false positive by adding "${IGNORE_MARK}" on that line.`;

if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) { // realpath: npx runs us via a symlink
  const args = process.argv.slice(2);
  if (args.includes("--help") || args.includes("-h")) { console.log(HELP); process.exit(0); }
  try {
    const { hits, skipped } = args.includes("--staged") ? scanStaged() : scanDir(args.find((a) => !a.startsWith("--")) ?? ".");
    if (args.includes("--json")) console.log(JSON.stringify({ hits: hits.map((h) => ({ ...h, file: clean(h.file) })), skipped: skipped.map(clean) }, null, 2));
    else {
      for (const h of hits) console.log(`${clean(h.file)}:${h.line}  ${h.rule}  ${h.preview}`);
      for (const s of skipped) console.error(`warning: could not scan ${clean(s)}`);
      console.log(hits.length ? `\n${hits.length} potential secret(s). Rotate them first, then remove them from git history.` : skipped.length ? "No secrets found in the files that could be read." : "No secrets found.");
    }
    process.exit(hits.length ? 1 : skipped.length ? 2 : 0);
  } catch (e) { console.error(`secretscan: ${clean(e.message)}`); process.exit(2); }
}

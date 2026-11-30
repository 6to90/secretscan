import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { chmodSync, mkdirSync, mkdtempSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { clean, mask, scanDir, scanText } from "./secretscan.mjs";

const aws = "AKIA" + "A".repeat(16);
const aws2 = "AKIA" + "B".repeat(16);
const gh = "ghp_" + "b".repeat(36);

const hits = scanText(`ok line\nkey = "${aws}"\nTOKEN=${gh}\n-----BEGIN PRIVATE KEY-----`);
assert.deepEqual(hits.map((h) => [h.line, h.rule]), [[2, "AWS access key"], [3, "GitHub token"], [4, "Private key block"]]);
assert.ok(!JSON.stringify(hits).includes(aws));
assert.equal(scanText("const x = 'hello world'").length, 0);
assert.equal(scanText(`private_key = "0x${"a1".repeat(32)}"`).length, 1);
assert.equal(mask("short"), "****");
assert.equal(mask(aws), "AKIA…AA");

assert.equal(scanText(`a=${aws} b=${gh}`).length, 2);
assert.equal(scanText(`a=${aws} b=${aws2}`).length, 2);
assert.deepEqual(scanText(`k=sk-ant-${"a".repeat(40)}`).map((h) => h.rule), ["Anthropic API key"]);
assert.equal(scanText(`k=${aws} # secretscan:ignore`).length, 0);
assert.equal(scanText("postgres://app:s3cr3tpw@db.example.com/x").length, 1);
assert.equal(scanText("postgres://user:password@localhost/x").length, 0);
assert.equal(scanText("postgres://user:${DB_PASSWORD}@localhost/x").length, 0);
assert.equal(scanText(`n=npm_${"c".repeat(36)}`).length, 1);
assert.equal(scanText(`${aws}\n`.repeat(3)).length, 3);

const root = mkdtempSync(join(tmpdir(), "ss-"));
mkdirSync(join(root, "src"));
mkdirSync(join(root, "node_modules"));
writeFileSync(join(root, "src", "a.txt"), `k=${aws}\n`);
writeFileSync(join(root, "node_modules", "b.txt"), `k=${aws}\n`);
writeFileSync(join(root, "huge.txt"), Buffer.alloc(1_500_000, "A"));
writeFileSync(join(root, "binary.bin"), Buffer.from([0, 1, 2, 3]));
const locked = join(root, "locked.txt");
writeFileSync(locked, `k=${aws}\n`);
chmodSync(locked, 0);
const r = scanDir(root);
assert.equal(r.hits.length, 1);
assert.equal(r.hits[0].file, join(root, "src", "a.txt"));
if (process.getuid?.() !== 0) assert.equal(r.skipped.length, 1);
assert.throws(() => scanDir(join(root, "nope")), /ENOENT/);
assert.equal(clean("a\x1b[31mb"), "a?[31mb");

const script = fileURLToPath(new URL("./secretscan.mjs", import.meta.url));
const link = join(mkdtempSync(join(tmpdir(), "ss-link-")), "secretscan");
symlinkSync(script, link);
const run = (...args) => spawnSync(process.execPath, [link, ...args], { encoding: "utf8" });
const help = run("--help");
assert.equal(help.status, 0);
assert.match(help.stdout, /--staged/);
assert.match(run("--version").stdout, /^\d+\.\d+\.\d+/);

const leaky = mkdtempSync(join(tmpdir(), "ss-leak-"));
writeFileSync(join(leaky, "a.txt"), `k=${aws}\n`);
const viaLink = run(leaky);
assert.equal(viaLink.status, 1);
assert.match(viaLink.stdout, /AWS access key/);
assert.ok(!viaLink.stdout.includes(aws));
const cleanDir = mkdtempSync(join(tmpdir(), "ss-clean-"));
assert.equal(run(cleanDir).status, 0);
assert.equal(run(join(cleanDir, "missing")).status, 2);
console.log("ok");

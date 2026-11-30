import assert from "node:assert/strict";
import { chmodSync, mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { scanText, scanDir, mask, clean } from "./secretscan.mjs";

// fake values are built at runtime so this file never contains a real-looking secret
const aws = "AKIA" + "A".repeat(16);
const gh = "ghp_" + "b".repeat(36);
const hits = scanText(`ok line\nkey = "${aws}"\nTOKEN=${gh}\n-----BEGIN PRIVATE KEY-----`);
assert.deepEqual(hits.map((h) => [h.line, h.rule]), [[2, "AWS access key"], [3, "GitHub token"], [4, "Private key block"]]);
assert.ok(!JSON.stringify(hits).includes(aws), "findings never contain the full secret");
assert.equal(scanText("const x = 'hello world'").length, 0);
assert.equal(scanText(`private_key = "0x${"a1".repeat(32)}"`).length, 1, "64-hex crypto key");
assert.equal(mask("short"), "****");

// two different secrets on one line are both reported
assert.equal(scanText(`a=${aws} b=${gh}`).length, 2);
// a more specific rule wins: an Anthropic key is not also reported as OpenAI
assert.deepEqual(scanText(`k=sk-ant-${"a".repeat(40)}`).map((h) => h.rule), ["Anthropic API key"]);
// inline ignore marker
assert.equal(scanText(`k=${aws} # secretscan:ignore`).length, 0);
// database URLs: real password flagged, placeholders are not
assert.equal(scanText("postgres://app:s3cr3tpw@db.example.com/x").length, 1);
assert.equal(scanText("postgres://user:password@localhost/x").length, 0);
assert.equal(scanText("postgres://user:${DB_PASSWORD}@localhost/x").length, 0);
assert.equal(scanText(`n=npm_${"c".repeat(36)}`).length, 1);

// filesystem: nested dir scanned, node_modules skipped, unreadable file reported instead of crashing
const root = mkdtempSync(join(tmpdir(), "ss-"));
mkdirSync(join(root, "src")); mkdirSync(join(root, "node_modules"));
writeFileSync(join(root, "src", "a.txt"), `k=${aws}\n`);
writeFileSync(join(root, "node_modules", "b.txt"), `k=${aws}\n`);
const locked = join(root, "locked.txt");
writeFileSync(locked, `k=${aws}\n`); chmodSync(locked, 0);
const r = scanDir(root);
assert.equal(r.hits.length, 1, "node_modules skipped");
if (process.getuid?.() !== 0) assert.equal(r.skipped.length, 1, "unreadable file is reported, not silently clean");
assert.throws(() => scanDir(join(root, "nope")), /ENOENT/);
assert.equal(clean("a\x1b[31mb"), "a?[31mb");
console.log("ok");

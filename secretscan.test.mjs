import assert from "node:assert/strict";
import { scanText, mask } from "./secretscan.mjs";

// fake values built at runtime so this file never contains a real-looking secret
const aws = "AKIA" + "A".repeat(16);
const gh = "ghp_" + "b".repeat(36);
const hits = scanText(`ok line\nkey = "${aws}"\nTOKEN=${gh}\n-----BEGIN PRIVATE KEY-----`);
assert.deepEqual(hits.map((h) => [h.line, h.rule]), [[2, "AWS access key"], [3, "GitHub token"], [4, "Private key block"]]);
assert.ok(!JSON.stringify(hits).includes(aws), "findings never contain the full secret");
assert.equal(scanText("const x = 'hello world'").length, 0);
assert.equal(scanText(`private_key = "0x${"a1".repeat(32)}"`).length, 1, "64-hex crypto key");
assert.equal(mask("short"), "****");
console.log("ok");

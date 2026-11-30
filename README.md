<div align="center">

**English** · [한국어](docs/readme/README_ko.md)

# secretscan: Stop Leaking API Keys

### A masked secret scanner with a pre-commit mode. One command, zero dependencies.

**Catch the key before the bots do.**

[![CI](https://github.com/6to90/secretscan/actions/workflows/ci.yml/badge.svg)](https://github.com/6to90/secretscan/actions/workflows/ci.yml)
[![GitHub stars](https://img.shields.io/github/stars/6to90/secretscan?style=flat-square&logo=github)](https://github.com/6to90/secretscan/stargazers)
[![MIT license](https://img.shields.io/badge/license-MIT-f4c430?style=flat-square)](LICENSE)
![dependencies: 0](https://img.shields.io/badge/dependencies-0-brightgreen?style=flat-square)
![node 18+](https://img.shields.io/badge/node-%E2%89%A518-339933?style=flat-square)

**[Source](https://github.com/6to90/secretscan) · [Issues](https://github.com/6to90/secretscan/issues) · [LLM Community](https://www.llm-community.com/board/showcase)**

[Quick start](#quick-start) · [Real runs](#real-runs) · [How it works](#how-it-works) · [What it checks](#what-it-checks) · [FAQ](#faq) · [Documentation](#documentation)

<code>npx github:6to90/secretscan</code>

</div>

> [!IMPORTANT]
> Get secretscan only from [6to90/secretscan](https://github.com/6to90/secretscan). Run it with `npx github:6to90/secretscan`; it has zero dependencies and does not install anything else. A similarly named package or a copied README does not make a download official.

<div align="center">

<br />

<img src="docs/assets/demo.svg" alt="secretscan terminal output from a real run" width="900" />

<br /><br />

</div>

---

AI-assisted coding makes it easy to paste a key into a file "just to test" and forget it. Bots scrape GitHub for fresh keys within minutes. secretscan finds AWS, GitHub, Stripe, Groq, Anthropic, OpenAI and other keys in your working tree or in what you are about to commit.

Findings are masked, so the full secret never lands in your terminal or CI logs.

## Quick start

Needs [Node.js 18+](https://nodejs.org/). Nothing to install: `npx` fetches it from GitHub and runs it.

```bash
npx github:6to90/secretscan              # scan the current folder
npx github:6to90/secretscan --staged     # scan only what the next commit contains
npx github:6to90/secretscan --json       # for scripts
```

### Block secrets at commit time

```bash
# .git/hooks/pre-commit  (chmod +x)
npx --yes github:6to90/secretscan --staged || exit 1
```

`--staged` scans the git index, which is exactly what the commit would contain.

## Real runs

<table>
<tbody>
<tr>
<td>
<h3>A leak found and masked</h3>
<p>A demo project with three planted fake secrets: each is reported by file and line, and none is printed in full.</p>
</td>
</tr>
<tr>
<td>
<h3>Pre-commit mode</h3>
<p>`--staged` checks the git index: a key you staged and then deleted from the working file is still caught before it is committed.</p>
</td>
</tr>
<tr>
<td>
<h3>Honest about gaps</h3>
<p>Files it cannot read are reported (exit code 2), never silently treated as clean.</p>
</td>
</tr>
</tbody>
</table>

## How it works

secretscan walks the folder (skipping `node_modules`, `.git`, build output, binaries and files over 1 MB), matches each line against a set of key formats, and prints a masked preview. A more specific rule wins over a generic one, so an Anthropic key is not also reported as an OpenAI key.

## What it checks

- AWS access keys, GitHub tokens (classic and fine-grained), Slack tokens, Stripe live keys
- Google, Groq, Anthropic and OpenAI API keys; npm, SendGrid and Twilio keys
- Private key blocks (RSA, EC, OpenSSH, PGP) and 64-hex crypto private keys
- Database URLs with a real password (placeholders such as `user:password@` are ignored)
- Known false positive? Add `secretscan:ignore` to that line.

### Exit codes

`0` clean · `1` secrets found · `2` error or unreadable files.

### Limits

Pattern-based: unknown key formats are missed and test values can be flagged. Working tree or index only, not history.

## FAQ

<details>
<summary><strong>I found a key. What now?</strong></summary>

Rotate it first, then remove it from the code and from git history. Removing it from the latest commit does not make a pushed key safe.

</details>

<details>
<summary><strong>Does it scan git history?</strong></summary>

No. It scans the working tree or, with `--staged`, the index. Use a dedicated tool such as gitleaks for history.

</details>

<details>
<summary><strong>Will it print my secret?</strong></summary>

No. Output is masked (for example `AKIA…OP`).

</details>

## Documentation

- [Source](secretscan.mjs): a single file, no build step.
- [Tests](secretscan.test.mjs): `npm test` (Node 18, 20 and 22 in CI).
- [CI workflow](.github/workflows/ci.yml)
- [Security policy](SECURITY.md)

## Community & Support

- **Bugs, false positives, ideas**: [Open a GitHub issue](https://github.com/6to90/secretscan/issues)
- **Discussion**: the project posts on [LLM Community](https://www.llm-community.com/board/showcase)
- **Star the repo if it saved you a deploy.**

## More pre-launch checks

| Tool | Catches |
|---|---|
| [launchcheck](https://github.com/6to90/launchcheck) | missing security headers, SEO tags, expiring TLS, broken links |
| [envcheck](https://github.com/6to90/envcheck) | env vars your code needs that `.env.example` forgot |
| [licensecheck](https://github.com/6to90/licensecheck) | GPL/AGPL and unknown licenses hiding in `node_modules` |

## Contributing

Found a false positive or a missing pattern? [Open an issue](https://github.com/6to90/secretscan/issues) with the smallest example you can share, or [send a pull request](https://github.com/6to90/secretscan/pulls).

See [CONTRIBUTING.md](CONTRIBUTING.md) for the dev setup. Tests run with `npm test`.

## Disclaimer

Use secretscan only on projects and sites you own or are authorized to examine. Results are heuristic; they are not a security audit or legal advice and come with no warranty.

## License

[MIT](LICENSE)

secretscan has zero dependencies, so there is no third-party code to attribute.

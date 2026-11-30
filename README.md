# secretscan

**Stop leaking API keys before you push.** One command, zero dependencies, and it never prints the full secret.
*(한국어: 커밋 전에 코드에 박힌 API 키·개인키를 찾아주는 CLI. 결과는 마스킹돼서 로그에 키가 남지 않습니다.)*

![CI](https://github.com/6to90/secretscan/actions/workflows/ci.yml/badge.svg) ![license](https://img.shields.io/badge/license-MIT-blue) ![deps](https://img.shields.io/badge/dependencies-0-brightgreen) ![node](https://img.shields.io/badge/node-%E2%89%A518-339933)

AI-assisted coding makes it easy to paste a key into a file "just to test" and forget it. Bots scrape GitHub for new keys within minutes. secretscan catches it first.

```bash
npx github:6to90/secretscan            # scan the current folder
```

```
src/config.js:3   AWS access key             AKIA…AA
src/db.ts:12      Database URL with password post…9@
.env.backup:1     Groq API key               gsk_…k2

3 potential secret(s). Rotate them first, then remove them from git history.
```

## Block secrets at commit time

```bash
# .git/hooks/pre-commit  (chmod +x)
npx --yes github:6to90/secretscan --staged || exit 1
```

`--staged` scans exactly what the commit would contain (the git index), not your working tree.

## What it detects

AWS access keys · GitHub tokens (classic and fine-grained) · private key blocks · Slack tokens · Stripe live keys · Google, Groq, Anthropic and OpenAI API keys · npm tokens · SendGrid and Twilio keys · database URLs with a real password (placeholders like `user:password@` are ignored) · 64-hex crypto private keys.

- Findings are **masked** (`AKIA…AA`), so CI logs never contain the secret.
- Unreadable files are **reported, never silently treated as clean**.
- Known false positive? Add `secretscan:ignore` to that line.
- Skips `node_modules`, `.git`, build output, binaries and files over 1 MB.

## Exit codes

`0` clean · `1` secrets found · `2` error or unreadable files. Use `--json` for scripts.

## Limits

Pattern-based: unknown key formats are missed and test values can be flagged. It scans the working tree (or the index with `--staged`), **not git history** — if a key was ever pushed, rotate it. For history scanning use a dedicated tool such as gitleaks.

## More pre-launch checks

| Tool | Catches |
|---|---|
| [launchcheck](https://github.com/6to90/launchcheck) | missing security headers, SEO tags, expiring TLS, broken links |
| [secretscan](https://github.com/6to90/secretscan) | API keys and private keys about to be committed |
| [envcheck](https://github.com/6to90/envcheck) | env vars your code needs that `.env.example` forgot |
| [licensecheck](https://github.com/6to90/licensecheck) | GPL/AGPL and unknown licenses hiding in `node_modules` |

Zero dependencies, MIT, one command each. Issues and PRs welcome — see the repo issues for ideas.

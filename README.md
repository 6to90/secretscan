# secretscan

Find leaked secrets before you push. Zero dependencies, Node 18+. Findings are masked — the full secret is never printed.

```bash
npx github:6to90/secretscan            # scan current directory
npx github:6to90/secretscan ./app --json
```

Detects: AWS access keys, GitHub tokens, private key blocks, Slack tokens, Stripe live keys,
Google / Groq / Anthropic / OpenAI API keys, and 64-hex crypto private keys assigned to `private_key` / `secret`.
Skips `node_modules`, `.git`, build output, binaries and files over 1 MB. Exit code 1 when anything is found (use it in CI or a pre-commit hook).

If it finds something: **rotate the key first**, then remove it from git history.

## Limits
Pattern-based, so it misses unknown formats and can flag test values. It does not scan git history — only the working tree.

MIT

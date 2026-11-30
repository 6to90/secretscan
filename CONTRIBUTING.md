# Contributing

Thanks for helping! The whole tool is one file with no dependencies and no build step.

```bash
git clone https://github.com/6to90/secretscan.git
cd secretscan
npm test          # runs secretscan.test.mjs with plain Node (18, 20 or 22)
node secretscan.mjs --help
```

- Keep it dependency-free. If a change needs a package, open an issue first.
- Add a test for every new rule, pattern or flag in `secretscan.test.mjs`.
- For a false positive or a missed pattern, the smallest example input that reproduces it is the most helpful thing you can share.
- Make sure the CLI still works when run through a symlink (that is how `npx` runs it).

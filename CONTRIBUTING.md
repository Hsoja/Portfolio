# Contributing

## Setup

Node.js 20+ and Python 3. No dependencies to install.

```bash
python3 serve.py   # http://127.0.0.1:8000
```

## Checks before a pull request

```bash
npm run verify
python3 -m pytest -q   # needs pytest
gitleaks git . --log-opts=--all --redact=100
```

## Workflow

1. Never commit to `main`. Create a branch: `feat/…`, `fix/…`, `docs/…`, `chore/…` or `security/…`.
2. Use [Conventional Commits](https://www.conventionalcommits.org/) in English, one logical change per commit.
3. Open a pull request explaining **what**, **why**, **how it was tested** and **risks**.
4. Merge only when CI is green and the owner approves.

## Security rules

- Never commit secrets, `.env` files, keys, databases or real personal data.
- Use your GitHub `noreply` email as commit author.
- If a secret leaks: rotate it first, then tell the owner. Do not rewrite history without approval.
- Document accepted risks and findings in `SECURITY_REPORT.md`.

## Troubleshooting

- **A new file is missing on the live site:** the build and the local server only publish allow-listed files.
- **`npm audit` says there is no lockfile:** expected, the project has no dependencies.

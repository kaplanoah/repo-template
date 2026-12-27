# Security

## What the project guarantees

- **No secrets in the repository.** A test fails if a tracked file holds a real token, key, account id or Worker address, and GitHub blocks a push that holds a known kind of token.
- **Only reviewed code goes live.** `main` changes only through a pull request that passes every check, and only `main` can use the Cloudflare token.
- **A broken release doesn't stay.** Each deploy is checked live, and undone if it fails.
- **Dependencies are held down.** Versions are exact, releases younger than a week are skipped, and no package runs its own code during an install.

## Reporting a problem

Please report security issues privately through GitHub's "Report a vulnerability" button on the Security tab, not in a public issue.

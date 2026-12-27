# AGENTS.md

Rules for anyone changing this repository, people and coding agents alike. The CI reviewer checks pull requests against them.

## Security

The repository is public, and what it deploys is on the open internet.

- Never commit secrets, tokens, Cloudflare account ids, real workers.dev addresses, phone numbers, or personal data. Use the placeholders `tests/no-secrets.test.js` lists; it fails on a real one in any tracked file. Add a pattern there for each new kind of secret.
- Secrets live only in Worker secrets and the `production` GitHub environment. Name each Worker secret under `[secrets]` in `worker/wrangler.toml`, so a deploy without it fails. No log line, error message or answer carries one.
- Treat everything from outside as untrusted: requests, webhooks, stored text people wrote, and answers from other services. Check its shape and size before using it, and refuse unknown fields.
- Every endpoint checks who is asking, except ones this file names as public. `/health` is public, so it says only that the Worker is up.
- Build answers with `worker/src/responses.js`, which adds the safe headers.
- Workflows start with `permissions: contents: read`, pin each action to a full commit SHA with its version in a comment, pass outside values through `env`, and never use `pull_request_target` or `workflow_run`. CI's `security` job checks most of this. An action from a new publisher also goes in `allowedActions` in `settings/github.js`.
- Add a runtime dependency only when writing it ourselves would be worse. Pin it exactly.
- Change GitHub settings in `settings/github.js`, not on the website, so they stay reviewed and repeatable. The owner applies them.

## Code

- Keep code clean, consistent, readable, secure, and maintainable. Follow best practices; don't be clever.
- The code is plain JavaScript with types checked from JSDoc by `npm run typecheck`.
- Each file does one job, and each function does one thing that its name says. When a function both decides something and does I/O, split it: a plain function that decides, tested directly, and a thin handler around it.
- Hand dependencies in rather than reaching for them: the clock, the store, `fetch`, and secrets as arguments.
- Keep logic out of files that import `cloudflare:workers`, so Node can test it.
- Start function names with a verb. Name variables with full words.
- Comment only a non-obvious why, and keep comments true as the code changes.
- Messages people see say what went wrong and how to fix it, in plain words.
- Use plain ASCII in code, comments, docs, and commit messages.

## Tests

- Every behavior change comes with tests that fail without it, in the same pull request. Break the code a new test guards and watch it fail before pushing.
- Tests run in Node with `node:test`, in any time zone, and never reach the network or a real Worker.

## Shipping a change

1. Work on a branch and open a pull request into `main`.
2. Before pushing, run `npm run check`.
3. Merge only when CI's `check` and `review` jobs are green and review comments are resolved. Squash-merge.
4. Merging deploys the live Worker once CI passes on `main`. Never deploy by hand after the first time.
5. CI skips the automated review of a draft, a fork, a Dependabot update, and any change to `.github/workflows/review.yml` or `scripts/review-provider.js`. Review those yourself.

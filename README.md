# repo-template

Starting point for open source Cloudflare Worker projects. A copy of it comes with checks, automated reviews, deploys, and its GitHub settings as code, so a new project starts out locked down.

## Start a project

[docs/setup.md](docs/setup.md) has every step, from an empty name to a live Worker.

## What a project gets

| Part | What it does | Where |
| --- | --- | --- |
| Checks | Format, lint, types, dead code, tests in three time zones, a dry-run build, and a check of the workflows themselves | `.github/workflows/ci.yml` |
| Reviews | Claude or Codex reviews every pull request against `AGENTS.md`. Nothing merges or deploys without a review, unless the owner chooses to go without | `.github/workflows/review.yml` |
| Deploys | `main` goes live once its checks pass, with a Cloudflare token only `main` can use. CI then checks the live Worker and undoes a broken release | `ci.yml`, job `deploy` |
| Alerts | One issue that closes itself while the live Worker is down or deploys fail, and a comment on pull requests left in conflict | `watch.yml`, `conflicts.yml`, `ci.yml` job `report` |
| Test quality | Weekly, breaks the code on purpose and checks that tests notice | `mutation.yml` |
| Code scanning | CodeQL on every pull request, forks included, and a list of its open alerts for agents that can't read them | `codeql.yml`, `code-scanning.yml` |
| Outside contributions | Anyone, and their agents, can open a pull request from a fork. Its checks wait for the owner, and only the owner merges | `CONTRIBUTING.md`, `AGENTS.md` |
| Updates | Monthly, grouped, and never a release younger than a week | `.github/dependabot.yml`, `.npmrc` |
| GitHub settings | Protected `main`, secret scanning, pinned and allowlisted actions, read-only workflow tokens, and releases that can't be changed | `settings/github.js` |
| Cloudflare Worker | No public preview addresses, HTTPS only, safe headers, logs, and a token that can change one Worker | `worker/`, `docs/setup.md` |
| Cloudflare domain | Full (strict) encryption, HTTPS only, TLS 1.2 or later, and DNSSEC. Every deploy checks that HTTPS is enforced | `settings/cloudflare.js` |
| Accounts | Sign-in, recovery, tokens, and spending on GitHub, Cloudflare, and the AI services | `docs/accounts.md` |
| Privacy and security pages | A privacy policy and a security page to fill in. They live only on GitHub, and the website links to them at the running commit, with a plain-text page for agents. Nothing deploys until both are finished | `docs/privacy.md`, `docs/security.md`, `scripts/deploy.js` |
| Rules for agents | What to protect and how to write code here | `AGENTS.md`, `.claude/`, `.githooks/` |
| A secrets test | Fails on a real token, key, account id, Worker address, phone number, or email in any file | `tests/no-secrets.test.js` |

## GitHub settings as code

`settings/github.js` lists the settings, and a script compares a repository with them. It uses the [GitHub CLI](https://cli.github.com)'s sign-in, so it needs an administrator of the repository.

```sh
npm run settings                         # compare this repository, and change nothing
npm run settings -- --apply              # change it to match
npm run settings -- owner/another-repo   # compare another repository
```

Applying replaces the `production` environment's protection rules when its branch setting differs, so a waiting time or a required reviewer added by hand is lost then. It also removes every branch but `main` from those that can use `production`.

GitHub itself blocks `pull_request_target` in public repositories, so there's no setting for it here.

## What it leaves out

These are useful in some projects, and add risk or upkeep in the rest.

| Left out | Why | Add it when |
| --- | --- | --- |
| A beta copy of the Worker | It doubles the secrets and addresses to protect | A change needs trying on real devices first |
| A second person's approval | A project with one owner could never merge | Someone else can approve; raise `required_approving_review_count` |
| Reviews by a separate GitHub App | It's a service of its own to run and secure | A reviewer must be out of reach of the repository's own workflows |
| Browser tests | The template has one plain page | The website has forms or scripts |
| Release versions from pull request titles | Each deploy is already tagged with its commit | Other people install what you release |
| Cloudflare Access, WAF, and rate limiting rules | They depend on who should reach the Worker | An endpoint has sign-in, or takes writes from strangers |
| GitHub's generic secret and validity checks | The free plan doesn't have them; `no-secrets.test.js` covers part of it | The repository moves to a paid organization |

## Development

```sh
npm ci
npm run check  # format, lint, types, dead code, tests, and a dry-run build
npm run dev    # run the Worker locally
```

`gh repo create --template` works only on a repository marked as a template. This one is, and a fork needs marking once:

```sh
gh api --method PATCH repos/OWNER/repo-template -F is_template=true
```

A project copies the template once and doesn't follow later changes to it. `npm run settings` run from here shows where an older project's GitHub settings have fallen behind.

## Contributing

Pull requests are welcome, from people and their agents. [CONTRIBUTING.md](CONTRIBUTING.md) has the steps.

## License

[MIT](LICENSE)

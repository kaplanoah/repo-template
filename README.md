# repo-template

Starting point for open source Cloudflare Worker projects. A copy of it comes with checks, automated reviews, deploys, and its GitHub settings as code, so a new project starts out locked down.

## Start a project

[docs/setup.md](docs/setup.md) has every step, from an empty name to a live Worker.

## What a project gets

| Part | What it does | Where |
| --- | --- | --- |
| Checks | Format, lint, types, dead code, tests in three time zones, a dry-run build, and a check of the workflows themselves | `.github/workflows/ci.yml` |
| Reviews | Claude or Codex reviews every pull request against `AGENTS.md` | `.github/workflows/review.yml` |
| Deploys | `main` goes live once its checks pass, with a Cloudflare token only `main` can use | `ci.yml`, job `deploy` |
| Updates | Monthly, grouped, and never a release younger than a week | `.github/dependabot.yml`, `.npmrc` |
| GitHub settings | Protected `main`, secret scanning, CodeQL, pinned and allowlisted actions, and read-only workflow tokens | `settings/github.js` |
| Cloudflare settings | The Worker's configuration, with no public preview addresses, and a token that can change one Worker | `worker/wrangler.toml`, `docs/setup.md` |
| Rules for agents | What to protect and how to write code here | `AGENTS.md`, `.claude/settings.json` |
| A secrets test | Fails on a real token, key, account id, Worker address, phone number or email in any file | `tests/no-secrets.test.js` |

## GitHub settings as code

`settings/github.js` lists the settings, and a script compares a repository with them. It uses the [GitHub CLI](https://cli.github.com)'s sign-in, so it needs an administrator of the repository.

```sh
npm run settings                         # compare this repository, and change nothing
npm run settings -- --apply              # change it to match
npm run settings -- owner/another-repo   # compare another repository
```

Applying replaces the `production` environment's protection rules when its branch setting differs, so a waiting time or a required reviewer added by hand is lost then. It also removes every branch but `main` from those that can use `production`.

GitHub itself blocks `pull_request_target` in public repositories, so there's no setting for it here.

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

## License

[MIT](LICENSE)

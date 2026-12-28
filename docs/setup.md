# Setup

Do these once for each project. You need [Node.js](https://nodejs.org) 26, the [GitHub CLI](https://cli.github.com) signed in as the repository's owner, and a [Cloudflare account](https://dash.cloudflare.com/sign-up).

First go through [accounts.md](accounts.md), which locks down the accounts everything here depends on. That's once for all your projects.

Replace `OWNER/NAME` with the repository, like `someone/new-thing`. Keep it in every `gh` command, because in a fork's copy `gh` can pick the original instead.

To run your own copy of a project that already exists, start with [Your own copy of a project](#your-own-copy-of-a-project).

## GitHub

1. Make the repository from the template, and copy it to your computer:

   ```sh
   gh repo create OWNER/NAME --template kaplanoah/repo-template --public --clone
   ```

   To build in private first, use `--private` and leave step 4 until it's public. GitHub's free plan protects branches and scans for secrets only in public repositories.

2. In the new folder, name the project:

   ```sh
   npm ci
   git config --local core.hooksPath .githooks
   npm run start-project -- OWNER/NAME "One sentence saying what it does."
   npm run check
   git add --all
   git commit -m "Start the project"
   git push
   ```

3. Turn on reviews, so Claude checks every pull request against [AGENTS.md](../AGENTS.md). Without them, no pull request can merge, and nothing deploys. Install the [Claude GitHub App](https://github.com/apps/claude) on this repository. Then set its token. The first command opens your browser, where you approve it, and prints a token from your Claude plan only after that. The second asks you to paste that token, as one line:

   ```sh
   claude setup-token
   gh secret set CLAUDE_CODE_OAUTH_TOKEN --repo OWNER/NAME
   ```

   An API key from the [Claude Console](https://platform.claude.com/settings/keys) works too, as `ANTHROPIC_API_KEY`. To review with Codex instead, set the secret `TRUSTED_REVIEW_OPENAI_API_KEY`, and make it the default:

   ```sh
   gh variable set TRUSTED_REVIEW_DEFAULT_PROVIDER --body codex --repo OWNER/NAME
   ```

   For Codex on one pull request only, add the label `review-provider:codex` to it instead.

   No automated review checks a change to the review itself, a Dependabot update, or a pull request from a fork. Read it, then add the label `reviewed-by-owner` to it. Until then, `review` fails.

   An automated review can miss things or be misled by what it reads, so a pass doesn't prove that a change is safe.

   To go without reviews, you have to say so. Every pull request then passes `review`, with a warning that nothing was reviewed. That includes drafts, forks, Dependabot updates, and changes to the review itself. Change "Only reviewed code goes live" in [SECURITY.md](../SECURITY.md) too, because it's no longer true:

   ```sh
   gh variable set AUTOMATED_REVIEW --body off --repo OWNER/NAME
   ```

4. Apply the GitHub settings. From here on, `main` changes only through pull requests. Until then, CI's `security` job fails on every pull request, because a new repository's dependency graph is off:

   ```sh
   npm run settings -- --apply
   ```

   Every line should end up `ok` or `changed`. If Automated reviews doesn't, go back to step 3. If Workflows doesn't, turn them on in the repository's Actions tab, and run it again. GitHub's own CodeQL setup stays off, because the workflow in `.github/workflows/codeql.yml` also scans pull requests from forks.

## Cloudflare

5. Finish [privacy.md](privacy.md) and [security.md](security.md), on a branch. Nothing deploys while either has a line that starts with `FILL IN:`. A coding agent can draft them:

   > Finish docs/privacy.md and docs/security.md from what this project's code does. Check every statement against the code, and replace each FILL IN line. Say plainly what isn't protected. Then list anything you couldn't confirm.

   Read them before you merge, because they are your promises. The website says who runs it from `HOST_NAME` in `worker/wrangler.toml`, which starts as your GitHub username.

   The website links to both files on GitHub, which strangers can open only in a public repository. If yours stays private, publish the two files somewhere public, and send `/privacy` and `/security` there in `worker/src/answer.js`. Update the links in `worker/src/pages/agent-page.js` too.

6. Put the Worker online by hand, this once. A token can be limited to one Worker only after that Worker exists:

   ```sh
   npx wrangler login
   npm run deploy
   ```

   If the project lists secrets under `[secrets]` in `worker/wrangler.toml`, the deploy stops and names them. Set each with this, then deploy again:

   ```sh
   npx wrangler secret put SECRET_NAME --config worker/wrangler.toml
   ```

7. Make a token that can update this Worker and nothing else. In the [Cloudflare dashboard](https://dash.cloudflare.com), go to Manage account > Settings > Access management > Account API tokens, and select Create token:
   - Name: the project's name, then `deploy`
   - Permission policies: Start from scratch
   - Scope: Specified Workers, then this Worker
   - Individual Workers: Editor
   - Token expiration: 1 year

8. Give the token to GitHub, where only `main` can use it. Each of the first three commands asks for its value, so it stays out of your shell history. The account ID is on the dashboard's Workers & Pages page. `SITE_URL` is the address step 6 printed, starting with `https://`:

   ```sh
   gh secret set CLOUDFLARE_API_TOKEN --env production --repo OWNER/NAME
   gh secret set CLOUDFLARE_ACCOUNT_ID --env production --repo OWNER/NAME
   gh secret set SITE_URL --env production --repo OWNER/NAME
   gh variable set DEPLOY_TO_CLOUDFLARE --body true --repo OWNER/NAME
   ```

9. Deploy through GitHub, and watch it finish:

   ```sh
   gh workflow run ci.yml --ref main --repo OWNER/NAME
   gh run watch --repo OWNER/NAME
   ```

   After each deploy, CI checks that the live Worker answers from the new release, and puts the version before back if it doesn't. A check every 15 minutes opens an issue if the Worker stops answering.

## Your own copy of a project

You'll run it in your own Cloudflare account, and you answer for what people store on it.

1. Fork the project on GitHub, clone your fork, and run `npm ci` in the new folder.
2. In `worker/wrangler.toml`, set `SOURCE_URL` to your fork's address and `HOST_NAME` to your name. The website shows both, and nothing deploys while the first is wrong. Commit that to `main` and push it.
3. In your fork's Actions tab, select the button that turns workflows on, if there is one.
4. Go on from step 3 above. Read the privacy and security pages in step 5 closely, because they become your promises.

## Your own domain

Skip this for a Worker on workers.dev. Cloudflare has no HTTPS setting for those addresses, so the Worker redirects plain HTTP itself.

The domain must already be on Cloudflare. Its settings come first, so it's never online without them. Every deploy checks that Cloudflare enforces HTTPS there, and fails if it doesn't.

1. Make a second token, for the domain's settings. In the dashboard, go to My Profile > API Tokens, and create a custom token with Zone Settings: Edit, DNS: Edit and Zone: Read, for this one domain, that expires tomorrow. It stays on your computer, never on GitHub.

2. Compare the domain with `settings/cloudflare.js`. The first line waits for you to paste the token and press Enter:

   ```sh
   read -rs CLOUDFLARE_API_TOKEN && export CLOUDFLARE_API_TOKEN
   npm run settings:cloudflare -- example.com
   ```

3. Change the domain to match. This affects every site on it, and each must already answer over HTTPS with a valid certificate:

   ```sh
   npm run settings:cloudflare -- example.com --apply
   unset CLOUDFLARE_API_TOKEN
   ```

   If the domain was bought somewhere other than Cloudflare, copy the DS record from DNS > Settings to that company, or DNSSEC stays pending.

4. Give the deploy token from step 7 Workers Routes edit access to the domain's zone.

5. On a branch, in `worker/wrangler.toml`, change `workers_dev` to `false`, so the Worker has only the one address. Add this line below it, and open a pull request:

   ```toml
   routes = [{ pattern = "app.example.com", custom_domain = true }]
   ```

6. Just before merging, set the new address, starting with `https://`. CI checks the live Worker there, and undoes the deploy if it finds the old address gone:

   ```sh
   gh secret set SITE_URL --env production --repo OWNER/NAME
   ```

## If the live Worker is broken

CI undoes a deploy it finds broken. For anything it misses, list the versions and go back to a good one, then fix `main` through a pull request:

```sh
npx wrangler deployments list --config worker/wrangler.toml
npx wrangler rollback VERSION_ID --config worker/wrangler.toml
```

## If a secret leaks

1. Revoke it where it was made: Cloudflare's Account API tokens page, or the Claude or OpenAI console. Deleting it from the repository isn't enough, because copies remain.
2. Make a new one and set it with the same command as before.
3. For a Cloudflare token, look at the Worker's Deployments page for versions you don't recognize, and roll back if you find one.

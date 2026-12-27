# Setup

Do these once for each project. You need [Node.js](https://nodejs.org) 26, the [GitHub CLI](https://cli.github.com) signed in as the repository's owner, and a [Cloudflare account](https://dash.cloudflare.com/sign-up) with two-factor authentication on.

Replace `OWNER/NAME` with the repository, like `someone/new-thing`.

## GitHub

1. Make the repository from the template, and copy it to your computer:

   ```sh
   gh repo create OWNER/NAME --template kaplanoah/repo-template --public --clone
   ```

   To build in private first, use `--private` and leave step 3 until it's public. GitHub's free plan protects branches and scans for secrets only in public repositories.

2. In the new folder, name the project:

   ```sh
   npm ci
   npm run start-project -- OWNER/NAME "One sentence saying what it does."
   npm run check
   git add --all
   git commit -m "Start the project"
   git push
   ```

3. Apply the GitHub settings. From here on, `main` changes only through pull requests:

   ```sh
   npm run settings -- --apply
   ```

   CodeQL takes a few minutes to start. Run `npm run settings` after that; every line should say `ok`.

## Cloudflare

4. Put the Worker online by hand, this once. A token can be limited to one Worker only after that Worker exists:

   ```sh
   npx wrangler login
   npx wrangler deploy --config worker/wrangler.toml
   ```

   If the project lists secrets under `[secrets]` in `worker/wrangler.toml`, the deploy stops and names them. Set each with this, then deploy again:

   ```sh
   npx wrangler secret put SECRET_NAME --config worker/wrangler.toml
   ```

5. Make a token that can update this Worker and nothing else. In the [Cloudflare dashboard](https://dash.cloudflare.com), go to Manage account > Settings > Access management > Account API tokens, and select Create token:
   - Name: the project's name, then `deploy`
   - Permission policies: Start from scratch
   - Scope: Specified Workers, then this Worker
   - Individual Workers: Editor
   - Token expiration: 1 year

   A project with its own domain also needs Workers Routes edit access to that domain's zone.

6. Give the token to GitHub, where only `main` can use it. Each of the first two commands asks for its value, so it stays out of your shell history. The account ID is on the dashboard's Workers & Pages page:

   ```sh
   gh secret set CLOUDFLARE_API_TOKEN --env production
   gh secret set CLOUDFLARE_ACCOUNT_ID --env production
   gh variable set DEPLOY_TO_CLOUDFLARE --body true
   ```

7. Deploy through GitHub, and watch it finish:

   ```sh
   gh workflow run ci.yml --ref main
   gh run watch
   ```

## Automated reviews

8. Install the [Claude GitHub App](https://github.com/apps/claude) on the repository.

9. Make a token from your Claude plan, and give it to GitHub:

   ```sh
   claude setup-token
   gh secret set CLAUDE_CODE_OAUTH_TOKEN
   ```

   An API key from the [Claude Console](https://platform.claude.com/settings/keys) works too, as `ANTHROPIC_API_KEY`. Until one of them is set, the `review` check passes without a review and says so.

To review with Codex instead, set the secret `TRUSTED_REVIEW_OPENAI_API_KEY`. Then add the label `review-provider:codex` to one pull request, or make it the default with `gh variable set TRUSTED_REVIEW_DEFAULT_PROVIDER --body codex`.

## If a secret leaks

1. Revoke it where it was made: Cloudflare's Account API tokens page, or the Claude or OpenAI console. Deleting it from the repository isn't enough, because copies remain.
2. Make a new one and set it with the same command as before.
3. For a Cloudflare token, look at the Worker's Deployments page for versions you don't recognize, and roll back if you find one.

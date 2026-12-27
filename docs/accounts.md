# Accounts

Everything in this repository rests on a few accounts: whoever gets into one can undo the rest. No script can check these, so go through them once, and again each year.

## GitHub

1. In [Password and authentication](https://github.com/settings/security), add two passkeys or security keys on separate devices. Remove SMS as a second factor.
2. On the same page, save new recovery codes in a password manager.
3. In [Emails](https://github.com/settings/emails), turn on "Keep my email addresses private" and "Block command line pushes that expose my email".
4. In [SSH and GPG keys](https://github.com/settings/keys), remove keys you don't recognize. Every key left needs a passphrase, or a security key.
5. In [Applications](https://github.com/settings/installations), check the installed GitHub Apps, the authorized GitHub Apps, and the authorized OAuth apps. Remove what you don't use, and limit the rest to selected repositories.
6. In [Personal access tokens](https://github.com/settings/tokens), delete classic tokens. A fine-grained one names its repositories and expires.
7. In [Sessions](https://github.com/settings/sessions) and the [security log](https://github.com/settings/security-log), look for anything that isn't you.

## Cloudflare

1. In My Profile > Authentication, turn on two-factor authentication with two methods, a security key first. Save the backup codes in a password manager.
2. In My Profile > Sessions, sign out of sessions you don't recognize.
3. In My Profile > API Tokens, delete tokens you don't use. Don't use the Global API Key: it can do everything you can.
4. In Manage Account > Account API tokens, check that each token covers one Worker and expires.
5. In Manage Account > Members, check who is there and that each has the smallest role that works.
6. In Manage Account > Billing, set a budget alert, and a spend limit if your plan offers one. The free Workers plan stops at its daily limit instead of charging.
7. In Manage Account > Audit Log, look for changes you didn't make.

If you own a domain, lock its transfer and turn on two-factor authentication where you bought it. Whoever controls the domain controls every address on it.

## Claude and OpenAI

1. Protect the email or Google account you sign in with the same way as GitHub.
2. Give each project's API keys their own workspace or project, with a monthly spend limit.
3. Use separate keys for reviews in GitHub and for the live Worker, so one can be revoked alone.
4. If you use the Claude API in workflows, [workload identity federation](https://platform.claude.com/docs/en/manage-claude/wif-providers/github-actions) replaces a stored key with one GitHub proves on each run.

## Email and npm

1. The email account behind all of these can reset them. Give it a passkey, and check its recovery phone and address.
2. This template publishes nothing to npm. If a project does, use [trusted publishing](https://docs.npmjs.com/trusted-publishers) rather than an npm token.

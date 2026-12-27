# Security

FILL IN: say here, in one or two sentences, the biggest risk of using this and what limits it.

## What it protects

- **Connections are private.** Nothing is accepted over plain HTTP.
- **Only checked code goes live.** A deploy that breaks the website is undone.
- **Pages can't run scripts.** The website tells browsers to refuse them all.
- **Secrets stay out of the code.** A test and GitHub both look for them in every change.

FILL IN: add what this project itself protects.

## What it doesn't protect against

- **Whoever runs it.** They can read what is stored, and change the code.
- **A mistake in the code.** Checks catch many, not all.
- **A flood of requests.** Enough of them can take the website down for a while.

FILL IN: add what else can go wrong. Be specific, because people decide what to share based on this.

## Check it yourself

All the code is public, and the website's `/llms.txt` names the commit it says it runs. Nobody outside can confirm that, whatever this page says.

## If something goes wrong

FILL IN: say what to do if someone's data or account is at risk, and how they'll hear about a problem.

Found a security problem? [Report it privately](../SECURITY.md).

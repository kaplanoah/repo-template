# Security

This page says what the project protects, what it can't, and how to check. The repository holds its only copy, and the website shows the same text.

## What it protects

- **Connections are private.** Everything travels over HTTPS. Nothing is accepted over plain HTTP.
- **Only checked code goes live.** Every change passes automated checks before it's deployed, and a deploy that breaks the website is undone.
- **Pages can't run scripts.** The website tells browsers to refuse all of them.
- **Secrets stay out of the code.** A test and GitHub both look for them in every change.

FILL IN: add what this project itself protects, and which part of the code does it.

## What it doesn't protect against

- **Whoever runs it.** They can technically read what is stored, and can change the code.
- **A mistake in the code.** Checks catch many, not all.
- **A flood of requests.** Enough of them can take the website down for a while.

FILL IN: add what this project itself can't protect against. Be specific, because people decide what to share based on this.

## Check it yourself

- The code, its history and its tests are public. The website's plain-text page for agents, `/llms.txt`, links to the exact commit it says it runs.
- That page is written by the website about itself, so it proves nothing on its own. Without access to the Cloudflare account, nobody outside can confirm which code is running.

## If something goes wrong

FILL IN: say what a person should do if they think their data or account is at risk, and how they will hear about a problem.

Report a security problem privately, with "Report a vulnerability" on the repository's Security tab.

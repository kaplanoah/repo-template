# Security

FILL IN: say here, in one or two sentences, the biggest risk of using this and what limits it.

## What it protects

Each of these links to the code that does it:

- **Connections are private.** Nothing is accepted over plain HTTP. [answer.js](../worker/src/answer.js), [https-redirect.js](../scripts/https-redirect.js)
- **Pages can't run scripts.** The website tells browsers to refuse them all. [responses.js](../worker/src/responses.js)
- **Text can't become code.** Every value placed in a page is escaped. [html.js](../worker/src/pages/html.js)
- **Only checked code goes live.** A deploy that breaks the website is undone. [ci.yml](../.github/workflows/ci.yml)
- **Secrets stay out of the code.** A test and GitHub both look for them in every change. [no-secrets.test.js](../tests/no-secrets.test.js), [github.js](../settings/github.js)

FILL IN: add what this project itself protects, each with a link to the code that does it.

## What it doesn't protect against

- **Whoever runs it.** They can read what is stored, and change anything here, the code included.
- **A mistake in the code.** Checks catch many, not all.
- **A flood of requests.** Enough of them can take the website down for a while.

FILL IN: add what else can go wrong. Be specific, because people decide what to share based on this.

## Before you start

- Decide whether you trust whoever runs this to read what you'd put here. No setting changes that.

FILL IN: add what to set up or try first to stay safe, or say that there's nothing else to do.

## Check it yourself

- **What the code does:** ask your own agent to read it. It's open source, and the [tests](../tests) check it. The website's `/llms.txt` is a good place to start.
- **Whether this website runs that code:** `/llms.txt` names the commit it says it runs. Nobody outside can confirm it, whatever this page says.
- **What whoever runs it reads or copies:** nobody can check that.

FILL IN: say who has reviewed the security, what they found, and what is still open, or that nobody has.

## If something goes wrong

FILL IN: say what to do if someone's data or account is at risk, step by step, and how they'll hear about a problem.

- **You found a security problem:** [report it privately](../SECURITY.md).

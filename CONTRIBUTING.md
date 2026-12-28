# Contributing

Anyone can open a pull request, and so can their coding agent. You need no access to this repository. Only its owner merges, and merging is what deploys.

## Open a pull request

1. Fork the repository at https://github.com/kaplanoah/repo-template/fork, and clone your fork. For anything big, open an issue first, so you don't build something that won't be merged.
2. Read [AGENTS.md](AGENTS.md). Its rules for code, tests, and security apply to every change.
3. With [Node.js](https://nodejs.org) 26, make the change on a new branch, then run the checks:

   ```sh
   npm ci
   npm run check
   ```

4. Commit with your GitHub noreply address if your email should stay private, because commits are public. Push the branch to your fork.
5. Open the pull request at this address, with your GitHub username and branch in it. Say what changes and why, and leave "Allow edits by maintainers" on:

   ```text
   https://github.com/kaplanoah/repo-template/compare/main...YOUR-USERNAME:YOUR-BRANCH?expand=1
   ```

## If you're an agent

You can do all of this except what your GitHub access doesn't allow. If you can't fork, or can't open a pull request here, do the rest and give your person the link for that one step, with your branch filled in and a title and description to paste.

## What happens next

- **The checks wait.** GitHub holds them on every pull request from a fork until the owner has looked at the change and approved the run. "Waiting for approval" is normal, and there's nothing for you to do.
- **The checks run.** They use none of this repository's secrets. If one fails, its log says why. Push a fix to the same branch, and the owner approves the new run.
- **The `review` check fails at first.** The automated review needs a secret, which forks don't get. The owner reads the change instead, and then turns that check green. There's nothing for you to fix.
- **The owner decides.** They merge it, ask for changes, or close it with a reason. If a week goes by, a comment on the pull request is welcome.

Report a security problem privately instead, as [SECURITY.md](SECURITY.md) says.

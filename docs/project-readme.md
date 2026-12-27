# PROJECT_NAME

PROJECT_DESCRIPTION

## Run your own copy

This is open source, so you can run it in your own Cloudflare account. You need a computer with [Node.js](https://nodejs.org) 26, and accounts on [GitHub](https://github.com/signup) and [Cloudflare](https://dash.cloudflare.com/sign-up). You're then responsible for what people store on your copy.

[docs/setup.md](docs/setup.md#your-own-copy-of-a-project) has the steps. Or open Claude Code in a folder on your computer, and paste this:

> Help me run my own copy of https://github.com/PROJECT_OWNER/PROJECT_NAME. Follow "Your own copy of a project" in its docs/setup.md, one step at a time. Never ask me for a password or token in the chat.

## Privacy and security

[docs/privacy.md](docs/privacy.md) says what is stored, who can see it, and how to delete it. [docs/security.md](docs/security.md) says what is protected and what isn't. The website links to both, and agents can start at its `/llms.txt`.

Ask a privacy question by opening an issue, without private details in it, since issues are public.

## Development

```sh
npm ci
npm run check  # format, lint, types, dead code, tests, and a dry-run build
npm run dev    # run the Worker locally
```

[AGENTS.md](AGENTS.md) has the rules for changes, and [SECURITY.md](SECURITY.md) says how to report a problem.

## Contributing

Pull requests are welcome, from people and their agents. [CONTRIBUTING.md](CONTRIBUTING.md) has the steps.

## License

[MIT](LICENSE)

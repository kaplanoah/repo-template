# PROJECT_NAME

PROJECT_DESCRIPTION

## Setup

[docs/setup.md](docs/setup.md) covers GitHub, Cloudflare and automated reviews.

## Privacy and security

[docs/privacy.md](docs/privacy.md) says what is stored, who can see it, and how to delete it. [docs/security.md](docs/security.md) says what is protected and what isn't. The website shows both, at `/privacy` and `/security`, and as plain text for agents at `/llms.txt`.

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

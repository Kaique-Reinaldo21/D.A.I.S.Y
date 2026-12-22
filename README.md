<div align="center">
  <h1>
    <img src="assets/branding/banner.png" alt="D.A.I.S.Y. — Dynamic Autonomous Intelligence System for You" width="100%">
  </h1>
  <p><strong>English</strong> · <a href="docs/i18n/README.pt-BR.md">Português brasileiro</a> · <a href="docs/i18n/README.es.md">Español</a> · <a href="docs/i18n/README.ru.md">Русский</a> · <a href="docs/i18n/README.zh-CN.md">简体中文</a> · <a href="docs/i18n/README.ja.md">日本語</a></p>
  <p>
    <a href="docs/README.md">Documentation</a> ·
    <a href="docs/architecture/vision.md">Architecture</a> ·
    <a href="docs/guides/security.md">Security</a>
  </p>
</div>

## About

D.A.I.S.Y. is a local-first AI assistant for the Linux terminal.
You can chat in Portuguese, check system resources, and launch approved applications.

Ollama runs conversations locally. A separate policy determines which tools can run and when you need to confirm an action.

## Features

- Chat with a bounded conversation history kept in memory.
- Check your operating system, CPU, and RAM with local commands.
- Ask about system information or memory usage in natural language.
- Launch an allowlisted application after confirming with a one-time code.
- Cancel a pending request with `cancelar` or list commands with `ajuda`.

## Technology

| Technology | Role |
| --- | --- |
| TypeScript (strict) | Tool contracts and authorization policies |
| Node.js | Command-line interface and local execution |
| Ollama · `llama3.2:3b` | Local conversation and structured request routing |
| `node:test` · `tsx` | Automated tests and TypeScript execution |

## Documentation

- [Installation](docs/guides/installation.md) · [Configuration](docs/guides/configuration.md)
- [Usage](docs/guides/usage.md) · [Development](docs/guides/development.md)
- [Architecture and security](docs/guides/architecture.md)

## License

Released under the [MIT License](LICENSE).

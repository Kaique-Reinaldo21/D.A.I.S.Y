# Installation / Instalação

[Contents / Sumário](../SUMMARY.md) · [Configuration / Configuração](configuration.md)

## English

Use Linux with a regular user account, Git, Node.js 24 and npm. The project was tested with Node.js 24.21.0 and npm 11.19.0. Use the development dependencies even for a local build. They include TypeScript and the CLI runner.

Clone the repository for a new checkout. If you already have a checkout, skip the first two commands. Run `npm ci` only when you intend to replace the local dependency directory with the locked versions.

## Português

Use Linux com uma conta sem privilégios de root, Git, Node.js 24 e npm. O projeto foi testado com Node.js 24.21.0 e npm 11.19.0. Mantenha as dependências de desenvolvimento para compilar e executar o código TypeScript.

Se já estiver na pasta do projeto, pule os dois primeiros comandos. O comando `npm ci` substitui a pasta de dependências pelas versões do lockfile. Use-o apenas quando quiser reinstalar essas dependências.

```bash
git clone https://github.com/Kaique-Reinaldo21/D.A.I.S.Y.git
cd D.A.I.S.Y
npm ci
npm run dev
```

**First check.** Enter `ajuda` to see the available commands and `sair` to exit. Neither needs Ollama. For conversation, follow [local configuration](configuration.md).

**Primeira verificação.** Digite `ajuda` para listar os comandos e `sair` para encerrar. Ambos funcionam sem o Ollama. Para conversar, siga a [configuração local](configuration.md).

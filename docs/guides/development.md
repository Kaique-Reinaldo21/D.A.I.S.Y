# Development / Desenvolvimento

[Contents / Sumário](../SUMMARY.md) · [Architecture / Arquitetura](architecture.md)

## English

After [installation](installation.md), run the checks below from the repository root. The tests use doubles and do not require Ollama or desktop applications. The temporary build keeps existing files in `dist/` intact.

## Português

Após a [instalação](installation.md), execute as verificações abaixo na raiz do repositório. Os testes usam dublês e dispensam Ollama e aplicativos gráficos. O build temporário preserva os arquivos existentes em `dist/`.

```bash
npm run typecheck
npm test
out="$(mktemp -d)"
npm run build -- --outDir "$out"
test -s "$out/index.js"
git diff --check
```

To run the compiled CLI from the default output directory, use `npm run build` followed by `npm start`. For direct execution of TypeScript, use `npm run dev`.

Para executar a CLI compilada na pasta padrão, use `npm run build` seguido de `npm start`. Para executar TypeScript diretamente, use `npm run dev`.

## Review / Revisão

- Keep TypeScript strict. Validate external data at runtime and test both accepted and denied actions.
- Preserve the sealed catalog and central authorization. Use doubles for side effects and fictitious test data.
- GitHub Actions checks pull requests and pushes to main on Linux with Node.js 24. The workflow can also be run manually.

- Mantenha TypeScript strict. Valide dados externos em tempo de execução e teste permissões e negativas.
- Preserve o catálogo fechado e a autorização central. Use dublês para efeitos externos e dados fictícios nos testes.
- O GitHub Actions verifica pull requests e envios à main no Linux com Node.js 24. O fluxo também admite execução manual.

For future languages, see [Evolução poliglota](../architecture/vision.md#evolução-poliglota). Changes to the architecture and new dependencies require prior review under the project guidelines.

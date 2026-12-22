<div align="center">
  <h1>
    <img src="../../assets/branding/banner.png" alt="D.A.I.S.Y. — Dynamic Autonomous Intelligence System for You" width="100%">
  </h1>
  <p><a href="../../README.md">English</a> · <strong>Português brasileiro</strong> · <a href="README.es.md">Español</a> · <a href="README.ru.md">Русский</a> · <a href="README.zh-CN.md">简体中文</a> · <a href="README.ja.md">日本語</a></p>
  <p>
    <a href="../README.md">Documentação</a> ·
    <a href="../architecture/vision.md">Arquitetura</a> ·
    <a href="../guides/security.md">Segurança</a>
  </p>
</div>

## Sobre o projeto

A D.A.I.S.Y. é uma assistente de IA para o terminal Linux que prioriza o processamento local.
Você pode conversar em português, consultar recursos do sistema e abrir aplicativos autorizados.

O Ollama processa as conversas localmente. Uma política independente define quais ferramentas podem ser executadas e quando você precisa confirmar uma ação.

## Funcionalidades

- Converse com um histórico limitado mantido em memória.
- Consulte o sistema operacional, a CPU e a RAM com comandos locais.
- Pergunte sobre o sistema ou o uso de memória em linguagem natural.
- Abra um aplicativo da lista permitida após confirmar com um código de uso único.
- Cancele um pedido pendente com `cancelar` ou liste os comandos com `ajuda`.

## Tecnologias

| Tecnologias | Função |
| --- | --- |
| TypeScript (strict) | Contratos das ferramentas e políticas de autorização |
| Node.js | Interface de linha de comando e execução local |
| Ollama · `llama3.2:3b` | Conversa local e roteamento estruturado de solicitações |
| `node:test` · `tsx` | Testes automatizados e execução de TypeScript |

## Documentação

- [Instalação](../guides/installation.md) · [Configuração](../guides/configuration.md)
- [Uso](../guides/usage.md) · [Desenvolvimento](../guides/development.md)
- [Arquitetura e segurança](../guides/architecture.md)

## Licença

Distribuído sob a licença [MIT](../../LICENSE).

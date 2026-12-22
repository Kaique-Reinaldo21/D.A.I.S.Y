<div align="center">
  <h1>
    <img src="../../assets/branding/banner.png" alt="D.A.I.S.Y. — Dynamic Autonomous Intelligence System for You" width="100%">
  </h1>
  <p><a href="../../README.md">English</a> · <a href="README.pt-BR.md">Português brasileiro</a> · <a href="README.es.md">Español</a> · <a href="README.ru.md">Русский</a> · <strong>简体中文</strong> · <a href="README.ja.md">日本語</a></p>
  <p>
    <a href="../README.md">文档</a> ·
    <a href="../architecture/vision.md">架构</a> ·
    <a href="../guides/security.md">安全</a>
  </p>
</div>

## 项目简介

D.A.I.S.Y. 是一款优先在本地处理数据的 Linux 终端 AI 助手。
你可以用葡萄牙语聊天、查看系统资源并启动获准的应用。

Ollama 在本地处理对话。独立的授权策略决定可以运行哪些工具以及何时需要用户确认。

## 功能

- 在内存中保留有限的对话历史。
- 使用本地命令查看操作系统、CPU 和内存信息。
- 用自然语言询问系统信息或内存使用情况。
- 使用一次性验证码确认后，启动允许列表中的应用。
- 输入 `cancelar` 取消待处理的请求，或输入 `ajuda` 查看命令列表。

## 技术

| 技术 | 用途 |
| --- | --- |
| TypeScript (strict) | 工具契约和授权策略 |
| Node.js | 命令行界面和本地执行 |
| Ollama · `llama3.2:3b` | 本地对话和结构化请求路由 |
| `node:test` · `tsx` | 自动化测试和 TypeScript 执行 |

## 文档

- [安装](../guides/installation.md) · [配置](../guides/configuration.md)
- [使用](../guides/usage.md) · [开发](../guides/development.md)
- [架构与安全](../guides/architecture.md)

## 许可证

本项目采用 [MIT 许可证](../../LICENSE)。

<div align="center">
  <h1>
    <img src="../../assets/branding/banner.png" alt="D.A.I.S.Y. — Dynamic Autonomous Intelligence System for You" width="100%">
  </h1>
  <p><a href="../../README.md">English</a> · <a href="README.pt-BR.md">Português brasileiro</a> · <a href="README.es.md">Español</a> · <a href="README.ru.md">Русский</a> · <a href="README.zh-CN.md">简体中文</a> · <strong>日本語</strong></p>
  <p>
    <a href="../README.md">ドキュメント</a> ·
    <a href="../architecture/vision.md">アーキテクチャ</a> ·
    <a href="../guides/security.md">セキュリティ</a>
  </p>
</div>

## 概要

D.A.I.S.Y. はローカル処理を優先する Linux ターミナル向け AI アシスタントです。
ポルトガル語での会話、システムリソースの確認、許可されたアプリの起動ができます。

Ollama が会話をローカルで処理します。実行可能なツールとユーザーの確認が必要な操作は、独立した認可ポリシーが決定します。

## 機能

- 件数を制限した会話履歴をメモリ内に保持します。
- ローカルコマンドで OS、CPU、メモリの情報を確認できます。
- システム情報やメモリ使用量について自然言語で質問できます。
- ワンタイムコードで確認してから、許可リストにあるアプリを起動できます。
- `cancelar` で保留中のリクエストを取り消し、`ajuda` でコマンド一覧を表示できます。

## 技術

| 技術 | 用途 |
| --- | --- |
| TypeScript (strict) | ツールの契約と認可ポリシー |
| Node.js | コマンドラインインターフェースとローカル実行 |
| Ollama · `llama3.2:3b` | ローカルでの会話と構造化されたリクエストの振り分け |
| `node:test` · `tsx` | 自動テストと TypeScript の実行 |

## ドキュメント

- [インストール](../guides/installation.md) · [設定](../guides/configuration.md)
- [使い方](../guides/usage.md) · [開発](../guides/development.md)
- [アーキテクチャとセキュリティ](../guides/architecture.md)

## ライセンス

本プロジェクトには [MIT ライセンス](../../LICENSE)が適用されます。

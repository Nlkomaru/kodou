# コーディングプラクティス

## 実装手順

1. **型設計**
   - まず型(interface / type)を定義

2. **純粋関数から実装**
   - 外部依存のない関数を先に実装

## プラクティス

- 小さく始めて段階的に拡張
- 過度な抽象化を避ける
- コードよりも型を重視
- 複雑さに応じてアプローチを調整

## コードスタイル（共通）

- 常に既存コードの設計や記法を参考にしてください。
- 書籍「リーダブルコード」のようなベストプラクティスを常に適用してください。
- コードの意図・背景などのコメントを各行に日本語で積極的に入れてください。
- コードを書いた後は、ビルドが通ることを確認してください。

## フロントエンド (`app/src/`, TypeScript / React)

- 関数コンポーネントと Hooks を使用してください（クラスコンポーネントは使用しない）。
- 状態管理には Jotai（`atom` / `useAtom`）を活用してください。グローバルな props バケツリレーは避けてください。
- UI コンポーネントは `app/src/components/ui/` 配下の Radix UI + Panda CSS レシピベースのコンポーネントで構築してください。
- スタイリングは Panda CSS（`@styled-system/css` / `app/src/theme/` のトークン）を使用してください。
- アイコンは `lucide-react` を使用してください。
- 1コンポーネントにつき1ファイルとし、コンポーネント名とファイル名を一致させてください。
- Tauri バックエンドとの通信は `@tauri-apps/api` の `invoke` / `listen` を使用してください。

## バックエンド (`app/src-tauri/src/`, Rust)

- Tauri 2 のコマンド（`#[tauri::command]`）とイベント（`emit` / `listen`）でフロントエンドと連携してください。
- 非同期処理は `tokio` を使用し、`tokio::sync::watch` などで状態を共有してください。
- 心拍デバイス通信は `btleplug`、OSC 送信は `rosc` を使用してください。
- 心拍データの保存は Parquet/Arrow で行い、HDF5 のようなネイティブ C ライブラリ依存を避けてください。
- 適切にモジュール（`mod`）を分けてファイルを整理してください。
- 公開する関数にはドキュメンテーションコメント（`///`）を付けてください。

## ビルド・確認コマンド

- 依存関係のインストール: `pnpm install`
- アプリの開発起動: `pnpm dev` (Tauri デバッグビルド)
- フロントエンドのみビルド: `pnpm --dir app build`
- Storybook の起動: `pnpm --dir app storybook`
- Storybook のビルド: `pnpm --dir app build-storybook`
- ドキュメントの開発起動: `pnpm docs`
- ドキュメントのビルド: `pnpm --dir docs build`
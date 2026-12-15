# デザイン・Figma

## Figma リンク

- **Kodou Design System (本体)**: https://www.figma.com/design/pcYZaJAUktx5qBJFpHCU4E/kodou?node-id=0-1
  - File Key: `pcYZaJAUktx5qBJFpHCU4E`
  - 暖色ベージュ（Light）/ ウォームエスプレッソ（Dark）・キャラメルアクセント・丸角基調の Variable Tokens、コンポーネント、画面レイアウトを管理する。
- **トークン設計の参照先 (Chlorophyll Design System)**: https://www.figma.com/design/QkBegnGghvCy2WYD1Mz8NP/Chlorophyll-Design-System?node-id=0-1
  - File Key: `QkBegnGghvCy2WYD1Mz8NP`

## コード側のデザイン基盤

- **Panda CSS**: `@pandacss/dev`（prefix: `kdu`）を使用し、デザインシステム定義は `app/src/theme/`（`tokens/`, `semantic-tokens/`, `recipes/`, `preset.ts`）に集約する。
- **ロゴ・アイコン**:
  - アプリ内 SVG ロゴ: `app/src/assets/kodou-logo.svg`, `app/public/kodou-logo.svg`
  - Tauri デスクトップアイコン: `app/src-tauri/icons/`（`kodou-logo.svg` から `tauri icon` で生成）
- **Figma との整合**: UI やコンポーネントを追加・変更する際は、トークン・角丸・余白・ライト/ダーク配色を Figma とコードで揃える。

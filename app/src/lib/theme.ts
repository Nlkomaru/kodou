// ユーザーが選べるテーマ設定。system はOSの配色設定に追従する。
export type ThemePreference = "system" | "light" | "dark";

// 実際に適用される配色。system を解決した結果は light / dark のどちらかになる。
export type ThemeScheme = "light" | "dark";

export function isThemePreference(value: unknown): value is ThemePreference {
  return value === "system" || value === "light" || value === "dark";
}

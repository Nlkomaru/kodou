import { atom } from "jotai";
import { DEFAULT_FAKE_HR_CONFIG, type FakeHrConfig, type FakeHrMode } from "@/lib/fake-heart-rate";

// デモモードの有効/無効。true の間は BLE の代わりに擬似データまたは履歴リプレイを流す。
export const fakeHrEnabledAtom = atom(false);

// デモモードのデータソース。"rng" は乱数生成、"replay" は過去の記録ファイル再生。
export const fakeHrModeAtom = atom<FakeHrMode>("rng");

// RNG 生成パラメータとリプレイ設定。
export const fakeHrConfigAtom = atom<FakeHrConfig>(DEFAULT_FAKE_HR_CONFIG);

// リプレイ対象として選択されている記録ファイル。
export const replayTargetAtom = atom<{ path: string; name: string } | null>(null);

// リプレイ中の進捗（現在のサンプル位置と総件数）。未再生時は null。
export const replayProgressAtom = atom<{ currentIndex: number; total: number } | null>(null);

// リプレイ読み込み・開始時のエラーメッセージ。
export const replayErrorAtom = atom<string>("");

import { atom } from "jotai";
import {
  DEFAULT_HRV_ANALYSIS_METHOD,
  isHrvAnalysisMethod,
  type HrvAnalysisMethod,
} from "@/lib/hrv-frequency";

// HRV周波数解析の手法設定。localStorageへ永続化し、再起動後も選択を維持する。
const HRV_ANALYSIS_METHOD_KEY = "kodou-hrv-analysis-method";
const hrvAnalysisMethodBaseAtom = atom<HrvAnalysisMethod>((() => {
  try {
    const stored = localStorage.getItem(HRV_ANALYSIS_METHOD_KEY);
    return isHrvAnalysisMethod(stored) ? stored : DEFAULT_HRV_ANALYSIS_METHOD;
  } catch {
    return DEFAULT_HRV_ANALYSIS_METHOD;
  }
})());

export const hrvAnalysisMethodAtom = atom(
  (get) => get(hrvAnalysisMethodBaseAtom),
  (_get, set, value: HrvAnalysisMethod) => {
    set(hrvAnalysisMethodBaseAtom, value);
    try {
      localStorage.setItem(HRV_ANALYSIS_METHOD_KEY, value);
    } catch {
      /* ignore */
    }
  },
);

import type { CategoryId, CoinYao } from "@/lib/iching";
import type { CastMethod } from "@/lib/profile";

const STORAGE_KEY = "iching:divine-draft";

export type DivineDraft = {
  castId?: string;
  yaoList: CoinYao[];
  method: CastMethod;
  category: CategoryId;
  question: string;
  updatedAt: number;
};

export function saveDivineDraft(draft: DivineDraft): void {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(draft));
  } catch {
    /* quota / private mode */
  }
}

export function loadDivineDraft(): DivineDraft | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as DivineDraft;
    if (!Array.isArray(parsed.yaoList) || parsed.yaoList.length !== 6) return null;
    if (!parsed.yaoList.every((line: CoinYao) => line && [6, 7, 8, 9].includes(line.sum)
      && line.yang === line.sum % 2 && line.changing === (line.sum === 6 || line.sum === 9)
      && typeof line.label === "string" && Array.isArray(line.coins))) return null;
    if (parsed.castId != null && (typeof parsed.castId !== "string" || !/^[a-f0-9-]{36}$/i.test(parsed.castId))) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function clearDivineDraft(): void {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.removeItem(STORAGE_KEY);
  } catch {
    /* ignore */
  }
}

/** 草稿是否与当前问事一致（避免错卦） */
export function draftMatchesSession(
  draft: DivineDraft,
  category: CategoryId,
  question: string,
  method: CastMethod,
): boolean {
  return (
    draft.category === category &&
    draft.question === question &&
    draft.method === method &&
    draft.yaoList.length === 6
  );
}

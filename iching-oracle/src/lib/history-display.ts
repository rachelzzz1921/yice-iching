import { getGuaciByName } from "@/lib/guaci";
import {
  hexFromYao,
  type HistoryRecord,
} from "@/lib/iching";

function isMissingHex(name?: string, char?: string) {
  return !name || name === "?" || !char || char === "?";
}

/** 由 6 爻重算本卦 / 变卦（与 ResultStep 一致） */
export function hexFromYaoPayload(
  yao: NonNullable<HistoryRecord["yao"]>,
): { benName: string; benChar: string; bianName?: string; bianChar?: string } | null {
  if (yao.length !== 6) return null;
  const bits = yao.map((y) => y.yang);
  const ben = hexFromYao(bits);
  if (ben.name === "?" || ben.char === "?") return null;
  const hasChange = yao.some((y) => y.changing);
  if (!hasChange) {
    return { benName: ben.name, benChar: ben.char };
  }
  const changed = bits.map((b, i) => (yao[i].changing ? (b === 1 ? 0 : 1) : b));
  const bian = hexFromYao(changed);
  if (bian.name === "?" || bian.char === "?") {
    return { benName: ben.name, benChar: ben.char };
  }
  return { benName: ben.name, benChar: ben.char, bianName: bian.name, bianChar: bian.char };
}

function resolveHexFromName(rec: HistoryRecord) {
  if (!rec.benName || rec.benName === "?") return null;
  const ben = getGuaciByName(rec.benName);
  if (!ben) return null;
  const bian = rec.bianName && rec.bianName !== "?" ? getGuaciByName(rec.bianName) : null;
  return {
    benName: ben.name,
    benChar: ben.char,
    bianName: bian?.name ?? rec.bianName,
    bianChar: bian?.char ?? rec.bianChar,
  };
}

function resolveHexFromFacts(rec: HistoryRecord) {
  const ben = rec.facts?.benGua;
  if (!ben?.name || !ben?.char) return null;
  const bian = rec.facts?.bianGua;
  return {
    benName: ben.name,
    benChar: ben.char,
    bianName: bian?.name ?? rec.bianName,
    bianChar: bian?.char ?? rec.bianChar,
  };
}

/** 列表 / 详情展示前补全缺失卦名（云端旧数据或跳步导致） */
export function normalizeHistoryRecord(rec: HistoryRecord): HistoryRecord {
  if (isMissingHex(rec.benName, rec.benChar)) {
    const fromFacts = resolveHexFromFacts(rec);
    const fromYao = rec.yao?.length === 6 ? hexFromYaoPayload(rec.yao) : null;
    const fromName = fromYao || fromFacts ? null : resolveHexFromName(rec);
    const resolved = fromFacts ?? fromYao ?? fromName;
    if (!resolved) return rec;
    return {
      ...rec,
      benName: resolved.benName,
      benChar: resolved.benChar,
      bianName: resolved.bianName ?? rec.bianName,
      bianChar: resolved.bianChar ?? rec.bianChar,
    };
  }
  if ((!rec.benChar || rec.benChar === "?") && rec.benName) {
    const fromName = resolveHexFromName(rec);
    if (fromName) {
      return {
        ...rec,
        benChar: fromName.benChar,
        bianChar: fromName.bianChar ?? rec.bianChar,
      };
    }
  }
  return rec;
}

/** 同日同题可以有多次独立起卦。只合并同一条存档，读取列表不改动本机数据。 */
export function mergeHistoryRecords(
  remote: HistoryRecord[],
  local: HistoryRecord[],
): HistoryRecord[] {
  const byId = new Map<string, HistoryRecord>();
  for (const record of [...remote, ...local]) {
    const current = normalizeHistoryRecord(record);
    const key = current.castId ?? String(current.id);
    const prev = byId.get(key);
    if (!prev || (!isHistoryRecordComplete(prev) && isHistoryRecordComplete(current))) {
      byId.set(key, current);
    }
  }
  return [...byId.values()].sort((a, b) => b.createdAt - a.createdAt);
}

export function compressHistoryList(items: HistoryRecord[]): HistoryRecord[] {
  return mergeHistoryRecords([], items);
}

export function isHistoryRecordComplete(rec: HistoryRecord) {
  const n = normalizeHistoryRecord(rec);
  return !isMissingHex(n.benName, n.benChar);
}

/**
 * 静态 HTML 打包入口：仅本地起卦 + 本地解读，不含云端 AI。
 */
export {
  hexFromYao,
  tossCoins,
  yarrowYao,
  meihuaToYao,
  meihuaFromDate,
  meihuaTrigramIndex,
  meihuaChangingLine,
  yaoFromSum,
  CATEGORIES,
  QUESTIONS,
  TRIGRAMS,
  loadHistory,
  saveHistoryRecord,
  deleteHistoryRecord,
  resolveHistoryById,
} from "@/lib/iching";
export { interpretLocally } from "@/lib/interpret.local";
export { extractInterpretFacts } from "@/lib/interpret-facts";
export { organizeInterpretSections } from "@/lib/interpret-sections";
export {
  getGuaciPlainSummary,
  getXiangPlainSummary,
  getYaoPlainSummary,
  getYaoXiangPlainSummary,
} from "@/lib/guaci-plain";
export { generateRandomId } from "@/lib/random-id";

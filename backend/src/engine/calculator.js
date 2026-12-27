/**
 * 易经六爻计算引擎
 * 纯函数，零副作用，幂等
 *
 * 原有接口的八卦编号（保留此编号，梅花数另作转换）:
 * 1=乾 2=坤 3=震 4=巽 5=坎 6=离 7=艮 8=兑
 */

// 各卦都按初爻到上爻排列。六爻的前三位是下卦，后三位是上卦。
const BAGUA = {
  1: { name: '乾', nature: '天', yao: [1,1,1], wuxing: '金' },
  2: { name: '坤', nature: '地', yao: [0,0,0], wuxing: '土' },
  3: { name: '震', nature: '雷', yao: [1,0,0], wuxing: '木' },
  4: { name: '巽', nature: '风', yao: [0,1,1], wuxing: '木' },
  5: { name: '坎', nature: '水', yao: [0,1,0], wuxing: '水' },
  6: { name: '离', nature: '火', yao: [1,0,1], wuxing: '火' },
  7: { name: '艮', nature: '山', yao: [0,0,1], wuxing: '土' },
  8: { name: '兑', nature: '泽', yao: [1,1,0], wuxing: '金' },
}

// 键的顺序是上卦编号-下卦编号，例如 2-1 为地天泰。
const GUA64 = {
  '1-1': { id: 1,  name: '乾',  char: '䷀' },
  '1-2': { id: 12, name: '否',  char: '䷋' },
  '1-3': { id: 25, name: '无妄',char: '䷘' },
  '1-4': { id: 44, name: '姤',  char: '䷫' },
  '1-5': { id: 6,  name: '讼',  char: '䷅' },
  '1-6': { id: 13, name: '同人',char: '䷌' },
  '1-7': { id: 33, name: '遁',  char: '䷠' },
  '1-8': { id: 10, name: '履',  char: '䷉' },
  '2-1': { id: 11, name: '泰',  char: '䷊' },
  '2-2': { id: 2,  name: '坤',  char: '䷁' },
  '2-3': { id: 24, name: '复',  char: '䷗' },
  '2-4': { id: 46, name: '升',  char: '䷭' },
  '2-5': { id: 7,  name: '师',  char: '䷆' },
  '2-6': { id: 36, name: '明夷',char: '䷣' },
  '2-7': { id: 15, name: '谦',  char: '䷎' },
  '2-8': { id: 19, name: '临',  char: '䷒' },
  '3-1': { id: 34, name: '大壮',char: '䷡' },
  '3-2': { id: 16, name: '豫',  char: '䷏' },
  '3-3': { id: 51, name: '震',  char: '䷲' },
  '3-4': { id: 32, name: '恒',  char: '䷟' },
  '3-5': { id: 40, name: '解',  char: '䷧' },
  '3-6': { id: 55, name: '丰',  char: '䷶' },
  '3-7': { id: 62, name: '小过',char: '䷽' },
  '3-8': { id: 54, name: '归妹',char: '䷵' },
  '4-1': { id: 9,  name: '小畜',char: '䷈' },
  '4-2': { id: 20, name: '观',  char: '䷓' },
  '4-3': { id: 42, name: '益',  char: '䷩' },
  '4-4': { id: 57, name: '巽',  char: '䷸' },
  '4-5': { id: 59, name: '涣',  char: '䷺' },
  '4-6': { id: 37, name: '家人',char: '䷤' },
  '4-7': { id: 53, name: '渐',  char: '䷴' },
  '4-8': { id: 61, name: '中孚',char: '䷼' },
  '5-1': { id: 5,  name: '需',  char: '䷄' },
  '5-2': { id: 8,  name: '比',  char: '䷇' },
  '5-3': { id: 3,  name: '屯',  char: '䷂' },
  '5-4': { id: 48, name: '井',  char: '䷯' },
  '5-5': { id: 29, name: '坎',  char: '䷜' },
  '5-6': { id: 63, name: '既济',char: '䷾' },
  '5-7': { id: 39, name: '蹇',  char: '䷦' },
  '5-8': { id: 60, name: '节',  char: '䷻' },
  '6-1': { id: 14, name: '大有',char: '䷍' },
  '6-2': { id: 35, name: '晋',  char: '䷢' },
  '6-3': { id: 21, name: '噬嗑',char: '䷔' },
  '6-4': { id: 50, name: '鼎',  char: '䷱' },
  '6-5': { id: 64, name: '未济',char: '䷿' },
  '6-6': { id: 30, name: '离',  char: '䷝' },
  '6-7': { id: 56, name: '旅',  char: '䷷' },
  '6-8': { id: 38, name: '睽',  char: '䷥' },
  '7-1': { id: 26, name: '大畜',char: '䷙' },
  '7-2': { id: 23, name: '剥',  char: '䷖' },
  '7-3': { id: 27, name: '颐',  char: '䷚' },
  '7-4': { id: 18, name: '蛊',  char: '䷑' },
  '7-5': { id: 4,  name: '蒙',  char: '䷃' },
  '7-6': { id: 22, name: '贲',  char: '䷕' },
  '7-7': { id: 52, name: '艮',  char: '䷳' },
  '7-8': { id: 41, name: '损',  char: '䷨' },
  '8-1': { id: 43, name: '夬',  char: '䷪' },
  '8-2': { id: 45, name: '萃',  char: '䷬' },
  '8-3': { id: 17, name: '随',  char: '䷐' },
  '8-4': { id: 28, name: '大过',char: '䷛' },
  '8-5': { id: 47, name: '困',  char: '䷮' },
  '8-6': { id: 49, name: '革',  char: '䷰' },
  '8-7': { id: 31, name: '咸',  char: '䷞' },
  '8-8': { id: 58, name: '兑',  char: '䷹' },
}

const NUM_BY_BITS = new Map(
  Object.entries(BAGUA).map(([num, tri]) => [tri.yao.join(''), Number(num)])
)

function lookup(bits) {
  const lower = NUM_BY_BITS.get(bits.slice(0, 3).join(''))
  const upper = NUM_BY_BITS.get(bits.slice(3).join(''))
  const gua = GUA64[upper + '-' + lower]
  if (!gua) throw new Error('六爻须由六个阴阳值组成')
  return {
    ...gua,
    lower: { num: lower, ...BAGUA[lower] },
    upper: { num: upper, ...BAGUA[upper] },
  }
}

// 静卦无变卦。多爻动时一次翻转所有动爻，首个动爻仍供旧接口取爻辞。
function calculateFromYao(bits, changingLines) {
  if (bits.length !== 6 || bits.some((b) => b !== 0 && b !== 1)) throw new Error('六爻格式错误')
  if (changingLines.some((n) => !Number.isInteger(n) || n < 1 || n > 6)) throw new Error('变爻须为1-6')
  const changingLine = changingLines[0] ?? null
  return {
    benGua: { ...lookup(bits), yao: bits },
    bianGua: changingLine ? lookup(bits.map((b, i) => changingLines.includes(i + 1) ? 1 - b : b)) : null,
    changingLine,
    changingYao: changingLine ? bits[changingLine - 1] : null,
  }
}

function calculate(lower, upper, changingLine) {
  if (!Number.isInteger(lower) || !BAGUA[lower]) throw new Error('下卦编号须为1-8')
  if (!Number.isInteger(upper) || !BAGUA[upper]) throw new Error('上卦编号须为1-8')
  return calculateFromYao([...BAGUA[lower].yao, ...BAGUA[upper].yao], [changingLine])
}

function coinToYao(coin1, coin2, coin3) {
  const sum = coin1 + coin2 + coin3
  const map = {
    6: { yao: 0, changing: true, name: '老阴' },
    7: { yao: 1, changing: false, name: '少阳' },
    8: { yao: 0, changing: false, name: '少阴' },
    9: { yao: 1, changing: true, name: '老阳' },
  }
  return map[sum] || null
}

function meihuaCalculate(num1, num2, changingLine) {
  // 原版梅花输入的顺序为乾兑离震巽坎艮坤。
  const order = [1, 8, 6, 3, 4, 5, 7, 2]
  const lower = order[(num1 % 8 || 8) - 1]
  const upper = order[(num2 % 8 || 8) - 1]
  const line = changingLine % 6 || 6
  return calculate(lower, upper, line)
}

module.exports = { calculate, calculateFromYao, coinToYao, meihuaCalculate, BAGUA, GUA64 }

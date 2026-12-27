const { calculateFromYao } = require('../engine/calculator')

/** 从卦档中按初爻到上爻保存的六爻重算卦名与卦符。 */
function hexFromYaoLines(yao) {
  if (!Array.isArray(yao) || yao.length !== 6 || yao.some((y) => !y)) return null
  const bits = yao.map((y) => (y.yang === 1 ? 1 : 0))
  const changing = yao.flatMap((y, i) => y.changing ? [i + 1] : [])
  const { benGua, bianGua } = calculateFromYao(bits, changing)
  return {
    benName: benGua.name,
    benChar: benGua.char,
    bianName: bianGua?.name,
    bianChar: bianGua?.char,
  }
}

module.exports = { hexFromYaoLines }

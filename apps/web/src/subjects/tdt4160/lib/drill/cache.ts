import { int, pick, type Rand } from './rand'

export type CacheTask = {
  capacity: number
  block: number
  ways: number | 'full'
  addressBits: number
  text: string
}

function capacityText(bytes: number): string {
  if (bytes % 2 ** 20 === 0) return `${bytes / 2 ** 20} MiB`
  if (bytes % 2 ** 10 === 0) return `${bytes / 2 ** 10} KiB`
  return `${bytes} B`
}

function cacheKind(ways: CacheTask['ways']): string {
  if (ways === 'full') return 'fullassosiativt'
  if (ways === 1) return 'direktetilordnet'
  return `${ways}-veis settassosiativt`
}

function positions(lsb: number, length: number): string {
  if (length === 0) return 'ingen bit'
  if (length === 1) return `bit ${lsb}`
  return `bit ${lsb + length - 1}–${lsb}`
}

export function solveCache({ capacity, block, ways, addressBits }: CacheTask) {
  const blocks = capacity / block
  const waysPerSet = ways === 'full' ? blocks : ways
  const sets = blocks / waysPerSet
  const offset = Math.log2(block)
  const index = Math.log2(sets)
  const tag = addressBits - offset - index
  const steps = [
    String.raw`En blokk på ${block} byte trenger $\log_2(${block})=${offset}$ offsetbit (${positions(0, offset)}).`,
    String.raw`Antall blokker er $\frac{${capacity}}{${block}}=${blocks}$.`,
    String.raw`Med ${waysPerSet} blokker per sett får vi $\frac{${blocks}}{${waysPerSet}}=${sets}$ sett. Det gir $\log_2(${sets})=${index}$ indeksbit (${positions(offset, index)}).`,
    `Resten er tag: $${addressBits}-${offset}-${index}=${tag}$ bit (${positions(offset + index, tag)}).`,
  ]
  return { offset, index, tag, sets, blocks, steps }
}

export function randomCache(rand: Rand): CacheTask {
  const capacity = 2 ** int(rand, 13, 22)
  const block = 2 ** int(rand, 4, 8)
  const ways = pick(rand, [1, 1, 2, 2, 4, 8, 'full'] as const)
  const addressBits = pick(rand, [32, 32, 64])
  const text = `Et ${cacheKind(ways)} hurtigbuffer har kapasitet ${capacityText(capacity)}, blokker på ${block} B og ${addressBits}-bits adresser.`
  return { capacity, block, ways, addressBits, text }
}

/** Antall veier må være kjent for at kapasiteten skal kunne bestemmes. */
export function fromFormat({ offset, index, ways }: { offset: number; index: number; ways: number }) {
  const block = 2 ** offset
  const sets = 2 ** index
  const blocks = sets * ways
  const capacity = blocks * block
  const steps = [
    `Offsetfeltet har ${offset} bit. Siden minnet er byteadresserbart, er blokkstørrelsen $2^{${offset}}=${block}$ byte.`,
    String.raw`Indeksfeltet har ${index} bit og gir $2^{${index}}=${sets}$ sett. Med ${ways} blokker per sett har vi $${sets}\cdot${ways}=${blocks}$ blokker.`,
    String.raw`Kapasiteten blir $${blocks}\cdot${block}=${capacity}$ byte, altså ${capacityText(capacity)}.`,
  ]
  return { capacity, block, sets, blocks, steps }
}

export function randomCacheReverse(rand: Rand) {
  const offset = int(rand, 4, 8)
  const index = int(rand, 8, 12)
  const ways = pick(rand, [1, 2, 2, 4, 8])
  const addressBits = pick(rand, [32, 32, 64])
  const tag = addressBits - index - offset
  const text = `Et ${cacheKind(ways)} hurtigbuffer har ${addressBits}-bits adresser. Tag er ${positions(offset + index, tag)}, indeks er ${positions(offset, index)} og offset er ${positions(0, offset)}. Minnet er byteadresserbart.`
  const solved = fromFormat({ offset, index, ways })
  return { offset, index, tag, ways, addressBits, text, ...solved }
}

function formatDecimal(value: number): string {
  return Number(value.toPrecision(15)).toString().replace('.', ',')
}

function texDecimal(value: number): string {
  return formatDecimal(value).replace(',', '{,}')
}

export function amat(levels: { hitTime: number; missRate: number }[], memory: number): { value: number; steps: string[] } {
  const steps = ['Start i hovedminnet og regn deg oppover. Latensen på et nivå betales hver gang en forespørsel kommer dit.']
  let value = memory
  for (let i = levels.length - 1; i >= 0; i--) {
    const { hitTime, missRate } = levels[i]
    const total = hitTime + missRate * value
    steps.push(String.raw`Fra nivå ${i + 1} blir snittet $${texDecimal(hitTime)}+${texDecimal(missRate)}\cdot${texDecimal(value)}=${texDecimal(total)}$ klokkesykler.`)
    value = total
  }
  steps.push(`Gjennomsnittlig minneaksesstid er ${formatDecimal(value)} klokkesykler.`)
  return { value, steps }
}

export function randomAmat(rand: Rand) {
  const levels = [
    { hitTime: int(rand, 1, 4), missRate: pick(rand, [0.05, 0.1, 0.15, 0.2, 0.25]) },
    { hitTime: int(rand, 8, 20), missRate: pick(rand, [0.2, 0.25, 0.3, 0.4, 0.5]) },
  ]
  const memory = int(rand, 5, 12) * 10
  const rate = rand() < 0.5 ? 'Bomrate' : 'Treffrate'
  const rows = levels.map(({ hitTime, missRate }, i) =>
    `| Nivå ${i + 1} | ${hitTime} | ${formatDecimal(100 * (rate === 'Bomrate' ? missRate : 1 - missRate))} % |`)
  const text = [
    `| Enhet | Latens (klokkesykler) | ${rate} |`,
    '| --- | --- | --- |',
    ...rows,
    `| Hovedminne | ${memory} | – |`,
  ].join('\n')
  return { levels, memory, text, ...amat(levels, memory) }
}

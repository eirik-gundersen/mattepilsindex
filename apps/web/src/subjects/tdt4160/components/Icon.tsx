// Pikselikoner, 16 × 16. Hvert ikon er tegnet som rader med tegn; hvert tegn er en farge fra paletten, «.» er gjennomsiktig.
const palette: Record<string, string> = {
  k: '#000000',
  w: '#ffffff',
  g: '#c0c0c0',
  G: '#808080',
  y: '#ffd800',
  Y: '#c89600',
  b: '#0030c0',
  c: '#00a8a8',
  r: '#e00000',
  l: '#00d000',
  m: '#ff00ff',
}

const icons = {
  folder: [
    '................',
    '................',
    '..kkkkk.........',
    '.kyyyyyk........',
    '.kyyyyyykkkkkkk.',
    '.kywwwwwwwwwwwyk',
    '.kwyyyyyyyyyyyyk',
    '.kwyyyyyyyyyyyyk',
    '.kwyyyyyyyyyyyyk',
    '.kwyyyyyyyyyyyyk',
    '.kwyyyyyyyyyyyyk',
    '.kYYYYYYYYYYYYYk',
    '.kkkkkkkkkkkkkkk',
    '................',
    '................',
    '................',
  ],
  floppy: [
    '................',
    '.kkkkkkkkkkkkkk.',
    '.kbbwwwwwwwwbbk.',
    '.kbbwwwwwwwwbbk.',
    '.kbbwwwwwwwwbbk.',
    '.kbbwwwwwwwwbbk.',
    '.kbbbbbbbbbbbbk.',
    '.kbbbbbbbbbbbbk.',
    '.kbbggggggggbbk.',
    '.kbbggkkggggbbk.',
    '.kbbggkkggggbbk.',
    '.kbbggggggggbbk.',
    '.kkkkkkkkkkkkkk.',
    '................',
    '................',
    '................',
  ],
  star: [
    '................',
    '.......kk.......',
    '......kyyk......',
    '......kyyk......',
    '.....kyyyyk.....',
    'kkkkkkyyyykkkkkk',
    'kyyyyyyyyyyyyyyk',
    '.kyyyyyyyyyyyyk.',
    '..kyyyyyyyyyyk..',
    '...kyyyyyyyyk...',
    '...kyyyyyyyyk...',
    '..kyyyykkyyyyk..',
    '..kyyk....kyyk..',
    '.kyk........kyk.',
    '.kk..........kk.',
    '................',
  ],
  joystick: [
    '................',
    '.......kk.......',
    '......krrk......',
    '......krrk......',
    '.......kk.......',
    '.......kk.......',
    '.......kk.......',
    '.......kk.......',
    '..kkkkkkkkkkkk..',
    '.kggggggggggggk.',
    '.kgrrggggggggGk.',
    '.kgrrggggggggGk.',
    '.kGGGGGGGGGGGGk.',
    '.kkkkkkkkkkkkkk.',
    '................',
    '................',
  ],
  notepad: [
    '................',
    '..kkkkkkkkkkk...',
    '..kwwwwwwwwwk...',
    '..kwkkkkkkkwk...',
    '..kwwwwwwwwwk...',
    '..kwkkkkkwwwk...',
    '..kwwwwwwwwwk...',
    '..kwkkkkkkkwk...',
    '..kwwwwwwwwwk...',
    '..kwkkkkwwwwk...',
    '..kwwwwwwwwwk...',
    '..kwwwwwwwwwk...',
    '..kkkkkkkkkkk...',
    '................',
    '................',
    '................',
  ],
  pencil: [
    '................',
    '................',
    '............krrk',
    '...........krrk.',
    '..........krrk..',
    '.........kyYk...',
    '........kyYk....',
    '.......kyYk.....',
    '......kyYk......',
    '.....kyYk.......',
    '....kyYk........',
    '...kwk..........',
    '..kwk...........',
    '.kk.............',
    '................',
    '................',
  ],
  cards: [
    '................',
    '..kkkkkkkkkkk...',
    '..kgggggggggk...',
    '..kgkkkkkkkgk...',
    '..kgggggggggk...',
    '..kgkkkkkkkgk...',
    '..kgggggggggk...',
    '..kkkkkkkkkkk...',
    '....kkkkkkkkkkk.',
    '....kwwwwwwwwwk.',
    '....kwkkkkkkkwk.',
    '....kwwwwwwwwwk.',
    '....kwkkkkkkkwk.',
    '....kwwwwwwwwwk.',
    '....kkkkkkkkkkk.',
    '................',
  ],
  computer: [
    '................',
    '.kkkkkkkkkkkkkk.',
    '.kggggggggggggk.',
    '.kgkkkkkkkkkkgk.',
    '.kgkcccccccckgk.',
    '.kgkcccccccckgk.',
    '.kgkcccccccckgk.',
    '.kgkcccccccckgk.',
    '.kgkkkkkkkkkkgk.',
    '.kggggggggggllk.',
    '.kkkkkkkkkkkkkk.',
    '......kggk......',
    '....kkkkkkkk....',
    '...kggggggggk...',
    '...kkkkkkkkkk...',
    '................',
  ],
  chip: [
    '................',
    '...k.k.k.k.k....',
    '...k.k.k.k.k....',
    '.kkkkkkkkkkkkk..',
    '.kGGGGGGGGGGGk..',
    'kkGGGGGGGGGGGkk.',
    '.kGGkkkkkkkGGk..',
    'kkGGkllllllkGkk.',
    '.kGGkllllllkGk..',
    'kkGGkkkkkkkkGkk.',
    '.kGGGGGGGGGGGk..',
    '.kkkkkkkkkkkkk..',
    '...k.k.k.k.k....',
    '...k.k.k.k.k....',
    '................',
    '................',
  ],
  question: [
    '................',
    '.....kkkkkk.....',
    '....kmmmmmmk....',
    '...kmmkkkkmmk...',
    '...kmmk..kmmk...',
    '....kk...kmmk...',
    '........kmmk....',
    '.......kmmk.....',
    '......kmmk......',
    '......kmmk......',
    '.......kk.......',
    '.......kk.......',
    '......kmmk......',
    '......kmmk......',
    '.......kk.......',
    '................',
  ],
} satisfies Record<string, string[]>

export type IconName = keyof typeof icons

/** Rader → rektangler, med sammenhengende piksler av samme farge slått sammen. */
function rects(rows: string[]) {
  const out: { x: number; y: number; w: number; fill: string }[] = []
  rows.forEach((row, y) => {
    let x = 0
    while (x < row.length) {
      const ch = row[x]
      let w = 1
      while (row[x + w] === ch) w++
      if (ch !== '.') out.push({ x, y, w, fill: palette[ch] })
      x += w
    }
  })
  return out
}

const cache = new Map<IconName, ReturnType<typeof rects>>()

export function Icon({ name, large, label }: { name: IconName; large?: boolean; label?: string }) {
  let r = cache.get(name)
  if (!r) cache.set(name, (r = rects(icons[name])))
  return (
    <svg
      className={large ? 'ico ico-lg' : 'ico'}
      viewBox="0 0 16 16"
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    >
      {r.map((p, i) => (
        <rect key={i} x={p.x} y={p.y} width={p.w} height={1} fill={p.fill} />
      ))}
    </svg>
  )
}

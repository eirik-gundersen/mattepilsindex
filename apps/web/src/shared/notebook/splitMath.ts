// $$ før $, så $$ ikke leses som to tomme $…$. Gruppe 1 og 4 er omvendt skråstrek fra en escapet innliming.
const MATH = /(\\?)\\\[([\s\S]+?)\\?\\\]|\$\$([\s\S]+?)\$\$|(\\?)\\\(([\s\S]+?)\\?\\\)|\$([^$\n]+?)\$/g

export type Part = { math: false; text: string } | { math: true; tex: string; display: boolean }

export function splitMath(src: string): Part[] {
  const parts: Part[] = []
  let last = 0
  for (const m of src.matchAll(MATH)) {
    if (m.index > last) parts.push({ math: false, text: src.slice(last, m.index) })
    const [, escD, d1, d2, escI, i1, i2] = m
    parts.push({ math: true, display: (d1 ?? d2) !== undefined, tex: unescapeTex(d1 ?? d2 ?? i1 ?? i2 ?? '', !!(escD || escI)) })
    last = m.index + m[0].length
  }
  if (last < src.length) parts.push({ math: false, text: src.slice(last) })
  return parts
}

function unescapeTex(tex: string, escaped: boolean) {
  let t = tex.replace(/\\([_*])/g, '$1')
  // Ett pass, så et linjeskift \\ laget av \\\ ikke halveres en gang til. \\ foran mellomrom er fortsatt et linjeskift.
  if (escaped) t = t.replace(/\\{3,4}|\\\\(?=[,;:!>{}|#&%$])/g, (m) => (m.length > 2 ? '\\\\' : '\\'))
  return t.trim()
}

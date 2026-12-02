// Filer (bilder) for et fag, i IndexedDB. localStorage har plass til rundt 5 MB, så bilder kan ikke ligge der.
//
//  - Én database per fag: «<kode>:filer». Hvert subdomene er uansett en egen origin.
//  - En fil har en id og refereres fra lageret som «fil:<id>». Selve dataene endres aldri, så en sync kan laste
//    opp filer én gang og la siste endring gjelde for radene som peker på dem.
//  - Bilder skaleres ned før de lagres (maks 1800 px, WebP eller JPEG).
const STORE = 'files'

export type StoredFile = { id: string; blob: Blob; name?: string; createdAt: number }

export const FILE_PREFIX = 'fil:'
export const fileRef = (id: string) => FILE_PREFIX + id
export const fileId = (ref: string) => (ref.startsWith(FILE_PREFIX) ? ref.slice(FILE_PREFIX.length) : undefined)

export function createFileStore(code: string) {
  let db: Promise<IDBDatabase> | undefined
  const urls = new Map<string, string>()

  function open() {
    db ??= new Promise((resolve, reject) => {
      const req = indexedDB.open(`${code}:filer`, 1)
      req.onupgradeneeded = () => req.result.createObjectStore(STORE, { keyPath: 'id' })
      req.onsuccess = () => resolve(req.result)
      req.onerror = () => reject(req.error)
    })
    return db
  }

  async function run<T>(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
    const d = await open()
    return new Promise((resolve, reject) => {
      const req = fn(d.transaction(STORE, mode).objectStore(STORE))
      req.onsuccess = () => resolve(req.result)
      req.onerror = () => reject(req.error)
    })
  }

  /** Lagrer en fil og gir referansen («fil:<id>»). Bilder skaleres ned først. */
  async function save(file: Blob, name?: string): Promise<string> {
    const blob = file.type.startsWith('image/') && file.type !== 'image/gif' && file.type !== 'image/svg+xml' ? await shrink(file) : file
    const id = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`
    await run('readwrite', (s) => s.put({ id, blob, name, createdAt: Date.now() } satisfies StoredFile))
    return fileRef(id)
  }

  /** En adresse nettleseren kan vise. Andre adresser enn «fil:…» returneres som de er. */
  async function url(ref: string): Promise<string> {
    const id = fileId(ref)
    if (!id) return ref
    const cached = urls.get(id)
    if (cached) return cached
    const f = await run<StoredFile | undefined>('readonly', (s) => s.get(id))
    if (!f) return ''
    const u = URL.createObjectURL(f.blob)
    urls.set(id, u)
    return u
  }

  async function ids(): Promise<string[]> {
    return (await run('readonly', (s) => s.getAllKeys())).map(String)
  }

  async function remove(ref: string) {
    const id = fileId(ref) ?? ref
    const u = urls.get(id)
    if (u) URL.revokeObjectURL(u)
    urls.delete(id)
    await run('readwrite', (s) => s.delete(id))
  }

  /** Sletter filer ingen peker på lenger. `used` er referansene eller id-ene som fortsatt er i bruk. */
  async function prune(used: Iterable<string>) {
    const keep = new Set([...used].map((r) => fileId(r) ?? r))
    for (const id of await ids()) if (!keep.has(id)) await remove(id)
  }

  /** Selve fila, til online lagring. */
  async function blob(id: string): Promise<Blob | undefined> {
    return (await run<StoredFile | undefined>('readonly', (s) => s.get(id)))?.blob
  }

  /** Legger inn en fil med en kjent id (hentet fra online lagring). */
  async function put(id: string, data: Blob, name?: string) {
    await run('readwrite', (s) => s.put({ id, blob: data, name, createdAt: Date.now() } satisfies StoredFile))
  }

  return { save, url, ids, remove, prune, blob, put }
}

export type FileStore = ReturnType<typeof createFileStore>

const MAX_SIDE = 1800

async function shrink(file: Blob): Promise<Blob> {
  try {
    const img = await createImageBitmap(file)
    const scale = Math.min(1, MAX_SIDE / Math.max(img.width, img.height))
    if (scale === 1 && file.size < 400_000) return file
    const canvas = document.createElement('canvas')
    canvas.width = Math.round(img.width * scale)
    canvas.height = Math.round(img.height * scale)
    canvas.getContext('2d')!.drawImage(img, 0, 0, canvas.width, canvas.height)
    img.close()
    const out = await new Promise<Blob | null>((r) => canvas.toBlob(r, 'image/webp', 0.85))
    return out && out.size < file.size ? out : file
  } catch {
    return file
  }
}

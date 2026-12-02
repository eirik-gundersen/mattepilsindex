import { MAX_SNAPSHOT_BYTES, type SnapshotPage } from '#/chat/snapshot'
import { fileId, type FileStore } from '#/shared/state/files'
import { type Block, type Notebook } from './pages'

const IMAGE_DATA = /^data:image\/(?:jpeg|png|webp|gif);base64,/i
const enc = new TextEncoder()
const bytes = (value: unknown) => enc.encode(JSON.stringify(value)).length

export class SnapshotTooLargeError extends Error {}

function mapBlocks(blocks: Block[], map: (block: Block) => Block): Block[] {
  return blocks.map((block) => {
    const { children, ...rest } = block
    const next = map(rest)
    if (children) next.children = mapBlocks(children, map)
    return next
  })
}

function removed(block: Block): Block {
  const caption = block.props?.caption
  return {
    type: 'paragraph',
    content: [{ type: 'text', text: typeof caption === 'string' && caption.trim() ? `[bilde fjernet] ${caption}` : '[bilde fjernet]', styles: {} }],
    ...('id' in block ? { id: block.id } : {}),
  }
}

function withUrl(block: Block, url: string): Block {
  return { ...block, props: { ...block.props, url } }
}

// Notatlenker som /tema/4 må fortsette å peke til faget de kom fra.
function keepLinkOrigin(value: unknown, origin: string): unknown {
  if (Array.isArray(value)) return value.map((item) => keepLinkOrigin(item, origin))
  if (!value || typeof value !== 'object') return value
  return Object.fromEntries(Object.entries(value).map(([key, item]) => [
    key,
    key === 'href' && typeof item === 'string' && /^\/(?![\/\\])/.test(item)
      ? new URL(item, origin).href
      : keepLinkOrigin(item, origin),
  ]))
}

async function imageData(url: string, limit: number): Promise<string | undefined> {
  if (!url || limit <= 0) return
  const img = new Image()
  img.src = url
  await img.decode()
  const canvas = document.createElement('canvas')
  const ctx = canvas.getContext('2d')
  if (!ctx) return

  const longest = Math.max(img.naturalWidth, img.naturalHeight)
  if (!longest) return
  for (const [side, quality] of [[1400, 0.86], [960, 0.78], [600, 0.7], [320, 0.6], [160, 0.5]]) {
    const scale = Math.min(1, side / longest)
    canvas.width = Math.max(1, Math.round(img.naturalWidth * scale))
    canvas.height = Math.max(1, Math.round(img.naturalHeight * scale))
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
    const png = canvas.toDataURL('image/png')
    if (png.startsWith('data:image/png;') && png.length <= limit) return png
    ctx.globalCompositeOperation = 'destination-over'
    ctx.fillStyle = 'white'
    ctx.fillRect(0, 0, canvas.width, canvas.height)
    const jpeg = canvas.toDataURL('image/jpeg', quality)
    if (jpeg.startsWith('data:image/jpeg;') && jpeg.length <= limit) return jpeg
  }
}

/** Frys en side som BlockNote-JSON med innebygde rasterbilder. */
export async function snapshotOf(page: SnapshotPage, files: FileStore): Promise<SnapshotPage> {
  const sources: { block: Block; ref: string; placeholder: Block; overhead: number }[] = []
  const blocks = typeof location === 'undefined' ? page.blocks : keepLinkOrigin(page.blocks, location.origin)
  const snapshot: SnapshotPage = {
    title: page.title,
    icon: page.icon,
    blocks: mapBlocks(blocks as Block[], (block) => {
      const ref = block.props?.url
      if (typeof ref !== 'string' || !ref) return block
      if (block.type !== 'image') return withUrl(block, '')
      const placeholder = removed(block)
      if (fileId(ref) || IMAGE_DATA.test(ref)) sources.push({ block, ref, placeholder, overhead: bytes(withUrl(block, '')) - bytes(placeholder) })
      return placeholder
    }),
  }

  let budget = MAX_SNAPSHOT_BYTES - 1 - bytes(snapshot)
  if (budget < 0) throw new SnapshotTooLargeError()

  // Fordel restplassen mellom bildene. Enkle bilder gir mer plass til de neste.
  for (const [i, { block, ref, placeholder, overhead }] of sources.entries()) {
    const allowance = Math.floor(budget / (sources.length - i))
    try {
      const url = allowance > overhead ? await files.url(ref) : ''
      const data = await imageData(url, allowance - overhead)
      if (!data) continue
      Object.assign(placeholder, withUrl(block, data))
      if (block.content === undefined) delete placeholder.content
      budget -= overhead + data.length
    } catch {
      // En fil som er borte eller ikke kan leses, blir stående som tekst.
    }
  }

  if (bytes(snapshot) >= MAX_SNAPSHOT_BYTES) throw new SnapshotTooLargeError()
  return snapshot
}

/** Lag en lokal kopi med bilder i fagets fillager. */
export function importSnapshot(notebook: Notebook, page: SnapshotPage): Promise<string> {
  return notebook.withFileWrites(async () => {
    const images = new Map<string, string>()
    const blocks = mapBlocks(page.blocks as Block[], (block) => {
      const url = block.props?.url
      if (typeof url !== 'string' || !url) return block
      if (block.type !== 'image') return withUrl(block, '')
      if (!IMAGE_DATA.test(url)) return removed(block)
      images.set(url, '')
      return withUrl(block, url)
    })
    try {
      for (const url of images.keys()) {
        const image = await fetch(url)
        images.set(url, await notebook.files.save(await image.blob()))
      }
      return notebook.createPage({
        title: page.title,
        icon: page.icon,
        blocks: mapBlocks(blocks, (block) => {
          const ref = images.get(String(block.props?.url))
          return ref ? withUrl(block, ref) : block
        }),
      })
    } catch (error) {
      await Promise.allSettled([...images.values()].filter(Boolean).map((ref) => notebook.files.remove(ref)))
      throw error
    }
  })
}

export const snapshotFileUrl = (url: string) => IMAGE_DATA.test(url) ? url : ''

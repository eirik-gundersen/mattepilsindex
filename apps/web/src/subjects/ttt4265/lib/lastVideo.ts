// Sist åpnede og neste usette video i TTT4265. Selve logikken ligger i src/shared/video/opened.ts.
import * as opened from '#/shared/video/opened'
import { getVideo, videos, type Video } from '../data/videos'
import { store } from './store'

export { whenText } from '#/shared/video/opened'

/** Videoen som sist ble åpnet, blant dem som fortsatt finnes. */
export const latest = (rows: { id: string; openedAt?: number }[]) => opened.latest(rows, (id) => !!getVideo(id))

/** Første usette video etter `id` i rekkefølgen, ellers undefined. */
export const nextUnseen = (id: string, seen: Set<string>): Video | undefined => opened.nextUnseen(videos, id, seen)

/** Husker at videoen er åpnet. */
export const useMarkOpened = (id: string) => opened.useMarkOpened(store, id)

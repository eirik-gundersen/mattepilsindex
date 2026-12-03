// Ikonene i faget. De er pynt: knappen eller lenken rundt har navnet i aria-label og title.
const paths = {
  topics: 'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z',
  practice: 'M12 3a9 9 0 1 0 9 9M12 8a4 4 0 1 0 4 4M12 12l8-8M16 4h4v4',
  book: 'M12 6c-2-1.5-5-2-8-2v14c3 0 6 .5 8 2 2-1.5 5-2 8-2V4c-3 0-6 .5-8 2zM12 6v14',
  video: 'M4 5h16v14H4zM10 9l5 3-5 3z',
  expand: 'M8 3H3v5M16 3h5v5M3 16v5h5M21 16v5h-5',
  shrink: 'M3 8h5V3M21 8h-5V3M8 21v-5H3M16 21v-5h5',
  play: 'M7 4l13 8-13 8z',
  pause: 'M8 5v14M16 5v14',
  redraw: 'M4 12a8 8 0 0 1 14-5l2 2M20 4v5h-5M20 12a8 8 0 0 1-14 5l-2-2M4 20v-5h5',
  left: 'M19 12H5M11 6l-6 6 6 6',
  right: 'M5 12h14M13 6l6 6-6 6',
  close: 'M6 6l12 12M18 6L6 18',
  filter: 'M4 6h16M7 12h10M10 18h4',
  hand: 'M8 13V6a1.5 1.5 0 0 1 3 0V4.5a1.5 1.5 0 0 1 3 0V6a1.5 1.5 0 0 1 3 0v3a1.5 1.5 0 0 1 3 0v5a7 7 0 0 1-13 3.6l-3-4.5a1.5 1.5 0 0 1 2.4-1.8L8 13zM11 6v4M14 6v4M17 9v2',
  down: 'M6 9l6 6 6-6',
  eye: 'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z',
  eyeOff: 'M3 3l18 18M10 5.200A10 10 0 0 1 12 5c6 0 10 7 10 7a17 17 0 0 1-3 3.600M6.500 6.800A17 17 0 0 0 2 12s4 7 10 7a10 10 0 0 0 5-1.300',
  comment: 'M4 5h16v11H11l-5 4v-4H4z',
  external: 'M14 4h6v6M20 4l-9 9M18 14v6H4V6h6',
  lock: 'M5 11h14v9H5zM8 11V8a4 4 0 0 1 8 0v3',
  edit: 'M4 20l1-5L16 4l4 4L9 19zM14 6l4 4',
  marker: 'M4 20h16M8 16l-2-2 9-10 5 5-9 8zM8 16l3 1',
  copy: 'M8 8h12v12H8zM16 8V4H4v12h4',
  page: 'M6 3h9l4 4v14H6zM14 3v5h5M9 13h7M9 17h5',
  plus: 'M12 5v14M5 12h14',
  search: 'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM16 16l4 4',
  trash: 'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13',
  l0: 'M7 7l10 10M17 7L7 17',
  l1: 'M4 13c3-5 5-5 8-1s5 4 8-1',
  l2: 'M5 13l5 5 9-11',
  none: 'M12 5a7 7 0 1 0 0 14 7 7 0 0 0 0-14z',
} as const

export type IconName = keyof typeof paths

export function Icon({ name }: { name: IconName }) {
  return (
    <svg className="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.25" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={paths[name]} />
    </svg>
  )
}

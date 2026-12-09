// Ikonene i sidenotatene og samlingen på notatsidene, tegnet som i TTT4265. De er pynt: knappen eller lenken rundt har navnet i aria-label og title.
const paths = {
  close: 'M6 6l12 12M18 6L6 18',
  lock: 'M5 11h14v9H5zM8 11V8a4 4 0 0 1 8 0v3',
  edit: 'M4 20l1-5L16 4l4 4L9 19zM14 6l4 4',
  marker: 'M4 20h16M8 16l-2-2 9-10 5 5-9 8zM8 16l3 1',
  copy: 'M8 8h12v12H8zM16 8V4H4v12h4',
  page: 'M6 3h9l4 4v14H6zM14 3v5h5M9 13h7M9 17h5',
  trash: 'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13',
  search: 'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM16 16l4 4',
} as const

export type NoteIconName = keyof typeof paths

export function NoteIcon({ name }: { name: NoteIconName }) {
  return (
    <svg className="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.25" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={paths[name]} />
    </svg>
  )
}

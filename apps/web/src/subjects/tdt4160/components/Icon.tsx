// Ikoner, 24 × 24. Tofarget: streken følger tekstfargen, flatene (klassen «f») får ikonets aksentfarge fra CSS
// (.ico-<navn> setter --ico-c i styles.css). «p» er papirfarge og «k» er fylt med tekstfargen.
import type { ReactNode } from 'react'

const icons = {
  star: <path className="f" d="M12 3.2l2.6 5.4 5.9.8-4.3 4.1 1 5.9L12 16.6l-5.2 2.8 1-5.9-4.3-4.1 5.9-.8z" />,
  folder: (
    <>
      <path className="f" d="M3 6.5C3 5.7 3.7 5 4.5 5H9l2 2.5h8.5c.8 0 1.5.7 1.5 1.5v9.5c0 .8-.7 1.5-1.5 1.5h-15c-.8 0-1.5-.7-1.5-1.5z" />
      <path d="M3 10h18" />
    </>
  ),
  floppy: (
    <>
      <path className="f" d="M4 5.5C4 4.7 4.7 4 5.5 4H17l3 3v11.5c0 .8-.7 1.5-1.5 1.5h-13c-.8 0-1.5-.7-1.5-1.5z" />
      <path className="p" d="M8 4h7.5v4.5H8z" />
      <path className="p" d="M7 13h10v7H7z" />
    </>
  ),
  joystick: (
    <>
      <path className="f" d="M7.5 7.5h9a4.5 4.5 0 0 1 4.5 4.5v2.8a2.7 2.7 0 0 1-4.9 1.6L14.8 14.5H9.2l-1.3 1.9A2.7 2.7 0 0 1 3 14.8V12a4.5 4.5 0 0 1 4.5-4.5z" />
      <path d="M8 10v4M6 12h4" />
      <circle className="k" cx="15.5" cy="11" r="1.1" />
      <circle className="k" cx="17.8" cy="13.2" r="1.1" />
    </>
  ),
  notepad: (
    <>
      <path className="f" d="M5.5 3H15l4 4v12.5c0 .8-.7 1.5-1.5 1.5h-12c-.8 0-1.5-.7-1.5-1.5v-15C4 3.7 4.7 3 5.5 3z" />
      <path d="M15 3v4h4M8 11h7M8 14.5h7M8 18h4" />
    </>
  ),
  pencil: (
    <>
      <path className="f" d="M15.5 4.5a2.1 2.1 0 0 1 3 0l1 1a2.1 2.1 0 0 1 0 3L8.5 19.5 4 20l.5-4.5z" />
      <path d="M13.5 6.5l4 4" />
    </>
  ),
  cards: (
    <>
      <rect className="p" x="3" y="7" width="11.5" height="14" rx="1.5" />
      <rect className="f" x="9.5" y="3" width="11.5" height="14" rx="1.5" />
    </>
  ),
  computer: (
    <>
      <rect className="f" x="3" y="4" width="18" height="12.5" rx="1.5" />
      <path d="M8.5 20.5h7M12 16.5v4" />
    </>
  ),
  chip: (
    <>
      <path d="M9 2.5V6M12 2.5V6M15 2.5V6M9 18v3.5M12 18v3.5M15 18v3.5M2.5 9H6M2.5 12H6M2.5 15H6M18 9h3.5M18 12h3.5M18 15h3.5" />
      <rect className="f" x="6" y="6" width="12" height="12" rx="1.5" />
      <rect className="p" x="9.5" y="9.5" width="5" height="5" rx="0.5" />
    </>
  ),
  play: (
    <>
      <rect className="f" x="3" y="5" width="18" height="14" rx="2.5" />
      <path className="p" d="M10 9.2v5.6l4.6-2.8z" />
    </>
  ),
  question: (
    <>
      <circle className="f" cx="12" cy="12" r="9" />
      <path d="M9.6 9.4a2.5 2.5 0 1 1 3.4 2.4c-.6.3-1 .8-1 1.5v.4" />
      <circle className="k" cx="12" cy="16.8" r="1.1" />
    </>
  ),
} satisfies Record<string, ReactNode>

export type IconName = keyof typeof icons

export function Icon({ name, large, label }: { name: IconName; large?: boolean; label?: string }) {
  return (
    <svg
      className={`ico ico-${name}${large ? ' ico-lg' : ''}`}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    >
      {icons[name]}
    </svg>
  )
}

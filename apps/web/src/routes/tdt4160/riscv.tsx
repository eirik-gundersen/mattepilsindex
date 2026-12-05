import { createFileRoute } from '@tanstack/react-router'
import { RiscV } from '#/subjects/tdt4160/components/RiscV'
import css from '#/subjects/tdt4160/riscv.css?url'

export const Route = createFileRoute('/tdt4160/riscv')({
  head: () => ({
    meta: [{ title: 'RISC-V · TDT4160' }],
    links: [{ rel: 'stylesheet', href: css }],
  }),
  component: RiscV,
})

import { expect, test } from 'bun:test'
import { defineContext, makeTools, markdownPath, renderIndex, renderPage } from './context'

const ctx = defineContext({
  title: 'TST Test',
  about: 'Testfag.',
  instructions: ['Svar på norsk.'],
  pages: [
    { path: '/', title: 'Forside', render: (_, { link }) => link('Oppgave 1', '/oppgave/2024/1') },
    {
      path: '/oppgave/$exam/$num',
      title: 'Oppgave',
      label: ({ exam, num }) => `${exam} nr. ${num}`,
      list: () => [{ exam: '2024', num: '1' }],
      render: ({ exam, num }) => (exam === '2024' ? `Tekst ${exam}-${num}` : null),
    },
  ],
})
const tools = makeTools('https://tst.mattepils.no', async () => null)

test('markdown-adresser', () => {
  expect(markdownPath('/')).toBe('/index.md')
  expect(markdownPath('/oppgave/2024/1/')).toBe('/oppgave/2024/1.md')
})

test('én side med parametre, kilde og regler', async () => {
  const md = (await renderPage(ctx, '/oppgave/2024/1', tools))!
  expect(md).toStartWith('# Oppgave: 2024 nr. 1')
  expect(md).toContain('Kilde: https://tst.mattepils.no/oppgave/2024/1')
  expect(md).toContain('- Svar på norsk.')
  expect(md).toContain('Tekst 2024-1')
  expect(await renderPage(ctx, '/oppgave/1999/1', tools)).toBeNull()
  expect(await renderPage(ctx, '/finnes/ikke', tools)).toBeNull()
})

test('llms.txt lenker til markdown for hver side', () => {
  const md = renderIndex(ctx, tools)
  expect(md).toContain('[Forside](https://tst.mattepils.no/index.md)')
  expect(md).toContain('[2024 nr. 1](https://tst.mattepils.no/oppgave/2024/1.md)')
})

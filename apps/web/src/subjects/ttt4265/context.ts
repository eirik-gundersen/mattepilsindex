// LLM-kontekst for TTT4265: hva hver side gir en chatbot som markdown. Én oppføring per side i
// src/routes/ttt4265/, med samme sti. Se src/shared/context/context.ts og AGENTS.md.
import { defineContext, type ContextTools } from '#/shared/context/context'
import { chapters, getChapter } from './data/pensum'
import { getTopic, topics } from './data/topics'
import { areas, type Area, type Topic } from './data/types'
import { getVideo, getVideoModule, panoptoViewer, videoModules, videos } from './data/videos'
import { topicsOfChapter, topicsOfVideo, videosOfChapter } from './lib/links'

type Link = ContextTools['link']

const areaList = Object.keys(areas) as Area[]
const bullets = (items: string[]) => items.map((i) => `- ${i.replace(/\n+/g, '\n  ')}`).join('\n')
const section = (title: string, body: string) => (body ? `## ${title}\n\n${body}` : '')
const join = (...parts: string[]) => parts.filter(Boolean).join('\n\n')

const topicLink = (t: Topic, link: Link) => link(`${t.id}. ${t.title}`, `/tema/${t.id}`)
const videoLinks = (ids: string[], link: Link) =>
  bullets(
    ids.flatMap((id) => {
      const v = getVideo(id)
      return v ? [link(`${v.id.toUpperCase()} ${v.title}`, `/video/${v.id}`)] : []
    }),
  )

const exam = [
  'Eksamen er muntlig. Studenten trekker ett av 21 samtaletemaer.',
  'Studenten har 15 minutter forberedelse uten hjelpemidler, og presenterer deretter temaet, gjerne på tavla. Sensor stiller oppfølgingsspørsmål.',
  'Studenten kan trekke på nytt én gang. Da må det nye temaet besvares.',
  'Nivået: forståelse, ikke tallregning eller lange utledninger. Uttrykket for H(s) skal settes opp fra kretsen. Responsene skal forklares: hvordan man finner dem, og hva man venter å få.',
  'For differensialforsterkere kreves det verken småsignalskjema med aktiv last eller uttrykk for inngangs- og utgangsmotstand. Målemetoden og den generelle framgangsmåten kan det spørres om.',
  'Temaet er et utgangspunkt. Sensor kan spørre om andre deler av emnet. Alle temaene er like sannsynlige.',
  'Vurderes på tre kriterier: bredde (dekker hele temaet), dybde (forklarer hvorfor og tåler oppfølgingsspørsmål) og kommunikasjon (ryddig, presist og godt brukt tavle).',
]

const formulasMd = (list: Topic['formulas']) => list.map((f) => `${f.name}:\n\n$$${f.tex}$$`).join('\n\n')

function topicMd(t: Topic, link: Link) {
  return join(
    `Område: ${areas[t.area]}. Samtaletema ${t.id} av 21.`,
    section('Oppgave', t.prompt),
    section('Figur', t.figureText),
    section('Kort svar', t.short),
    section('Disposisjon', t.outline.map((o, i) => `### ${i + 1}. ${o.title}\n\n${o.body}`).join('\n\n')),
    section('Tavla', bullets(t.board)),
    section('Formler', formulasMd(t.formulas.filter((f) => !f.extra))),
    section('Formler som ikke trengs utenat', formulasMd(t.formulas.filter((f) => f.extra))),
    section('Fallgruver', bullets(t.pitfalls)),
    section('Forutsetninger for spørsmålene', t.given),
    section('Oppfølgingsspørsmål', t.questions.map((q, i) => `### ${i + 1}. ${q.q}\n\n${q.a}`).join('\n\n')),
    section(
      'Pensum',
      bullets(
        t.chapters.flatMap((id) => {
          const c = getChapter(id)
          return c ? [link(c.title, `/pensum/${c.id}`)] : []
        }),
      ),
    ),
    section('Videoer', videoLinks(t.videos, link)),
  )
}

export const context = defineContext({
  title: 'TTT4265 Elektronisk systemdesign og -analyse II – muntlig eksamen',
  about: 'Øving til muntlig eksamen i TTT4265 Elektronisk systemdesign og -analyse II (NTNU) fra Mattepils.',
  instructions: [
    'Svar på norsk, bokmål.',
    'Eksamen er muntlig og uten hjelpemidler: hjelp studenten til å forklare med egne ord, og still oppfølgingsspørsmål.',
    'Bruk notasjonen og disposisjonene her når de passer. Vis utregninger steg for steg.',
    'Studenten kan lime inn egne notater fra siden. Linjer som begynner med «>» er sitater fra siden, resten er studentens egne ord.',
    'Spør før du viser fasiten hvis studenten vil prøve selv først.',
  ],
  pages: [
    {
      path: '/',
      title: 'Oversikt',
      summary: 'Alle samtaletemaene, gruppert på område.',
      render: (_, { link }) =>
        join(
          section('Eksamen', bullets(exam)),
          ...areaList.map((a) => section(areas[a], bullets(topics.filter((t) => t.area === a).map((t) => topicLink(t, link))))),
          section('Andre sider', bullets([link('Øv med en chatbot som sensor', '/ov'), link('Pensum', '/pensum'), link('Video', '/video')])),
        ),
    },
    {
      path: '/tema/$id',
      title: 'Samtaletema',
      summary: 'Oppgave, disposisjon, tavle, formler, fallgruver og oppfølgingsspørsmål med svar.',
      label: ({ id }) => {
        const t = getTopic(id)
        return t ? `${t.id}. ${t.title}` : id
      },
      list: () => topics.map((t) => ({ id: t.id })),
      render: ({ id }, { link }) => {
        const t = getTopic(id)
        return t ? topicMd(t, link) : null
      },
    },
    {
      path: '/ov',
      title: 'Øv',
      summary: 'Hvordan en chatbot kan spille sensor, med eksamensformen og kriteriene.',
      render: (_, { link }) =>
        join(
          section('Eksamen', bullets(exam)),
          section(
            'Slik spiller du sensor',
            [
              'Trekk et tilfeldig tema fra lista under, eller bruk temaet studenten ber om. Vis bare oppgaven. Vis ikke disposisjon, formler eller svar.',
              'Tilby ett nytt trekk. Etter det må studenten svare på det nye temaet.',
              'Si at studenten har 15 minutter til å forberede seg uten hjelpemidler, og vent til studenten sier fra.',
              'La studenten presentere uten å bli avbrutt. Les siden til temaet (lenkene under) før du vurderer.',
              'Still tre til fem oppfølgingsspørsmål, ett om gangen. Begynn bredt, og gå dypere der svaret var tynt. Bruk gjerne spørsmålene på temasiden. Hint heller enn å svare selv.',
              'Gi til slutt 1 (svak), 2 (grei) eller 3 (god) på bredde, dybde og kommunikasjon, med én konkret begrunnelse for hver, hva som manglet, og hva studenten bør øve på.',
              'Vær vennlig og tydelig. Rett feil. Ikke gi full uttelling for formler uten forklaring.',
            ]
              .map((s, i) => `${i + 1}. ${s}`)
              .join('\n'),
          ),
          section('Temaer', bullets(topics.map((t) => topicLink(t, link)))),
        ),
    },
    {
      path: '/pensum',
      title: 'Pensum',
      summary: 'Alle kapitlene, gruppert på område.',
      render: (_, { link }) =>
        join(
          'Pensum i skriftlig form.',
          ...areaList.map((a) =>
            section(areas[a], bullets(chapters.filter((c) => c.area === a).map((c) => `${link(c.title, `/pensum/${c.id}`)}: ${c.summary}`))),
          ),
        ),
    },
    {
      path: '/pensum/$id',
      title: 'Kapittel',
      summary: 'Kapitlene i pensum.',
      label: ({ id }) => getChapter(id)?.title ?? id,
      list: () => chapters.map((c) => ({ id: c.id })),
      render: ({ id }, { link }) => {
        const c = getChapter(id)
        if (!c) return null
        return join(
          c.summary,
          // Overskriftene i teksten ligger under seksjonens egen.
          ...c.sections.map((s) => section(s.title, s.body.replace(/^(\s*)(#{2,3}) /gm, '$1#$2 '))),
          section('Kilder', bullets(c.sources)),
          section('Samtaletemaer', bullets(topicsOfChapter(id).map((t) => topicLink(t, link)))),
          section('Videoer', videoLinks(videosOfChapter(id).map((v) => v.id), link)),
        )
      },
    },
    {
      path: '/video',
      title: 'Video',
      summary: 'Videomodulene i emnet.',
      render: (_, { link }) =>
        join(
          'Videoene i emnet. De som bare ligger i Canvas, krever innlogging.',
          ...videoModules.map((m) =>
            section(
              m.title,
              join(
                `Modulen i Canvas: ${m.canvas}`,
                bullets(videos.filter((v) => v.module === m.id).map((v) => link(`${v.id.toUpperCase()} ${v.title}`, `/video/${v.id}`))),
              ),
            ),
          ),
        ),
    },
    {
      path: '/video/$id',
      title: 'Video',
      summary: 'Én video, med lenke og samtaletemaene den hører til.',
      label: ({ id }) => {
        const v = getVideo(id)
        return v ? `${v.id.toUpperCase()} ${v.title}` : id
      },
      list: () => videos.map((v) => ({ id: v.id })),
      render: ({ id }, { link }) => {
        const v = getVideo(id)
        const m = v && getVideoModule(v.module)
        if (!v || !m) return null
        return join(
          `«${v.title}» i modulen ${m.title}. Innholdet i videoen finnes ikke som tekst her. Bruk samtaletemaene.`,
          v.panopto ? `Video: ${panoptoViewer(v.panopto)}` : `Denne videoen ligger bare i Canvas (krever innlogging): ${m.canvas}`,
          v.panopto ? 'Knappen «Kinomodus» under videoen utvider spilleren i selve siden, til hele sidebredden med en liten kant på hver side og videoens proporsjoner bevart. Innholdet under flyttes nedover. Knappen «Liten visning» går tilbake. Videoen merkes automatisk som sett når avspilte deler gir tilstrekkelig dekning. Hopping til slutten er ikke nok, og manuelle valg overstyrer automatikken. Avspillingsdekning og notater lagres i nettleseren. Tidspunktet fra den innebygde spilleren fylles inn når studenten begynner å skrive et nytt notat, og kan endres eller fjernes manuelt.' : '',
          section('Samtaletemaer', bullets(topicsOfVideo(id).map((t) => topicLink(t, link)))),
        )
      },
    },
    {
      path: '/notater',
      title: 'Notater',
      summary: 'Studentens egne notatsider og alle sidenotatene. Innholdet ligger bare i nettleseren.',
      render: (_, { link }) =>
        join(
          'Studentens egne notater. De lagres bare i nettleseren, så innholdet finnes ikke her. Be studenten lime inn notatene: kopier teksten fra en notatside, eller bruk «Kopier til chatbot» i sidenotatpanelet.',
          bullets([
            'Sider: egne sider som i Notion, med overskrifter, lister, avkrysning, tabeller, bilder og formler ($…$ i teksten, eller blokken «Formel»).',
            'Samlet: alle andre notater på ett sted, ved siden av sidene. Sidenotater (festet til tekst på temasidene og i pensum), notater under videoene (med tidspunkt, lenket som /video/<id>?t=<sekunder>) og notater fra øvingen. De kan dras inn i en side, settes inn med en knapp eller samles på en ny side.',
            `Notatene hører til samtaletemaene: ${link('alle temaene', '/')}.`,
          ]),
        ),
    },
    {
      path: '/notater/$id',
      title: 'Notatside',
      summary: 'Én av studentens egne notatsider. Innholdet ligger bare i nettleseren.',
      // Sidene finnes bare hos studenten, så det er ingen å lenke til.
      list: () => [],
      render: (_, { link }) =>
        join(
          'En notatside studenten har skrevet selv. Innholdet lagres bare i nettleseren og finnes ikke her. Be studenten kopiere teksten fra siden og lime den inn.',
          `Formler i notatet står som $…$. Lenker som ${link('/tema/4', '/tema/4')} går til samtaletemaene.`,
        ),
    },
  ],
})

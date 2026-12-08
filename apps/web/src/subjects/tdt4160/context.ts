// LLM-kontekst for TDT4160: hva hver side gir en chatbot som markdown. Én oppføring per side i
// src/routes/tdt4160/, med samme sti. Se src/shared/context/context.ts og AGENTS.md.
import { defineContext, type ContextTools } from '#/shared/context/context'
import { examPoints, exams, getExam } from './data/exams'
import { deckCount, decks } from './data/flashcards'
import { riscvExample } from './data/riscv-example'
import { refcardMarkdown } from './data/refcard'
import { sheet } from './data/sheet'
import { taskTypes } from './data/tasktypes'
import { fmtDate, getLecture, groupOf, lectureKinds, lectures, panoptoViewer, partName, topicsOfLecture, type Lecture } from './data/lectures'
import { getTopic, topics } from './data/topics'
import { fieldGrid, tierInfo, type AnswerField, type Exam, type Problem, type Tier, type Topic } from './data/types'
import { drills } from './lib/drill'
import { occurrences, problemsOfTopic, relevanceInfo } from './lib/exams'

type Link = ContextTools['link']

const bullets = (items: string[]) => items.map((i) => `- ${i.replace(/\n+/g, '\n  ')}`).join('\n')
const section = (title: string, body: string) => (body ? `## ${title}\n\n${body}` : '')
const join = (...parts: string[]) => parts.filter(Boolean).join('\n\n')

const examLink = (e: Exam, link: Link) => link(`${e.id.toUpperCase()} ${e.title}`, `/eksamen/${e.id}`)
const topicLink = (t: Topic, link: Link) => link(`T${t.id} ${t.title}`, `/tema/${t.id}`)

const about = [
  'Skriftlig eksamen, 100 poeng. RISC-V Reference Card og en engelsk-norsk ordliste ligger ved (fra kontinuasjonseksamen 2025).',
  'Pensum: Patterson & Hennessy, Computer Organization and Design – RISC-V Edition (2. utg.), kapittel 1–6 og appendiks A, pluss forelesningene og øvingene.',
  'Eksamenene fra og med høsten 2024 har samme pensum og emneansvarlig som nå. Typisk oppsett: maskinkode, kontrollsignaler i enkeltsykel- og flersykelprosessoren, ALU/multiplikator, flyttall, samlebånd, hurtigbuffer og AMAT, og teori om høyere ytelse og parallelle maskiner.',
  'Mange oppgaver kommer i par: først svaret, så «Forklar hvordan du kom frem til …», som rettes for seg. Riktig fremgangsmåte gir poeng selv om tallet er feil.',
]

const lectureName = (l: Lecture) => (l.kind === 'gjest' ? l.title : `${l.code} ${l.title}`)

function lectureMd(l: Lecture, link: Link) {
  const ts = topicsOfLecture(l).flatMap((id) => getTopic(id) ?? [])
  return join(
    [l.date ? `Opptak fra ${fmtDate(l.date)} 2026.` : '', 'Opptakene ligger i Panopto og krever NTNU-innlogging, så innholdet i videoen finnes ikke som tekst her.', 'På siden kan spilleren gjøres større eller mindre ved å dra i håndtakene på sidene av den. Den fester seg til normal størrelse, «Passer skjermen» og full bredde, og «Kinomodus» under spilleren gjør den så stor som skjermhøyden tillater. Bredden huskes. Opptaket merkes som sett av seg selv når det meste er spilt av, og en stripe under spilleren viser hvilke deler som er sett. Knappen «Merk som sett» overstyrer.'].filter(Boolean).join(' '),
    section('Opptak', bullets(l.videos.map((v, i) => `${partName(l, i + 1) || 'Opptak'}${v.duration ? ` (${v.duration})` : ''}: ${panoptoViewer(v.panopto)}`))),
    ts.length ? section('Temaer', bullets(ts.map((t) => `${topicLink(t, link)}: ${t.short}`))) : '',
  )
}

/** Svarfelt i tabell som markdown-tabell med fasiten i cellene. */
function fieldsTable(fields: AnswerField[]) {
  if (!fields.every((f) => f.row)) return null
  const { rows, cols, cell } = fieldGrid(fields)
  return [`| | ${cols.join(' | ')} |`, `|---|${cols.map(() => '---').join('|')}|`, ...rows.map((r) => `| ${r} | ${cols.map((c) => cell(r, c)?.answer ?? '').join(' | ')} |`)].join('\n')
}

function problemMd(p: Problem) {
  return join(
    `### Oppgave ${p.id}${p.points != null ? ` (${p.points} p)` : ''}`,
    p.outOfScope ? `*Utenfor dagens pensum: ${p.outOfScope}*` : '',
    p.q,
    p.choices ? p.choices.map((c, i) => `${String.fromCharCode(97 + i)}) ${c.text}`).join('\n') : '',
    p.fields ? `**Svarfelt:** ${fieldsTable(p.fields) ? 'tabellen under, ett felt per celle' : p.fields.map((f) => f.label).join(', ')}` : '',
    join('**Fasit:**', p.fields ? (fieldsTable(p.fields) ?? bullets(p.fields.map((f) => `${f.label} = ${f.answer}`))) : '', p.answer ?? ''),
    p.explain ? `**Fremgangsmåte:**\n\n${p.explain}` : '',
  )
}

function examMd(e: Exam) {
  return join(
    `${relevanceInfo[e.relevance].name}. ${e.about}${examPoints(e) ? ` Totalt ${examPoints(e)} poeng.` : ''}`,
    `PDF-ene ligger i Canvas (krever innlogging): [oppgaver](${e.links.questions}), [sensorveiledning](${e.links.solution})${e.links.attachment ? `, [vedlegg](${e.links.attachment})` : ''}.`,
    ...e.sections.map((s) => join(`## Oppgave ${s.num}: ${s.title}`, s.context ?? '', ...s.problems.map(problemMd), s.assumptions ? `### ${s.assumptions.id}: felt for antagelser (0 p)\n\n${s.assumptions.q} Frivillig, ingen fasit.` : '')),
  )
}

function topicMd(t: Topic, link: Link) {
  const refs = problemsOfTopic(t.id)
  return join(
    t.short,
    t.id === '3'
      ? 'Siden har en interaktiv datasti (P&H figur 4.21, egen tegning) for add, sub, and, or, lw, sw og beq. «Utforsk» viser hvilke ledninger og verdier en instruksjon bruker, trinn for trinn gjennom IF, ID, EX, MEM og WB. «Sett kontrollordet» lar studenten sette RegWrite, ALUSrc, MemRead, MemWrite, MemtoReg, Branch, PCSrc og ALUOp til 0, 1 eller X, viser hva kontrollordet gjør, og retter med eksamensregelen (+0,5 for riktig, −0,25 for feil, X der det er mulig). «Finn instruksjonen» går motsatt vei. Kontrollordene står i tabellen under «Datasti og kontrollord».'
      : '',
    section('Læringsutbytte', t.goals.map((g) => `### ${g.id} ${g.title}\n\n${bullets(g.items)}`).join('\n\n')),
    t.notes,
    section('Formler', t.formulas.map((f) => `${f.name}:\n\n$$${f.tex}$$`).join('\n\n')),
    section('Fallgruver', bullets(t.pitfalls)),
    section('Kontrollspørsmål', t.questions.map((q, i) => `### ${i + 1}. ${q.q}\n\n${q.a}`).join('\n\n')),
    section(
      'Eksamensoppgaver i temaet',
      bullets(
        exams.flatMap((e) => {
          const ids = refs.filter((r) => r.exam === e).map((r) => r.problem.id)
          return ids.length ? [`${examLink(e, link)}: ${ids.join(', ')}`] : []
        }),
      ),
    ),
    section(
      'Kilder',
      bullets([
        `Pensum: ${t.chapters.join(', ')}`,
        `Forelesninger: ${t.lectures.join(', ')}`,
        `Øvinger: ${t.exercises.join(', ')}`,
        `Oppgaver i boka: ${t.bookProblems.join(', ')}`,
      ]),
    ),
  )
}

export const context = defineContext({
  title: 'TDT4160 Datamaskiner – eksamensøving',
  about: 'Eksamensøving i TDT4160 Datamaskiner (NTNU) fra Mattepils: prioriterte oppgavetyper, alle eksamenene fra 2021 med fasit, temaene T1–T7 og drill.',
  instructions: [
    'Svar på norsk, bokmål, og bruk emnets fagord (samlebånd, hurtigbuffer, datasti, kontrollsignal, flyttall).',
    'Vis utregninger steg for steg, slik «forklar hvordan du kom frem til»-oppgavene krever.',
    'Bruk RISC-V-konvensjonene fra RISC-V Reference Card og Patterson & Hennessy, RISC-V-utgaven.',
    'Spør før du viser fasiten hvis studenten vil prøve selv først.',
  ],
  pages: [
    {
      path: '/',
      title: 'Prioritert: hva du bør gjøre først',
      summary: 'Oppgavetypene rangert etter hvor ofte og hvor tungt de kommer på eksamen, med fremgangsmåte og feller.',
      render: (_, { link }) =>
        join(
          section('Om eksamen', bullets(about)),
          ...([1, 2, 3, 4] as Tier[]).map((tier) =>
            section(
              `Nivå ${tier}: ${tierInfo[tier].name}`,
              join(
                tierInfo[tier].blurb,
                ...taskTypes
                  .filter((t) => t.tier === tier)
                  .map((t) =>
                    join(
                      `### ${t.title}`,
                      `${t.task} (${t.tags.join(', ')}). Tema: ${link(`T${t.topic}`, `/tema/${t.topic}`)}.`,
                      t.why,
                      `Fremgangsmåte:\n\n${t.method.map((m, i) => `${i + 1}. ${m.replace(/\n+/g, '\n   ')}`).join('\n')}`,
                      t.traps.length ? `Feller:\n\n${bullets(t.traps)}` : '',
                      `På eksamen: ${
                        occurrences(t)
                          .map((r) => link(`${r.exam.id.toUpperCase()} ${r.problem.id}`, `/eksamen/${r.exam.id}`))
                          .join(', ') || 'ingen registrert'
                      }`,
                    ),
                  ),
              ),
            ),
          ),
        ),
    },
    {
      path: '/eksamen',
      title: 'Eksamener',
      summary: 'Alle eksamenene fra 2021, gruppert etter hvor relevante de er.',
      render: (_, { link }) =>
        join(
          ...([1, 2, 3] as const).map((r) =>
            section(
              relevanceInfo[r].name,
              join(
                relevanceInfo[r].blurb,
                bullets(exams.filter((e) => e.relevance === r).map((e) => `${examLink(e, link)}: ${e.about}`)),
              ),
            ),
          ),
        ),
    },
    {
      path: '/eksamen/$id',
      title: 'Eksamen',
      summary: 'Hele eksamenssettet med figurene som tekst, fasit og fremgangsmåte.',
      label: ({ id }) => {
        const e = getExam(id)
        return e ? `${e.id.toUpperCase()} ${e.title}` : id
      },
      list: () => exams.map((e) => ({ id: e.id })),
      render: ({ id }) => {
        const e = getExam(id)
        return e ? examMd(e) : null
      },
    },
    {
      path: '/tema',
      title: 'Temaer',
      summary: 'Temaene T1–T7 etter læringsutbyttet i emnet.',
      render: (_, { link }) => bullets(topics.map((t) => `${topicLink(t, link)}: ${t.short}`)),
    },
    {
      path: '/tema/$id',
      title: 'Tema',
      summary: 'Notater, formler, fallgruver, kontrollspørsmål med svar og eksamensoppgavene i temaet.',
      label: ({ id }) => {
        const t = getTopic(id)
        return t ? `T${t.id} ${t.title}` : id
      },
      list: () => topics.map((t) => ({ id: t.id })),
      render: ({ id }, { link }) => {
        const t = getTopic(id)
        return t ? topicMd(t, link) : null
      },
    },
    {
      path: '/video',
      title: 'Video',
      summary: 'Forelesningsopptakene i Panopto, med temaene hver forelesning hører til.',
      render: (_, { link }) =>
        join(
          'Opptakene krever NTNU-innlogging i Panopto. Hver forelesning er normalt to timer (to videoer).',
          'Siden viser hvor mange opptak studenten har sett, hvilket som sist ble åpnet og det neste usette. Hvert opptak kan krysses av i lista. Et opptak blir også merket som sett av seg selv når avspilte deler dekker det meste av det. Hopping til slutten teller ikke, og et valg studenten gjør selv, overstyres aldri. Dette lagres i nettleseren.',
          ...lectureKinds.map((g) =>
            section(
              g.name,
              join(
                g.about,
                bullets(
                  lectures
                    .filter((l) => groupOf(l) === g.kind)
                    .map((l) => `${link(lectureName(l), `/video/${l.id}`)}${l.date ? ` (${fmtDate(l.date)})` : ''}${topicsOfLecture(l).length ? `: ${topicsOfLecture(l).map((t) => `T${t}`).join(', ')}` : ''}`),
                ),
              ),
            ),
          ),
        ),
    },
    {
      path: '/video/$id',
      title: 'Forelesning',
      summary: 'Ett forelesningsopptak: lenker til Panopto og temaene forelesningen hører til.',
      label: ({ id }) => {
        const l = getLecture(id)
        return l ? lectureName(l) : id
      },
      list: () => lectures.map((l) => ({ id: l.id })),
      render: ({ id }, { link }) => {
        const l = getLecture(id)
        return l ? lectureMd(l, link) : null
      },
    },
    {
      path: '/datasti',
      title: 'Datasti',
      summary: 'Enkeltsykelprosessoren i P&H figur 4.21 som interaktivt diagram, med øving på kontrollordet.',
      render: (_, { link }) =>
        join(
          'Interaktiv datasti for add, sub, and, or, lw, sw og beq (egen tegning av P&H figur 4.21). Tre moduser, valgt med ?modus=:',
          bullets([
            '«Utforsk» (standard): velg en instruksjon og se hvilke ledninger, verdier og kontrollsignaler den bruker, trinn for trinn gjennom IF, ID, EX, MEM og WB. Maskinkoden vises delt i felt.',
            '«Sett kontrollordet» (?modus=kontroll): sett RegWrite, ALUSrc, MemRead, MemWrite, MemtoReg, Branch, PCSrc, ALUOp1 og ALUOp0 til 0, 1 eller X for en tilfeldig instruksjon. Diagrammet viser hva kontrollordet gjør, og rettingen bruker eksamensregelen (+0,5 riktig, −0,25 feil, X der det er mulig).',
            '«Finn instruksjonen» (?modus=baklengs): gitt et kontrollord, velg R-type, lw, sw eller beq.',
          ]),
          section(
            'Kontrollordene',
            '| Klasse | RegWrite | ALUSrc | MemRead | MemWrite | MemtoReg | Branch | ALUOp |\n|---|---|---|---|---|---|---|---|\n| R (add, sub, and, or) | 1 | 0 | 0 | 0 | 0 | 0 | 10 |\n| lw | 1 | 1 | 1 | 0 | 1 | 0 | 00 |\n| sw | 0 | 1 | 0 | 1 | X | 0 | 00 |\n| beq | 0 | 0 | 0 | 0 | X | 1 | 01 |\n\nPCSrc = Branch AND Zero: 1 bare for beq når registerverdiene er like.',
          ),
          `Notatene om datastien står på ${link('T3 Enkeltsykelprosessor', '/tema/3')}.`,
        ),
    },
    {
      path: '/ov',
      title: 'Øv',
      summary: 'Tilfeldige eksamensoppgaver, flashkort og drill som lager nye oppgaver.',
      render: (_, { link }) =>
        join(
          'Siden har tre moduser. Oppgavene og kortene velges tilfeldig, oftest blant dem studenten har vurdert som «kan ikke» eller «usikker».',
          bullets([
            `Eksamensoppgaver: én oppgave om gangen fra eksamenene, kan filtreres på oppgavetype og tema. Oppgavene står på ${link('eksamenssidene', '/eksamen')}.`,
            `Flashkort: ett kort om gangen, laget av innholdet på de andre sidene. Foran står et spørsmål eller en oppgave, bak står svaret. Bunkene: ${decks.map((d) => `${d.name} (${deckCount(d.id)} kort): ${d.about}`).join(' ')} Kildene er ${link('temaene', '/tema')}, ${link('formelarket', '/formelark')} og ${link('forsiden', '/')}. Vurderingen av kontrollspørsmål deles med temasidene.`,
            `Drill: nye, tilfeldige oppgaver med fasit og fremgangsmåte: ${Object.values(drills)
              .map((d) => `${d.title} (${d.blurb})`)
              .join('; ')}.`,
          ]),
          'Hvis studenten limer inn en drill-oppgave: regn den selv steg for steg, og sjekk svaret deres.',
        ),
    },
    {
      path: '/flashkort',
      title: 'Flashkort',
      summary: 'Flyttet: flashkortene er en modus på Øv-siden.',
      render: (_, { link }) => `Flashkortene ligger nå på ${link('Øv-siden', '/ov')}, under modusen Flashkort. Adressen /flashkort sender dit.`,
    },
    {
      path: '/formelark',
      title: 'Formelark',
      summary: 'RISC-V Reference Card slik det ligger ved eksamen, og det man må kunne selv: opcodes, kontrollsignaler, tall og formlene fra alle temaene.',
      render: () =>
        join(
          'På eksamen får man RISC-V Reference Card og en engelsk-norsk ordliste. Egne formelark er ikke tillatt. Siden er derfor delt i to.',
          section(
            'Får du på eksamen (RISC-V Reference Card)',
            join('Kortet ligger ved oppgavesettet. Her er det skrevet av, med kortets engelske tekst.', refcardMarkdown()),
          ),
          section(
            'Ikke lov på eksamen: må kunne selv',
            join(
              ...sheet.map((s) => `### ${s.title}\n\n${s.body.trim()}`),
              ...topics.filter((t) => t.formulas.length).map((t) => `### T${t.id} ${t.title}\n\n${t.formulas.map((f) => `${f.name}:\n\n$$${f.tex}$$`).join('\n\n')}`),
            ),
          ),
        ),
    },
    {
      path: '/riscv',
      title: 'RISC-V',
      summary: 'Kjør assemblerkode, se konsollutskrift og inspiser registrene.',
      render: (_, { link }) =>
        join(
          'Lim inn RISC-V-assemblerkode og trykk «Kjør» eller Ctrl/⌘ + Enter. Koden lagres og kjøres lokalt i nettleseren. Siden viser konsollutskrift, sluttkode ved exit, antall steg og registerverdier.',
          `Simulatoren støtter RV32I og M, med pseudoinstruksjoner som li, la, mv, call, ret og bnez. Den støtter .text, .data, .bss, .string, .asciz, .byte, .half, .word, .zero, .align og .equ. Se også ${link('formelarket', '/formelark')}.`,
          'Ripes-ecalls bruker a7 til nummeret og a0 til argumentet. 1 skriver heltall, 4 skriver en nullterminert UTF-8-streng, 11 skriver et tegn, 34–36 skriver hex, binært og heltall uten fortegn. 10 avslutter med kode 0, 93 avslutter med a0 som kode, og 214 leser eller flytter slutten på heapen.',
          section('Eksempel', `\`\`\`asm\n${riscvExample.trimEnd()}\n\`\`\``),
        ),
    },
    {
      path: '/notater',
      title: 'Notater',
      summary: 'Studentens egne notatsider med tekst, bilder og formler.',
      render: () =>
        'Notatsidene lagres i nettleseren. Be studenten kopiere teksten fra en side og lime den inn. Sidene kan inneholde overskrifter, lister, tabeller, bilder og formler ($…$ i teksten eller blokken «Formel»).',
    },
    {
      path: '/notater/$id',
      title: 'Notatside',
      summary: 'Én av studentens egne notatsider. Innholdet ligger i nettleseren.',
      list: () => [],
      render: () =>
        'En side studenten har skrevet selv. Be studenten kopiere teksten fra siden og lime den inn. Formler i teksten står som $…$.',
    },
  ],
})

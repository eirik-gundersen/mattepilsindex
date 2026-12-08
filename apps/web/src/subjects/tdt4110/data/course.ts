// Fakta om eksamen fra Canvas («Informasjon om eksamen» og «Tidligere eksamensoppgaver», høsten 2026).
import { REPO } from './exams'

export const CANVAS = 'https://ntnu.instructure.com/courses/24535'

export const examFacts = [
  { title: 'Inspera, skoleeksamen', text: 'Egen PC med Safe Exam Browser. Ta testeksamenen på forhånd.' },
  { title: 'Ingen kjøring av kode', text: 'Høsten 2026 kan du ikke kjøre koden. Du må lese og skrive den for hånd.' },
  { title: 'Hjelpemiddel D', text: 'Enkel kalkulator, funksjonsarket, operatorpresedens og dokumentasjonen til Python, numpy og matplotlib.' },
  { title: 'To eksamener samme dag', text: 'Studentene er delt i to puljer. Sjekk Studentweb for tid og sted.' },
]

export const examResources: { title: string; url?: string; note?: string }[] = [
  { title: 'Nyttige funksjoner (formelarket)', url: `${CANVAS}/files/820319`, note: 'Canvas' },
  { title: 'Useful functions and methods', url: `${REPO}/blob/main/Useful_functions_and_methods.pdf`, note: 'eldre engelsk versjon, åpen' },
  { title: 'Operatorpresedens', url: `${CANVAS}/files/820323`, note: 'Canvas' },
  { title: 'Python-dokumentasjonen', url: 'https://eksamensvedlegg.it.ntnu.no/Felles/python.3107/' },
  { title: 'Numpy-dokumentasjonen', url: 'https://eksamensvedlegg.it.ntnu.no/Felles/numpy.124/' },
  { title: 'Matplotlib-dokumentasjonen', url: 'https://eksamensvedlegg.it.ntnu.no/Felles/matplotlib.360/' },
  { title: 'Enkel kalkulator', note: 'hjelpemiddelkode D' },
]

/** Det som ikke er pensum lenger, ifølge «Tidligere eksamensoppgaver» på Canvas. */
export const notInSyllabus = [
  'Teori: binær representasjon av lyd og bilder, nettverk, IP, TCP, HTTP, DNS, sikkerhet og kryptografi (25 % av eksamen til og med 2021).',
  'Rekursjon (funksjoner som kaller seg selv).',
]

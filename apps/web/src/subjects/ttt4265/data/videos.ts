// Videomodulene i emnet. `panopto` er id-en i lenken (id=…). De fleste krever NTNU-innlogging i Panopto.
import type { Area } from './types'

export type VideoModule = { id: string; title: string; area: Area; canvas: string }
export type Video = { id: string; module: string; title: string; panopto?: string }

export const videoModules: VideoModule[] = [
  { id: 't1', title: 'T1 Transistorforsterkere', area: 'transistor', canvas: 'https://ntnu.instructure.com/courses/24128/pages/videomodul-t1-transistorforsterkere' },
  { id: 't2', title: 'T2 Transistorbaserte system', area: 'transistor', canvas: 'https://ntnu.instructure.com/courses/24128/pages/videomodul-t2-transistorbaserte-system' },
  { id: 't3', title: 'T3 Meir om transistorforsterkarar', area: 'transistor', canvas: 'https://ntnu.instructure.com/courses/24128/pages/videomodul-t3-meir-om-transistorforsterkarar' },
  { id: 't4', title: 'T4 Differensialforsterkar og opamp', area: 'transistor', canvas: 'https://ntnu.instructure.com/courses/24128/pages/videomodul-t4' },
  { id: 't5', title: 'T5 Differensialforsterker med aktiv last', area: 'transistor', canvas: 'https://ntnu.instructure.com/courses/24128/pages/videomodul-t5-differensialforsterker-med-aktiv-last' },
  { id: 'ks1', title: 'KS1 Systemfunksjon og sprangrespons', area: 'system', canvas: 'https://ntnu.instructure.com/courses/24128/pages/videomodul-ks1' },
  { id: 'ks2', title: 'KS2 2. ordens system og impulsrespons', area: 'system', canvas: 'https://ntnu.instructure.com/courses/24128/pages/videomodul-ks2' },
  { id: 'f2', title: 'F2 Spektrum til ikke-periodiske signal', area: 'filter', canvas: 'https://ntnu.instructure.com/courses/24128/pages/videomodul-f2' },
  { id: 'ks3', title: 'KS3 Lavpassfilterdesign', area: 'filter', canvas: 'https://ntnu.instructure.com/courses/24128/pages/videomodul-ks3' },
  { id: 'd1', title: 'D1 Digitalteknikk', area: 'digital', canvas: 'https://ntnu.instructure.com/courses/24128/pages/videomodul-d1-digitalteknikk' },
]

export const videos: Video[] = [
  { id: 't1-1', module: 't1', title: 'Avhengige kilder', panopto: '87dcb6fb-f8e1-4279-b9b0-acd900e6907c' },
  { id: 't1-2', module: 't1', title: 'Transistorkarakteristikk', panopto: '6d593173-e99e-493d-9621-acd900ead7c3' },
  { id: 't1-3', module: 't1', title: 'En enkel transistorkrets', panopto: '1abf7257-5a5e-42ca-be41-acd900eac066' },
  { id: 't1-4', module: 't1', title: 'Mer om den enkle transistorkretsen', panopto: '7b98b8fa-955a-45cc-94b0-acd900eace45' },
  { id: 't1-5', module: 't1', title: '"En slags" forsterker', panopto: 'a5b02303-7461-4378-9b5d-acd900eab866' },
  { id: 't1-6', module: 't1', title: 'En bedre forsterker', panopto: '2111a50c-8be7-4f07-9618-acd900eaabcd' },
  { id: 't1-7', module: 't1', title: 'Et lurt triks', panopto: '972e5fd6-2d22-4ad2-a21a-acd900eaa690' },
  { id: 't1-8', module: 't1', title: 'Transistoren sitt arbeidspunkt', panopto: '2ae58548-2d8a-4959-88f3-acd900ea9b79' },
  { id: 't1-9', module: 't1', title: 'Regning på transistorkrets', panopto: '6d2a7865-5d55-4c34-b069-acd900ea901c' },
  { id: 't1-10', module: 't1', title: 'Regning på transistorkrets', panopto: '028e9abe-8493-4520-90b1-acd900ea90b2' },
  { id: 't1-11', module: 't1', title: 'Litt om "store" kondensatorer', panopto: 'f89f15e8-beca-4e67-83e7-acd900ea9047' },
  { id: 't1-12', module: 't1', title: 'En siste modifikasjon', panopto: '0c06cfe7-b1a8-4a79-99b3-acd900ea908e' },
  { id: 't2-1', module: 't2', title: 'Innleiing', panopto: '7f09e0a6-7591-42ba-92f9-ad8c012a2e85' },
  { id: 't2-2', module: 't2', title: 'PN-overgangar', panopto: 'cf684358-c394-4bbc-aa26-ad8c012a6ace' },
  { id: 't2-3', module: 't2', title: 'Bipolar NPN-transistor', panopto: 'd9c2dfdd-c646-4dc9-a618-ad8c012ae206' },
  { id: 't2-4', module: 't2', title: 'Oppførselsmodell for NPN-transistor', panopto: 'e46eec17-ecb3-41db-8976-ad8c012ae410' },
  { id: 't2-5', module: 't2', title: 'Ein spenningsforsterkar', panopto: '83ee2f76-94b7-45bd-b56c-ad8c012b3569' },
  { id: 't2-6', module: 't2', title: 'Arbeispunkt og variasjonar', panopto: 'd42ba5a2-aba1-46ba-9a10-ad8c012b396c' },
  { id: 't2-7', module: 't2', title: 'Ein småsignalmodell', panopto: '89205ce2-7f91-4e70-a564-ad8c012b3e0f' },
  { id: 't3-1', module: 't3', title: 'Arbeidspunkt og karakteristikkar', panopto: '55016488-fa60-4e48-ba3a-ad93014ca892' },
  { id: 't3-2', module: 't3', title: 'Kritisk blikk på ein forsterkar', panopto: 'cdbf123b-b99a-4a93-ad4e-ad93014ca558' },
  { id: 't3-3', module: 't3', title: 'Forbetra konstruksjonar', panopto: '55c1ffd5-7675-40e1-8014-ad93014ca292' },
  { id: 't4-1', module: 't4', title: 'Differensialforsterkar', panopto: 'ca3ce4cf-86c2-42a0-960d-af3100bb5390' },
  { id: 't4-2', module: 't4', title: 'Sourcefølgar', panopto: 'c4f33319-e99b-48d7-be0f-af3100bb5308' },
  { id: 't4-3', module: 't4', title: 'Op amp', panopto: 'f53e1661-3433-44db-aa45-af3100bb5338' },
  { id: 't4-4', module: 't4', title: 'Differensialforsterker småsignal', panopto: 'fbe750f3-d9d8-445c-a1e6-af3100bb5368' },
  { id: 't5-1', module: 't5', title: 'Begrensninger i differensialforsterkeren', panopto: '97f6071f-1312-422e-9c3a-af33012c12e8' },
  { id: 't5-2', module: 't5', title: 'Aktiv last prinsipp', panopto: '6c6a8847-c63b-48b3-96f5-af33012c1530' },
  { id: 't5-3', module: 't5', title: 'Aktiv last praksis', panopto: '2d7833c3-3e5b-4cc9-afef-af33012c168b' },
  { id: 'ks1-1', module: 'ks1', title: 'Generell responsanalyse', panopto: '2e879827-ef5f-44b0-ac09-adaa00b152d2' },
  { id: 'ks1-2', module: 'ks1', title: 'Impedansar i s-planet', panopto: 'ad074ee0-f4d4-4c18-b569-af070126f7b8' },
  { id: 'ks1-3', module: 'ks1', title: 'Systemfunksjon og sprangrespons', panopto: 'd66ddd56-4e5c-4c18-84ed-af070126f78d' },
  { id: 'ks1-4', module: 'ks1', title: 'Eit litt meir komplisert eksempel', panopto: 'e90208eb-63bd-48e6-b465-af070126f7e3' },
  { id: 'ks1-5', module: 'ks1', title: 'Komplekse røter', panopto: 'dd98d9ac-9234-40a5-bba0-adaa00b17545' },
  { id: 'ks2-1', module: 'ks2', title: 'Sprangrespons orden 2', panopto: 'ce1247b9-d19b-4f0e-8b2f-af07012b84eb' },
  { id: 'ks2-2', module: 'ks2', title: 'Drøfting av sprangrespons', panopto: '5b3f3d07-abcc-4475-b349-af07012b854f' },
  { id: 'ks2-3', module: 'ks2', title: 'Frekvensrespons og systemfunksjon', panopto: 'ce627229-d5ad-495b-99b9-af07012b857f' },
  { id: 'ks2-4', module: 'ks2', title: 'Systemfunksjon på faktorisert form', panopto: '0aac7609-f621-452b-b5d3-af07012b8524' },
  { id: 'ks2-5', module: 'ks2', title: 'Frekvensrespons for 2. ordens system', panopto: '1e133a64-51dc-4430-b5f0-adb300be8cc7' },
  { id: 'ks2-6', module: 'ks2', title: 'Flere 2. ordens system', panopto: '6b6d0eb8-eed7-4652-815a-adb300be8cbb' },
  { id: 'ks2-7', module: 'ks2', title: 'Impulsrespons', panopto: '59a6eef3-4e1b-4f4e-b9f0-adb300c03358' },
  { id: 'ks2-8', module: 'ks2', title: 'Impulsrespons til 2. ordens system', panopto: '32ed3e9a-ada4-494f-b01d-adb300c036d5' },
  { id: 'f2-1', module: 'f2', title: 'Lineære, tidsinvariante system', panopto: '2216692a-164b-454c-83de-adbf00b19523' },
  { id: 'f2-2', module: 'f2', title: 'Deltafunksjoner, impulsrespons og konvolusjon', panopto: 'bfa23c7c-7642-49e0-b7b2-adbf00118a6f' },
  { id: 'f2-3', module: 'f2', title: 'Kausalitet', panopto: '47ac5952-09ab-4cc9-882a-adbf00b1952a' },
  { id: 'f2-4', module: 'f2', title: 'Fouriertransformen', panopto: 'a162cb31-d04f-494d-83da-adbf00118a73' },
  { id: 'f2-5', module: 'f2', title: 'Filtrering av ikke-periodiske signal', panopto: 'b2844fe1-e9dd-449e-ab0e-adbf00167648' },
  { id: 'ks3-1', module: 'ks3', title: 'System av høyere orden', panopto: 'a1a935d3-56b7-400b-ae21-adb70168579a' },
  { id: 'ks3-2', module: 'ks3', title: 'Design uten spoler', panopto: 'a92e5510-20a5-438f-83d7-adb701685781' },
  { id: 'ks3-3', module: 'ks3', title: 'Butterworth lavpassfilter', panopto: 'de00eda3-10d5-4e54-bfbd-adb701685785' },
  { id: 'ks3-4', module: 'ks3', title: 'Et konkret filterdesigneksempel', panopto: '166ee5a3-413d-481c-8b81-adb70168577d' },
  { id: 'd1-1', module: 'd1', title: 'Skiftregistere', panopto: '9072926c-6894-47d1-8d12-af4600fa8ad2' },
  { id: 'd1-2', module: 'd1', title: 'Tilstandsmaskiner', panopto: '890786e5-4150-4770-b7bc-af46016ff53a' },
]

export function getVideo(id: string) {
  return videos.find((v) => v.id === id)
}

export function getVideoModule(id: string) {
  return videoModules.find((m) => m.id === id)
}

export const panoptoEmbed = (id: string, start?: number) =>
  `https://ntnu.cloud.panopto.eu/Panopto/Pages/Embed.aspx?id=${id}&autoplay=${start === undefined ? 'false' : 'true'}&offerviewer=true&showtitle=false&showbrand=false&captions=false&interactivity=all${start === undefined ? '' : `&start=${start}`}`

export const panoptoViewer = (id: string) => `https://ntnu.cloud.panopto.eu/Panopto/Pages/Viewer.aspx?id=${id}`

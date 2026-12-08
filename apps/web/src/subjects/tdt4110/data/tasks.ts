// «Skriv en funksjon»: egne oppgaver i samme form som de siste oppgavene på eksamen (ca. 6 p hver).
// Testene kjøres i nettleseren med Pyodide (lib/python.ts). Løsningsforslagene er sjekket mot testene med Python.
import { md, type CodeTask } from './types'

export const tasks: CodeTask[] = [
  {
    id: 'dommerpoeng',
    title: 'Dommerpoeng',
    topics: ['sekvenser', 'funksjoner'],
    q: md`Fem dommere gir poeng. Høyeste og laveste poeng strykes, og resten summeres.

Lag funksjonen \`poeng(liste)\` som tar inn en liste med fem tall og returnerer summen av de tre midterste. Lista som sendes inn, skal ikke endres.

\`\`\`
>>> poeng([3, 1, 2, 2, 0])
5
>>> poeng([5, 5, 5, 5, 5])
15
\`\`\``,
    start: 'def poeng(liste):\n    ',
    tests: [
      'assert poeng([3, 1, 2, 2, 0]) == 5, "poeng([3, 1, 2, 2, 0]) skal gi 5"',
      'assert poeng([5, 5, 5, 5, 5]) == 15, "poeng([5, 5, 5, 5, 5]) skal gi 15"',
      'assert poeng([-5, 4, 0, -1, 2]) == 1, "poeng([-5, 4, 0, -1, 2]) skal gi 1"',
      'l = [9, 1, 5, 3, 7]\npoeng(l)\nassert l == [9, 1, 5, 3, 7], "lista som sendes inn, skal ikke endres"',
    ],
    solution: 'def poeng(liste):\n    return sum(liste) - max(liste) - min(liste)',
    tips: md`\`sum - max - min\` er kortest. \`sorted(liste)[1:4]\` virker også. \`liste.sort()\` eller \`remove\` endrer lista som ble sendt inn.`,
  },
  {
    id: 'snitt-over',
    title: 'Over gjennomsnittet',
    topics: ['lokker', 'sekvenser'],
    q: md`Lag funksjonen \`over_snitt(tall)\` som tar inn en ikke-tom liste med tall og returnerer en ny liste med tallene som er strengt større enn gjennomsnittet, i samme rekkefølge.

\`\`\`
>>> over_snitt([1, 2, 3, 4, 10])
[10]
>>> over_snitt([4, 4, 4])
[]
\`\`\``,
    start: 'def over_snitt(tall):\n    ',
    tests: [
      'assert over_snitt([1, 2, 3, 4, 10]) == [10], "over_snitt([1, 2, 3, 4, 10]) skal gi [10]"',
      'assert over_snitt([4, 4, 4]) == [], "over_snitt([4, 4, 4]) skal gi []"',
      'assert over_snitt([5, 1, 6, 2]) == [5, 6], "over_snitt([5, 1, 6, 2]) skal gi [5, 6]"',
      'assert over_snitt([-1.5, 0.5]) == [0.5], "over_snitt([-1.5, 0.5]) skal gi [0.5]"',
    ],
    solution: 'def over_snitt(tall):\n    snitt = sum(tall) / len(tall)\n    return [x for x in tall if x > snitt]',
  },
  {
    id: 'ordtelling',
    title: 'Ordtelling',
    topics: ['hashede', 'sekvenser'],
    q: md`Lag funksjonen \`tell_ord(tekst)\` som returnerer en dict med hvert ord i teksten som nøkkel og antall forekomster som verdi. Store og små bokstaver regnes som like, og ordene skilles med mellomrom.

\`\`\`
>>> tell_ord('Hei hei du')
{'hei': 2, 'du': 1}
\`\`\``,
    start: 'def tell_ord(tekst):\n    ',
    tests: [
      'assert tell_ord("Hei hei du") == {"hei": 2, "du": 1}, "tell_ord(\'Hei hei du\') skal gi {\'hei\': 2, \'du\': 1}"',
      'assert tell_ord("") == {}, "tom tekst skal gi {}"',
      'assert tell_ord("a  b A") == {"a": 2, "b": 1}, "flere mellomrom etter hverandre skal ikke gi tomme ord"',
    ],
    solution: 'def tell_ord(tekst):\n    antall = {}\n    for ord in tekst.lower().split():\n        antall[ord] = antall.get(ord, 0) + 1\n    return antall',
    tips: md`\`split()\` uten argument tar hånd om flere mellomrom. \`get(ord, 0)\` unngår \`KeyError\`.`,
  },
  {
    id: 'primtallsfaktorer',
    title: 'Primtallsfaktorer',
    topics: ['lokker', 'sekvenser'],
    q: md`Lag funksjonen \`faktorer(n)\` som tar inn et heltall \`n >= 2\` og returnerer en liste med tupler \`(primtall, potens)\`, sortert etter primtallet.

\`\`\`
>>> faktorer(60)
[(2, 2), (3, 1), (5, 1)]
>>> faktorer(13)
[(13, 1)]
\`\`\``,
    start: 'def faktorer(n):\n    ',
    tests: [
      'assert faktorer(2) == [(2, 1)], "faktorer(2) skal gi [(2, 1)]"',
      'assert faktorer(60) == [(2, 2), (3, 1), (5, 1)], "faktorer(60) skal gi [(2, 2), (3, 1), (5, 1)]"',
      'assert faktorer(10000) == [(2, 4), (5, 4)], "faktorer(10000) skal gi [(2, 4), (5, 4)]"',
      'assert faktorer(13) == [(13, 1)], "faktorer(13) skal gi [(13, 1)]"',
    ],
    solution: 'def faktorer(n):\n    liste = []\n    d = 2\n    while n > 1:\n        p = 0\n        while n % d == 0:\n            n //= d\n            p += 1\n        if p > 0:\n            liste.append((d, p))\n        d += 1\n    return liste',
    tips: 'To løkker: den ytre prøver divisorene, den indre deler så lenge det går opp. Bruk `//=` så `n` forblir et heltall.',
  },
  {
    id: 'fil-snitt',
    title: 'Snødybder fra fil',
    topics: ['io', 'unntak', 'hashede'],
    q: md`Fila har én måling per linje: stedsnavn og snødybde i cm, skilt med komma. Noen linjer er ødelagte (mangler komma eller har noe annet enn et tall).

\`\`\`
Tromsø,120
Oslo,15
Tromsø,80
Bergen,ukjent
\`\`\`

Lag funksjonen \`snitt_per_sted(filnavn)\` som returnerer en dict med gjennomsnittlig dybde (float) per sted. Ødelagte linjer hoppes over. Finnes ikke fila, returneres en tom dict.

\`\`\`
>>> snitt_per_sted('sno.txt')
{'Tromsø': 100.0, 'Oslo': 15.0}
\`\`\``,
    start: 'def snitt_per_sted(filnavn):\n    ',
    tests: [
      'with open("sno.txt", "w") as f:\n    f.write("Tromsø,120\\nOslo,15\\nTromsø,80\\nBergen,ukjent\\n")\nassert snitt_per_sted("sno.txt") == {"Tromsø": 100.0, "Oslo": 15.0}, "eksempelfila skal gi {\'Tromsø\': 100.0, \'Oslo\': 15.0}"',
      'with open("sno2.txt", "w") as f:\n    f.write("A,1\\nfeil linje\\n\\nA,2")\nassert snitt_per_sted("sno2.txt") == {"A": 1.5}, "linjer uten komma og tomme linjer skal hoppes over"',
      'assert snitt_per_sted("finnes_ikke.txt") == {}, "en fil som ikke finnes, skal gi {}"',
    ],
    solution: 'def snitt_per_sted(filnavn):\n    data = {}\n    try:\n        with open(filnavn) as f:\n            for linje in f:\n                try:\n                    sted, dybde = linje.strip().split(",")\n                    cm = float(dybde)\n                    data.setdefault(sted, []).append(cm)\n                except ValueError:\n                    pass\n    except FileNotFoundError:\n        return {}\n    return {sted: sum(v) / len(v) for sted, v in data.items()}',
    tips: md`Både feil antall deler ved utpakking og \`float('ukjent')\` gir \`ValueError\`, så én \`except ValueError\` dekker begge. Fang \`FileNotFoundError\` rundt \`open\`.`,
  },
  {
    id: 'rutenett-nabo',
    title: 'Naboer i rutenett',
    topics: ['sekvenser', 'lokker'],
    q: md`Et rutenett er en 2D-liste med 0 og 1. Lag funksjonen \`naboer(m, r, k)\` som returnerer hvor mange av de opptil fire naboene (opp, ned, venstre, høyre) til ruta i rad \`r\` og kolonne \`k\` som er 1. Ruter utenfor rutenettet teller ikke.

\`\`\`
>>> m = [[1, 1, 0],
...      [0, 1, 1],
...      [1, 0, 0]]
>>> naboer(m, 1, 1)
2
>>> naboer(m, 0, 0)
1
\`\`\``,
    start: 'def naboer(m, r, k):\n    ',
    tests: [
      'm = [[1, 1, 0], [0, 1, 1], [1, 0, 0]]\nassert naboer(m, 1, 1) == 2, "midten skal ha 2 naboer som er 1"',
      'm = [[1, 1, 0], [0, 1, 1], [1, 0, 0]]\nassert naboer(m, 0, 0) == 1, "hjørnet (0, 0) skal ha 1"',
      'm = [[1, 1, 0], [0, 1, 1], [1, 0, 0]]\nassert naboer(m, 2, 2) == 1, "hjørnet (2, 2) skal ha 1, og indeks -1 skal ikke telle"',
      'assert naboer([[1]], 0, 0) == 0, "en 1×1-rute har ingen naboer"',
    ],
    solution: 'def naboer(m, r, k):\n    n = 0\n    for dr, dk in [(-1, 0), (1, 0), (0, -1), (0, 1)]:\n        rr, kk = r + dr, k + dk\n        if 0 <= rr < len(m) and 0 <= kk < len(m[0]):\n            n += m[rr][kk]\n    return n',
    tips: md`Sjekk grensene før du indekserer. \`m[-1]\` gir ingen feil i Python, men den siste raden, og det er feil her.`,
  },
  {
    id: 'numpy-temperatur',
    title: 'Temperaturer med numpy',
    topics: ['numpy'],
    q: md`\`temp\` er et numpy-array med døgnets temperaturer. Lag funksjonen \`analyse(temp)\` som returnerer en tuppel med

1. antall målinger under 0,
2. gjennomsnittet av målingene over 0 (\`0.0\` hvis det ikke er noen),
3. indeksen til den høyeste temperaturen.

Ikke bruk løkker.

\`\`\`
>>> analyse(np.array([-2.0, 1.0, 3.0, -1.0, 5.0]))
(2, 3.0, 4)
\`\`\``,
    start: 'import numpy as np\n\ndef analyse(temp):\n    ',
    tests: [
      'import numpy as np\nassert analyse(np.array([-2.0, 1.0, 3.0, -1.0, 5.0])) == (2, 3.0, 4), "eksempelet skal gi (2, 3.0, 4)"',
      'import numpy as np\nassert analyse(np.array([-3.0, -1.0])) == (2, 0.0, 1), "ingen over 0 skal gi 0.0 som snitt"',
      'import numpy as np\nr = analyse(np.array([0.0, 2.0, 2.0]))\nassert r == (0, 2.0, 1), "0 er verken under eller over 0, og ved likt maks gjelder første indeks"',
    ],
    solution: 'import numpy as np\n\ndef analyse(temp):\n    under = int((temp < 0).sum())\n    over = temp[temp > 0]\n    snitt = float(over.mean()) if len(over) > 0 else 0.0\n    return (under, snitt, int(temp.argmax()))',
    tips: md`\`(temp < 0).sum()\` teller sanne verdier. \`temp[temp > 0]\` plukker ut. \`argmax()\` gir første indeks med høyeste verdi.`,
  },
  {
    id: 'passord',
    title: 'Gyldig passord',
    topics: ['sekvenser', 'if', 'lokker'],
    q: md`Et passord er gyldig hvis det

- er minst 8 tegn langt,
- har minst ett siffer,
- har minst én stor og én liten bokstav,
- ikke inneholder mellomrom.

Lag funksjonen \`gyldig(pw)\` som returnerer \`True\` eller \`False\`.

\`\`\`
>>> gyldig('Eksamen2026')
True
>>> gyldig('eksamen2026')
False
\`\`\``,
    start: 'def gyldig(pw):\n    ',
    tests: [
      'assert gyldig("Eksamen2026") is True, "\'Eksamen2026\' er gyldig"',
      'assert gyldig("eksamen2026") is False, "mangler stor bokstav"',
      'assert gyldig("Eks2026") is False, "for kort (7 tegn)"',
      'assert gyldig("Eksamen ITGK 1") is False, "har mellomrom"',
      'assert gyldig("EksamenITGK") is False, "mangler siffer"',
    ],
    solution: 'def gyldig(pw):\n    if len(pw) < 8 or " " in pw:\n        return False\n    siffer = stor = liten = False\n    for t in pw:\n        if t.isdigit():\n            siffer = True\n        elif t.isupper():\n            stor = True\n        elif t.islower():\n            liten = True\n    return siffer and stor and liten',
  },
  {
    id: 'felles',
    title: 'Felles og unike',
    topics: ['hashede'],
    q: md`Lag funksjonen \`sammenlign(a, b)\` som tar inn to lister og returnerer en tuppel med to sorterte lister: elementene som finnes i begge, og elementene som bare finnes i én av dem. Ingen duplikater.

\`\`\`
>>> sammenlign([3, 1, 2, 2], [2, 4, 3])
([2, 3], [1, 4])
\`\`\``,
    start: 'def sammenlign(a, b):\n    ',
    tests: [
      'assert sammenlign([3, 1, 2, 2], [2, 4, 3]) == ([2, 3], [1, 4]), "eksempelet skal gi ([2, 3], [1, 4])"',
      'assert sammenlign([], [1, 1]) == ([], [1]), "sammenlign([], [1, 1]) skal gi ([], [1])"',
      'assert sammenlign(["b", "a"], ["a", "b"]) == (["a", "b"], []), "like mengder skal gi ([\'a\', \'b\'], [])"',
    ],
    solution: 'def sammenlign(a, b):\n    a, b = set(a), set(b)\n    return (sorted(a & b), sorted(a ^ b))',
    tips: md`Gjør om til mengder. Snitt er \`&\`, og «bare i én» er \`(a - b) | (b - a)\` eller \`a ^ b\`.`,
  },
  {
    id: 'trapes',
    title: 'Numerisk integrasjon',
    topics: ['funksjoner', 'lokker'],
    q: md`Lag funksjonen \`trapes(f, a, b, n)\` som tar inn en funksjon \`f\` og regner ut integralet av \`f\` fra \`a\` til \`b\` med trapesmetoden og \`n\` like brede intervaller:

$h = (b - a) / n$, og summen er $h \cdot (f(a)/2 + f(a+h) + … + f(b-h) + f(b)/2)$.

\`\`\`
>>> trapes(lambda x: x ** 2, 0, 1, 2)
0.375
\`\`\``,
    start: 'def trapes(f, a, b, n):\n    ',
    tests: [
      'assert abs(trapes(lambda x: x ** 2, 0, 1, 2) - 0.375) < 1e-12, "trapes(x², 0, 1, 2) skal gi 0.375"',
      'assert abs(trapes(lambda x: 3, 0, 2, 5) - 6) < 1e-12, "en konstant 3 fra 0 til 2 skal gi 6"',
      'import math\nassert abs(trapes(math.sin, 0, math.pi, 1000) - 2) < 1e-5, "sin fra 0 til π med n = 1000 skal gi nesten 2"',
    ],
    solution: 'def trapes(f, a, b, n):\n    h = (b - a) / n\n    s = (f(a) + f(b)) / 2\n    for i in range(1, n):\n        s += f(a + i * h)\n    return h * s',
    tips: md`\`f\` er en funksjon: kall den med \`f(x)\`. Regn ut \`a + i * h\` i stedet for å legge til \`h\` hver runde, så avrundingsfeilen ikke hoper seg opp.`,
  },
]

export function getTask(id: string) {
  return tasks.find((t) => t.id === id)
}

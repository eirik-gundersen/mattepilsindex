// De 14 temaene i pensumlista på Canvas (TDT4110 høsten 2026), med notater, feller og «Hva skriver koden ut?».
// Både sidene og LLM-konteksten (../context.ts) leser herfra. Fasitene er sjekket ved å kjøre koden.
import { md, type Topic } from './types'

export const topics: Topic[] = [
  {
    id: 'uttrykk',
    num: 1,
    title: 'Uttrykk og operatorer',
    short: 'Aritmetikk, sammenligninger, logiske operatorer og rekkefølgen de regnes ut i.',
    refs: 'F uke 34, 36 · Ø1, Ø2 · ØF1, ØF2, ØF4',
    notes: md`## Aritmetikk
| Operator | Betyr | Eksempel |
|---|---|---|
| \`/\` | divisjon, alltid \`float\` | \`7 / 2\` → \`3.5\`, \`4 / 2\` → \`2.0\` |
| \`//\` | heltallsdivisjon, runder **ned** | \`7 // 2\` → \`3\`, \`-7 // 2\` → \`-4\` |
| \`%\` | rest, samme fortegn som høyre side | \`7 % 3\` → \`1\`, \`-7 % 3\` → \`2\` |
| \`**\` | potens, regnes fra høyre | \`2 ** 3 ** 2\` → \`512\` |

\`int\` og \`float\` sammen gir \`float\`: \`9 // 3.0\` → \`3.0\`.

## Sammenligning og logikk
- \`==\` sammenligner verdi, \`is\` sammenligner om det er samme objekt. Bruk \`is\` bare mot \`None\`.
- \`in\` / \`not in\` virker på strenger, lister, tupler, mengder og nøklene i en dict.
- \`and\` og \`or\` returnerer en av operandene, ikke nødvendigvis \`True\`/\`False\`: \`0 or 5\` → \`5\`, \`3 and 0\` → \`0\`. De stopper så snart svaret er klart (kortslutning).
- Sammenligninger kan kjedes: \`1 < x < 5\`.

## Presedens (høyest først)
\`**\` → fortegn \`-x\` → \`* / // %\` → \`+ -\` → sammenligninger og \`in\` → \`not\` → \`and\` → \`or\`

Merk \`-2 ** 2\` → \`-4\`, fordi \`**\` binder sterkere enn minus foran. Operatorpresedens-arket får du på eksamen.`,
    pitfalls: [
      '`/` gir alltid `float`, også når det går opp: `4 / 2` er `2.0`.',
      '`//` og `%` med negative tall runder mot minus uendelig, ikke mot null.',
      '`not 1` er `False`, og `True + 1` er `2`: `bool` er en undertype av `int`.',
      '`x == 1 or 2` er alltid sant. Skriv `x == 1 or x == 2` eller `x in (1, 2)`.',
    ],
    traces: [
      { id: 'div', code: 'print(7 / 2, 7 // 2, 7 % 2)\nprint(-7 // 2, -7 % 2)', out: '3.5 3 1\n-4 1', why: md`\`//\` runder ned (mot minus uendelig), så \`-7 // 2\` er \`-4\`. Resten blir da \`-7 - 2·(-4) = 1\`.` },
      { id: 'pot', code: 'print(2 ** 3 ** 2)\nprint(-2 ** 2)\nprint((-2) ** 2)', out: '512\n-4\n4', why: md`\`**\` regnes fra høyre: \`3 ** 2 = 9\`, så \`2 ** 9 = 512\`. \`**\` binder sterkere enn minus foran.` },
      { id: 'andor', code: 'print(0 or 5)\nprint(3 and 0)\nprint(not 1, True + 1)', out: '5\n0\nFalse 2', why: md`\`or\` gir den første sanne operanden, \`and\` den første usanne. \`True\` regnes som \`1\` i aritmetikk.` },
      { id: 'blandet', code: 'print(9 // 3.0)\nprint(10 / 5 * 2)\nprint(1 + 2 * 3 ** 2 % 5)', out: '3.0\n4.0\n4', why: md`Med en \`float\` blir svaret \`float\`. \`*\`, \`/\` og \`%\` regnes fra venstre: \`2 * 9 = 18\`, \`18 % 5 = 3\`, \`1 + 3 = 4\`.` },
    ],
  },
  {
    id: 'variable',
    num: 2,
    title: 'Variable og tilordning',
    short: 'Navn som peker på objekter, sammensatt tilordning og når to navn deler samme objekt.',
    refs: 'F uke 34, 37, 39 · Ø1 · ØF1, ØF4',
    notes: md`## Navn peker på objekter
\`x = [1, 2]\` lager en liste og lar navnet \`x\` peke på den. \`y = x\` lager **ingen** kopi: begge navnene peker på samme liste, og \`id(x) == id(y)\`.

- Endrer du lista gjennom ett navn (\`y.append(3)\`), ser du endringen gjennom det andre.
- Tilordner du på nytt (\`y = [9]\`), peker bare \`y\` et annet sted. \`x\` er uendret.
- Tall, strenger og tupler kan ikke endres, så der merker du aldri forskjellen.

## Sammensatt tilordning
\`x += 1\` er \`x = x + 1\`. Tilsvarende \`-=\`, \`*=\`, \`/=\`, \`//=\`, \`%=\`.

For lister endrer \`a += [3]\` lista der den er (som \`extend\`), mens \`a = a + [3]\` lager en ny liste.

## Flere på en gang
\`a, b = b, a\` bytter verdiene. Høyre side regnes ut helt før noe tilordnes.`,
    pitfalls: [
      '`b = a` for lister kopierer ikke. Bruk `a.copy()`, `a[:]` eller `list(a)`.',
      '`a += [x]` endrer lista andre navn også peker på; `a = a + [x]` gjør det ikke.',
      '`[[0] * 3] * 3` lager tre referanser til samme indre liste.',
    ],
    traces: [
      { id: 'alias', code: 'a = [1, 2]\nb = a\nb.append(3)\nprint(a)\nb = [9]\nprint(a, b)', out: '[1, 2, 3]\n[1, 2, 3] [9]', why: md`\`b = a\` gir to navn på samme liste, så \`append\` synes i \`a\`. \`b = [9]\` flytter bare \`b\`.` },
      { id: 'pluss-lik', code: 'a = [1]\nb = a\na += [2]\nprint(b)\na = a + [3]\nprint(b, a)', out: '[1, 2]\n[1, 2] [1, 2, 3]', why: md`\`+=\` endrer lista der den er. \`a + [3]\` lager en ny liste som bare \`a\` peker på.` },
      { id: 'bytt', code: 'x, y = 3, 5\nx, y = y, x + y\nprint(x, y)', out: '5 8', why: 'Høyre side regnes ut først med de gamle verdiene: `(5, 3 + 5)`.' },
      { id: 'tall', code: 'x = 10\ny = x\nx += 5\nprint(x, y)', out: '15 10', why: 'Tall kan ikke endres. `x += 5` lager et nytt tall og flytter `x`; `y` peker fortsatt på 10.' },
    ],
  },
  {
    id: 'datatyper',
    num: 3,
    title: 'Datatyper',
    short: 'int, float, bool, str, None og de sammensatte typene, typekonvertering og muterbarhet.',
    refs: 'F uke 34, 35, 39 · Ø1, Ø6 · ØF1, ØF7',
    notes: md`## Typene
| Type | Eksempel | Muterbar |
|---|---|---|
| \`int\` | \`3\`, \`10**1000\` (ingen grense) | nei |
| \`float\` | \`3.0\`, \`1e-3\`, \`math.inf\` | nei |
| \`bool\` | \`True\`, \`False\` | nei |
| \`str\` | \`'hei'\` | nei |
| \`tuple\` | \`(1, 2)\`, \`(1,)\` | nei |
| \`list\` | \`[1, 2]\` | ja |
| \`set\` | \`{1, 2}\` | ja |
| \`dict\` | \`{'a': 1}\` | ja |
| \`numpy.ndarray\` | \`np.array([1, 2])\` | ja |

\`None\` betyr «ingen verdi». En funksjon uten \`return\` gir \`None\`.

## Konvertering
- \`int('42')\` → \`42\`, \`int(3.9)\` → \`3\` (kutter, runder ikke), \`int('3.5')\` → \`ValueError\`.
- \`float('2.5')\`, \`str(7)\`, \`list('abc')\` → \`['a', 'b', 'c']\`, \`tuple([1, 2])\`, \`set([1, 1, 2])\` → \`{1, 2}\`.
- \`bool(x)\` er \`False\` for \`0\`, \`0.0\`, \`''\`, \`[]\`, \`()\`, \`{}\`, \`set()\` og \`None\`. Alt annet er \`True\`.

## Kopi
\`copy.copy(x)\` kopierer det ytterste nivået. \`copy.deepcopy(x)\` kopierer også listene inni. Bruk \`deepcopy\` på 2D-lister hvis originalen skal være urørt.

## «Hvilken type blir det?» på eksamen
Typisk 5 p: et uttrykk per rad, kryss av \`int\`, \`float\`, \`bool\`, \`str\`, \`list\` eller \`ERROR\`. Sjekk først om uttrykket gir feil (\`str + int\`, indeks utenfor, \`1 % 0\`, manglende parentes), så typen.`,
    pitfalls: [
      '`\'3\' + 4` er `TypeError`, men `\'3\' * 4` er `\'3333\'`.',
      '`int(3.9)` er `3`. Den runder ikke.',
      '`(1)` er bare tallet 1. En tuppel med ett element skrives `(1,)`.',
      'En streng kan ikke indekseres med en streng: `s[\'a\']` er `TypeError`.',
    ],
    traces: [
      { id: 'typer', code: "print(type(2 ** 2.0).__name__)\nprint(type(9 // 3).__name__)\nprint(type(True + 1).__name__)\nprint(type(not 1).__name__)", out: 'float\nint\nint\nbool', why: md`\`float\` i potensen gir \`float\`. \`bool + int\` gir \`int\`. \`not\` gir alltid \`bool\`.` },
      { id: 'konv', code: "print(int(3.9), int('42') + 1)\nprint(list('abc'))\nprint(set([3, 1, 3]))", out: "3 43\n['a', 'b', 'c']\n{1, 3}", why: md`\`int\` kutter desimalene. \`list\` av en streng gir ett tegn per element. En mengde har ingen duplikater.` },
      { id: 'feil', code: "t = [1, 2, 'JUL']\nprint(2 * t + [t[0]])\nprint(t + 's')", out: "[1, 2, 'JUL', 1, 2, 'JUL', 1]\nTypeError", why: md`\`2 * t\` gjentar lista. \`list + str\` er ikke lov, så siste linje gir \`TypeError\`.` },
      { id: 'sannhet', code: "for v in [0, '', '0', [], [0], None]:\n    print(bool(v), end=' ')", out: 'False False True False True False ', why: md`Strengen \`'0'\` og lista \`[0]\` er ikke tomme, så de er sanne.` },
    ],
  },
  {
    id: 'tallrepresentasjon',
    num: 4,
    title: 'Tallrepresentasjon og avrundingsfeil',
    short: 'Hvorfor flyttall ikke er eksakte, og hvordan avrundingsfeil, overflyt og underflyt oppstår.',
    refs: 'F uke 35 · Ø1, Ø2 · ØF1',
    notes: md`## Heltall og flyttall
- \`int\` er alltid eksakt og har ingen øvre grense: \`10**1000\` går fint.
- \`float\` lagres binært med 53 bit mantisse (ca. 15–16 sifre). Bare brøker med en toerpotens i nevneren kan lagres eksakt: \`0.5\`, \`0.25\`, \`0.375\` er eksakte, \`0.1\`, \`0.3\`, \`1/3\` er det ikke.
- \`x.as_integer_ratio()\` viser brøken som faktisk er lagret.

Derfor er \`0.1 + 0.2 == 0.3\` \`False\`. Sammenlign flyttall med en toleranse: \`abs(a - b) < 1e-9\`.

## Når blir feilen stor?
- **Ulik størrelse:** \`1e16 + 1.0 == 1e16\` er \`True\`. Det lille tallet forsvinner.
- **Nesten like tall trukket fra hverandre:** de ledende sifrene kanseleres, og feilen dominerer. Det er derfor numerisk derivasjon \`(f(x+h) - f(x)) / h\` blir dårligere når \`h\` blir veldig liten.
- **Overflyt:** \`10.0 ** 400\` gir \`OverflowError\`, mens \`1e308 * 10\` gir \`inf\`.
- **Underflyt:** \`0.5 ** 2000\` blir \`0.0\`.
- Regnerekkefølgen betyr noe: \`(a * b) / c\` kan flyte over der \`a * (b / c)\` går fint.

## «Eksakt?» på eksamen
Typisk 3 p: kryss av «heltall», «eksakt flyttall», «ikke eksakt flyttall» eller \`ERROR\`. \`4/2\` er eksakt flyttall (\`2.0\`), \`1//10\` er heltall, \`0.3333333\` er ikke eksakt, \`10**1000\` er heltall, \`(1/2)**1000\` er eksakt (toerpotens, over underflytgrensen), \`10.0**1000\` gir \`OverflowError\`.`,
    pitfalls: [
      'Aldri `==` mellom flyttall som er regnet ut. Bruk en toleranse.',
      'Mindre `h` gir ikke alltid bedre numerisk derivert: under ca. `1e-8` tar avrundingsfeilen over.',
      '`10.0 ** 1000` gir `OverflowError`, men `10 ** 1000` er et helt vanlig `int`.',
    ],
    traces: [
      { id: 'pluss', code: 'print(0.1 + 0.2 == 0.3)\nprint(abs(0.1 + 0.2 - 0.3) < 1e-9)\nprint(0.5 + 0.25 == 0.75)', out: 'False\nTrue\nTrue', why: md`\`0.1\` og \`0.2\` er ikke eksakte. \`0.5\` og \`0.25\` er toerpotenser og regnes eksakt.` },
      { id: 'stor-liten', code: 'x = 1e16\nprint(x + 1 == x)\nprint(x + 2 == x)', out: 'True\nFalse', why: md`Ved \`1e16\` er avstanden mellom to nabotall i \`float\` 2. \`+1\` rundes bort, \`+2\` gjør det ikke.` },
      { id: 'ratio', code: 'print((0.75).as_integer_ratio())\nprint((0.1).as_integer_ratio() == (1, 10))', out: '(3, 4)\nFalse', why: md`\`0.75 = 3/4\` er eksakt. \`0.1\` er lagret som en brøk med en stor toerpotens i nevneren.` },
      { id: 'flyt', code: 'print(1e308 * 10)\nprint(0.5 ** 2000)\nprint(10.0 ** 400)', out: 'inf\n0.0\nOverflowError', why: md`Multiplikasjon som flyter over gir \`inf\`. Underflyt gir \`0.0\`. \`**\` på \`float\` som flyter over gir \`OverflowError\`.` },
    ],
  },
  {
    id: 'if',
    num: 5,
    title: 'if-setninger',
    short: 'if, elif og else, og nøstede if-setninger.',
    refs: 'F uke 36 · Ø2 · ØF2, ØF4',
    notes: md`## Formen
\`\`\`
if poeng >= 90:
    karakter = 'A'
elif poeng >= 80:
    karakter = 'B'
else:
    karakter = 'F'
\`\`\`
- Testene sjekkes ovenfra. **Bare den første** som er sann, kjøres. Resten hoppes over.
- Flere \`if\` etter hverandre (uten \`elif\`) sjekkes alle sammen.
- Rekkefølgen betyr noe: sjekk de strengeste kravene først.

## Nøstet if
En \`if\` inne i en annen. Ofte kan den skrives om med \`and\`.

## Betingelser
Alt kan brukes som betingelse: \`if liste:\` er sant når lista ikke er tom.`,
    pitfalls: [
      '`if`, `if`, `if` er ikke det samme som `if`, `elif`, `elif`.',
      'Feil rekkefølge: `if x > 0 … elif x > 10` gjør at den andre grenen aldri kjøres.',
      'Innrykk avgjør hvilken blokk en linje hører til.',
    ],
    traces: [
      { id: 'elif', code: "x = 15\nif x > 10:\n    print('A')\nelif x > 5:\n    print('B')\nif x > 5:\n    print('C')\nelse:\n    print('D')", out: 'A\nC', why: md`Bare første sanne gren i en \`if/elif\` kjøres. Den andre \`if\` er en ny setning og sjekkes for seg.` },
      { id: 'rekkefolge', code: "for t in [5, 12, 25]:\n    if t > 0:\n        print('pos', end=' ')\n    elif t > 10:\n        print('stor', end=' ')\n    else:\n        print('ikke', end=' ')", out: 'pos pos pos ', why: md`\`t > 0\` er sann for alle, så \`elif t > 10\` nås aldri.` },
      { id: 'nostet', code: "a, b = 3, 0\nif a > 2:\n    if b:\n        print('begge')\n    else:\n        print('bare a')\nprint('ferdig')", out: 'bare a\nferdig', why: md`\`b = 0\` er usann. Den siste \`print\` er utenfor begge if-ene.` },
    ],
  },
  {
    id: 'lokker',
    num: 6,
    title: 'Løkker',
    short: 'while- og for-løkker, range, break og nøstede løkker.',
    refs: 'F uke 37 · Ø3 · ØF3, ØF4, ØF6, ØF12',
    notes: md`## for
- Per element: \`for x in liste:\`
- Per indeks: \`for i in range(len(liste)):\`
- Begge: \`for i, x in enumerate(liste):\`
- \`range(stopp)\`, \`range(start, stopp)\`, \`range(start, stopp, steg)\`. **Stopp er aldri med:** \`range(1, 5)\` er \`1, 2, 3, 4\`. \`range(10, 0, -3)\` er \`10, 7, 4, 1\`.

## while
Kjører så lenge betingelsen er sann. Bruk \`while\` når du ikke vet hvor mange runder det blir (les til gyldig input, del til tallet er 1, osv.). Husk å endre det betingelsen avhenger av, ellers går den evig.

## break og continue
- \`break\` avslutter den innerste løkka.
- \`continue\` hopper til neste runde.

## Nøstede løkker
Den indre løkka kjører helt ferdig for hver runde i den ytre. \`for i in range(3): for j in range(i):\` gir 0 + 1 + 2 = 3 runder.

## Typiske mønstre
Akkumulere (\`total += x\`), telle, finne største (\`beste = liste[0]\`, så sammenligne), bygge ny liste med \`append\`.`,
    pitfalls: [
      '`range(n)` slutter på `n - 1`.',
      'Endre en liste mens du løper gjennom den med `for` hopper over elementer.',
      '`break` i en indre løkke stopper ikke den ytre.',
      '`return` inne i løkka avslutter hele funksjonen etter første runde. Sjekk innrykket.',
    ],
    traces: [
      { id: 'range', code: 'print(list(range(1, 5)))\nprint(list(range(10, 0, -3)))\nprint(list(range(5, 1)))', out: '[1, 2, 3, 4]\n[10, 7, 4, 1]\n[]', why: md`Stoppverdien er aldri med. Med positivt steg og start over stopp blir det tomt.` },
      { id: 'while', code: 'n = 37\nsteg = 0\nwhile n > 1:\n    n //= 2\n    steg += 1\nprint(n, steg)', out: '1 5', why: '37 → 18 → 9 → 4 → 2 → 1: fem halveringer.' },
      { id: 'break', code: "for i in range(3):\n    for j in range(3):\n        if j == i:\n            break\n        print(i, j)", out: '1 0\n2 0\n2 1', why: md`\`break\` stopper bare den indre løkka. For \`i = 0\` stopper den med en gang.` },
      { id: 'continue', code: 's = 0\nfor x in range(10):\n    if x % 3 == 0:\n        continue\n    s += x\nprint(s)', out: '27', why: 'Hopper over 0, 3, 6 og 9: 1 + 2 + 4 + 5 + 7 + 8 = 27.' },
      { id: 'nostet', code: "for i in range(1, 4):\n    print('*' * i)", out: '*\n**\n***', why: md`\`str * int\` gjentar strengen.` },
    ],
  },
  {
    id: 'funksjoner',
    num: 7,
    title: 'Funksjoner, moduler og programstruktur',
    short: 'def, parametre, returverdier, skop, doc-strenger, import, assert og funksjoner som parametre.',
    refs: 'F uke 34, 38, 43, 44, 45 · Ø4, Ø7 · ØF2, ØF3, ØF4, ØF5, ØF12',
    notes: md`## Definere og kalle
\`\`\`
def areal(b, h=1):
    """Returnerer arealet av et rektangel."""
    return b * h

areal(3)          # 3, h får standardverdien
areal(h=2, b=4)   # 8, nøkkelordargumenter
\`\`\`
- **Parameter** er navnet i \`def\`, **argument** er verdien du sender inn.
- Uten \`return\` returnerer funksjonen \`None\`. \`print\` er ikke det samme som \`return\`.
- \`return a, b\` returnerer en tuppel.
- Parametre med standardverdi må stå bakerst.

## Skop
- Variable som tilordnes i en funksjon, er **lokale**. De finnes ikke etter kallet.
- En funksjon kan **lese** en global variabel, men tilordner den til samme navn, blir navnet lokalt i hele funksjonen (\`UnboundLocalError\` hvis du leser først). Med \`global x\` kan du endre den globale.
- En liste som sendes inn, kan endres av funksjonen (\`liste.append\`), og endringen synes utenfor.

## Moduler
\`import math\` → \`math.sqrt(2)\`. \`from math import sqrt\` → \`sqrt(2)\`. \`import numpy as np\`. \`from modul import *\` er ugunstig: du ser ikke hvilke navn som kommer inn, og de kan overskrive dine egne.

## Testing
\`assert betingelse, 'melding'\` gir \`AssertionError\` med meldingen hvis betingelsen er usann. Doc-strengen er den første strengen i funksjonen og vises av \`help()\`. En kommentar (\`#\`) er bare for den som leser koden.

## Funksjoner som parametre
Funksjoner er objekter: \`def bruk(f, x): return f(x)\`, og så \`bruk(math.sqrt, 9)\`. Send \`f\`, ikke \`f()\`.`,
    pitfalls: [
      '`print` i stedet for `return`: funksjonen gir `None`, og testen feiler.',
      '`return` inne i en løkke avslutter funksjonen i første runde.',
      'Å sende `f()` i stedet for `f` kaller funksjonen med en gang.',
      'En standardverdi som er en liste (`def f(x=[])`) deles mellom kall.',
    ],
    traces: [
      { id: 'none', code: 'def f(x):\n    print(x * 2)\n\ny = f(3)\nprint(y)', out: '6\nNone', why: md`\`f\` skriver ut, men returnerer ingenting, så \`y\` er \`None\`.` },
      { id: 'skop', code: 'x = 5\ndef g():\n    x = 10\n    return x\n\nprint(g(), x)', out: '10 5', why: md`\`x = 10\` i \`g\` lager en lokal variabel. Den globale \`x\` er uendret.` },
      { id: 'liste-param', code: 'def leggtil(liste, v):\n    liste.append(v)\n    liste = [0]\n    return liste\n\na = [1]\nb = leggtil(a, 2)\nprint(a, b)', out: '[1, 2] [0]', why: md`\`append\` endrer lista utenfor. \`liste = [0]\` flytter bare det lokale navnet.` },
      { id: 'standard', code: 'def h(a, b=2, c=3):\n    return a * 100 + b * 10 + c\n\nprint(h(1), h(1, c=5), h(c=1, a=2))', out: '123 125 221', why: 'Standardverdiene brukes for parametrene du ikke gir. Nøkkelordargumenter kan komme i hvilken som helst rekkefølge.' },
      { id: 'funk-param', code: 'def bruk(f, xs):\n    return [f(x) for x in xs]\n\nprint(bruk(abs, [-2, 3]))\nprint(bruk(len, ["ab", ""]))', out: '[2, 3]\n[2, 0]', why: 'Funksjonen sendes som objekt og kalles inne i `bruk`.' },
      { id: 'unbound', code: 'n = 1\ndef k():\n    print(n)\n    n = 2\n\nk()', out: 'UnboundLocalError', why: md`Fordi \`n\` tilordnes i \`k\`, er \`n\` lokal i hele funksjonen. Den leses før den har fått en verdi.` },
    ],
  },
  {
    id: 'sekvenser',
    num: 8,
    title: 'Strenger, tupler og lister',
    short: 'Indeksering, slicing, strengmetoder, f-strenger, listemetoder og 2D-lister.',
    refs: 'F uke 34, 39, 40 · Ø5, Ø6 · ØF1, ØF2, ØF4, ØF6, ØF7, ØF8',
    notes: md`## Indeksering og slicing
\`s[i]\`, \`s[-1]\` er siste. \`s[start:stopp:steg]\`, der stopp ikke er med. \`s[::-1]\` snur. Slicing utenfor gir ingen feil (\`'abc'[1:99]\` → \`'bc'\`), men \`s[99]\` gir \`IndexError\`.

## Felles for sekvenser
\`+\` slår sammen, \`*\` gjentar, \`len\`, \`min\`, \`max\`, \`x in s\`, \`s.count(x)\`, \`s.index(x)\` (\`ValueError\` hvis den ikke finnes).

## Strenger (kan ikke endres)
- \`strip()\`, \`split()\`, \`split(',')\`, \`'-'.join(liste)\`, \`upper()\`, \`lower()\`, \`replace(a, b)\`, \`isdigit()\`. De **returnerer en ny streng**: \`s.upper()\` alene gjør ingenting med \`s\`.
- \`split()\` uten argument deler på alle mellomrom og fjerner tomme biter. \`split(' ')\` gjør det ikke.
- f-strenger: \`f'{x:.2f}'\` (2 desimaler), \`f'{navn:>10}'\` (høyrejustert i 10 tegn), \`f'{n:<5}'\`, \`f'{n:^7}'\`.
- \`\n\` er linjeskift, \`\t\` er tab.

## Lister (kan endres)
\`append(x)\`, \`insert(i, x)\`, \`remove(x)\` (første forekomst), \`pop()\` / \`pop(i)\` (returnerer elementet), \`sort()\`, \`reverse()\`, \`del liste[i]\`. \`sort()\` og \`reverse()\` returnerer \`None\`; \`sorted(liste)\` gir en ny liste.

## Tupler
Som lister, men kan ikke endres. Kan være nøkler i en dict.

## 2D-lister
\`m[rad][kol]\`. Lag dem med \`[[0] * k for _ in range(r)]\`, aldri \`[[0] * k] * r\`.`,
    pitfalls: [
      '`liste = liste.sort()` gir `None`.',
      '`s.replace(...)` endrer ikke `s`. Skriv `s = s.replace(...)`.',
      '`s[1] = \'x\'` på en streng er `TypeError`.',
      '`[[0] * 3] * 3`: alle radene er samme liste.',
    ],
    traces: [
      { id: 'slice', code: "s = 'eksamen'\nprint(s[1:4], s[-3:], s[::2], s[::-1])", out: 'ksa men esmn nemaske', why: md`\`[1:4]\` er indeks 1, 2, 3. \`[::2]\` tar annethvert tegn fra starten.` },
      { id: 'strengmetoder', code: "s = '  Hei, du  '\ns.upper()\nprint(s.strip().split(','))\nprint(s.upper().strip())", out: "['Hei', ' du']\nHEI, DU", why: md`\`s.upper()\` alene endrer ikke \`s\`. \`split(',')\` beholder mellomrommet foran \`du\`.` },
      { id: 'join', code: "ord = 'en to  tre'.split()\nprint(ord, len(ord))\nprint('-'.join(ord))", out: "['en', 'to', 'tre'] 3\nen-to-tre", why: md`\`split()\` uten argument fjerner tomme biter.` },
      { id: 'listemetoder', code: 'a = [3, 1, 2, 1]\na.remove(1)\nx = a.pop()\na.insert(0, x)\nprint(a, x)\nprint(a.sort())', out: '[1, 3, 2] 1\nNone', why: md`\`remove\` fjerner første \`1\` (gir \`[3, 2, 1]\`), \`pop\` tar siste element (1), \`insert(0, 1)\` legger det først. \`sort()\` returnerer \`None\`.` },
      { id: 'fstreng', code: "x = 3.14159\nnavn = 'Ola'\nprint(f'{x:.2f}|{navn:>5}|{7:<3}|')", out: '3.14|  Ola|7  |', why: md`\`.2f\` gir to desimaler, \`>5\` høyrejusterer i 5 tegn, \`<3\` venstrejusterer.` },
      { id: '2d-feil', code: 'm = [[0] * 2] * 2\nm[0][0] = 1\nprint(m)\nn = [[0] * 2 for _ in range(2)]\nn[0][0] = 1\nprint(n)', out: '[[1, 0], [1, 0]]\n[[1, 0], [0, 0]]', why: md`I \`m\` er begge radene samme liste. List comprehension lager en ny rad for hver runde.` },
    ],
  },
  {
    id: 'numpy',
    num: 9,
    title: 'Numpy',
    short: 'Lage, indeksere og regne med arrayer, broadcasting og numpy.random.',
    refs: 'F uke 35, 37, 39, 40, 42 · Ø4, Ø5, Ø8 · ØF4, ØF5, ØF6, ØF10, ØF12',
    notes: md`## Lage arrayer
\`import numpy as np\`
- \`np.array([1, 2, 3])\`, \`np.zeros(5)\` (\`float\`), \`np.zeros((2, 3))\`
- \`np.arange(0, 1, 0.25)\` → \`[0. 0.25 0.5 0.75]\` (stopp ikke med)
- \`np.linspace(0, 1, 5)\` → \`[0. 0.25 0.5 0.75 1.]\` (5 punkter, stopp med)

## Type og form
\`a.dtype\`, \`a.astype(int)\`, \`a.shape\`, \`np.resize(a, (2, 3))\`, \`a.transpose()\` / \`a.T\`. Et array har **én** type for alle elementene: setter du \`2.7\` inn i et \`int\`-array, blir det \`2\`.

## Indeksering og slicing
\`a[i]\`, \`a[-1]\`, \`a[1:3]\`. I 2D: \`m[rad, kol]\`, \`m[1]\` er rad 1, \`m[:, 0]\` er kolonne 0, \`m[0:2, 1:]\`. En slice av et array er en **visning**: endrer du den, endres originalen.

## Regning på hele arrayet
\`a + 1\`, \`a * 2\`, \`a ** 2\`, \`a + b\` (elementvis), \`np.sin(a)\`, \`np.sqrt(a)\`. Ingen løkke trengs. Sammenligning gir et bool-array: \`a > 2\`, og \`a[a > 2]\` plukker ut elementene. \`a.sum()\`, \`a.mean()\`, \`a.max()\`, \`a.argmax()\`.

Merk forskjellen: \`[1, 2] * 2\` er \`[1, 2, 1, 2]\`, \`np.array([1, 2]) * 2\` er \`[2 4]\`.

## Fil og tilfeldige tall
\`np.loadtxt('fil.txt', delimiter=',')\`, \`np.savetxt('fil.txt', a)\`. \`np.random.rand(3)\`, \`np.random.randint(1, 7, 10)\` (7 ikke med), \`np.random.random()\`, \`np.random.choice(a)\`, \`np.random.shuffle(a)\`.`,
    pitfalls: [
      'Liste `* 2` gjentar, array `* 2` ganger hvert element.',
      '`np.zeros(5)` er `float`. Bruk `dtype=int` eller `astype(int)` hvis du trenger heltall.',
      '`m[1][2]` virker, men `m[1, 2]` er vanlig, og `m[:, 2]` (kolonne) har ingen liste-variant.',
      'En slice er en visning. Bruk `.copy()` hvis originalen skal være urørt.',
    ],
    traces: [
      { id: 'liste-vs-array', code: 'import numpy as np\nprint([1, 2] * 2)\nprint(np.array([1, 2]) * 2)', out: '[1, 2, 1, 2]\n[2 4]', why: 'Lister gjentas, arrayer regnes elementvis.' },
      { id: 'lage', code: 'import numpy as np\nprint(np.arange(0, 1, 0.25))\nprint(np.linspace(0, 1, 3))\nprint(np.zeros(2))', out: '[0.   0.25 0.5  0.75]\n[0.  0.5 1. ]\n[0. 0.]', why: md`\`arange\` tar ikke med stopp, \`linspace\` gjør det. \`zeros\` gir \`float\`.` },
      { id: '2d', code: 'import numpy as np\nm = np.array([[1, 2, 3], [4, 5, 6]])\nprint(m[1, 2], m[:, 0], m.shape)\nprint(m[m > 3])', out: '6 [1 4] (2, 3)\n[4 5 6]', why: md`\`m[:, 0]\` er kolonne 0. \`m > 3\` gir et bool-array som plukker ut elementene.` },
      { id: 'dtype', code: 'import numpy as np\na = np.array([1, 2, 3])\na[0] = 2.7\nprint(a)', out: '[2 2 3]', why: md`Arrayet er \`int\`, så \`2.7\` kuttes til \`2\`.` },
      { id: 'visning', code: 'import numpy as np\na = np.arange(5)\nb = a[1:3]\nb[0] = 9\nprint(a)', out: '[0 9 2 3 4]', why: 'En slice av et array er en visning av samme data.' },
    ],
  },
  {
    id: 'matplotlib',
    num: 10,
    title: 'Matplotlib',
    short: 'Plotte funksjonsgrafer, søyle- og kakediagram med matplotlib.pyplot.',
    refs: 'F uke 34, 37 · Ø1, Ø4, Ø5, Ø8 · ØF4, ØF5, ØF10',
    notes: md`## Et vanlig plott
\`\`\`
import numpy as np
import matplotlib.pyplot as plt

x = np.linspace(0, 2 * np.pi, 100)
plt.plot(x, np.sin(x), label='sin')
plt.plot(x, np.cos(x), 'r--', label='cos')
plt.xlabel('x')
plt.ylabel('y')
plt.title('Sinus og cosinus')
plt.legend()
plt.grid()
plt.show()
\`\`\`
- \`plt.plot(x, y)\` trenger like lange \`x\` og \`y\`. Med bare én liste brukes indeksene som x.
- Formatstreng: farge (\`'r'\`, \`'b'\`, \`'g'\`) og linje/markør (\`'-'\`, \`'--'\`, \`'o'\`).
- \`plt.bar(navn, verdier)\`, \`plt.pie(verdier, labels=navn)\`, \`plt.scatter(x, y)\`.
- \`plt.xlim\`, \`plt.ylim\`, \`plt.savefig('fil.png')\`.

## På eksamen
«Plotte fra fil» (ca. 7 p): les tall fra en fil (\`np.loadtxt\` eller \`open\` + \`split\`), og dra kodelinjer på plass for å lage plottet. Kunne rekkefølgen: importer, les data, regn ut, \`plot\`, merk aksene, \`show\`. Mer avanserte plott trenger du bare kunne lage med dokumentasjonen, som du har på eksamen.`,
    pitfalls: [
      '`x` og `y` med ulik lengde gir `ValueError`.',
      '`plt.legend()` viser ingenting uten `label=`.',
      '`math.sin` på et array gir feil. Bruk `np.sin`.',
    ],
    traces: [
      { id: 'linspace-plot', code: 'import numpy as np\nx = np.linspace(0, 4, 5)\ny = x ** 2\nprint(x)\nprint(y[-1], len(y))', out: '[0. 1. 2. 3. 4.]\n16.0 5', why: md`Fem punkter fra 0 til 4 med 4 inkludert. Plottet ville fått fem punkter.` },
      { id: 'math-array', code: 'import math\nimport numpy as np\nx = np.array([0.0, 1.0])\nprint(np.sin(x)[0])\nprint(math.sin(x))', out: '0.0\nTypeError', why: md`\`math\`-funksjonene tar ett tall. Bruk \`np.sin\` på arrayer.` },
    ],
  },
  {
    id: 'hashede',
    num: 11,
    title: 'Mengder og dictionaries',
    short: 'set og dict: oppslag på nøkkel, mengdeoperasjoner og når de er bedre enn lister.',
    refs: 'F uke 41 · Ø7 · ØF8, ØF9, ØF10',
    notes: md`## Hvorfor
Oppslag (\`x in mengde\`, \`d[nøkkel]\`) går like fort uansett størrelse. I en liste må Python lete gjennom alt. Til gjengjeld har de ingen indeks, og nøklene må være uforanderlige (\`str\`, \`int\`, \`tuple\`, ikke \`list\`).

## Mengder
\`set()\` (tom mengde, \`{}\` er en tom **dict**), \`{1, 2}\`, \`set(liste)\` fjerner duplikater.
- \`a.union(b)\` / \`a | b\`, \`a.intersection(b)\` / \`a & b\`, \`a.difference(b)\` / \`a - b\`
- \`a.issubset(b)\`, \`a.issuperset(b)\`, \`add(x)\`, \`remove(x)\` (\`KeyError\` hvis den mangler)
- Rekkefølgen er ikke garantert. Sorter før du skriver ut hvis rekkefølgen betyr noe.

## Dictionaries
\`d = {'ola': 3, 'kari': 5}\`
- \`d['ola']\` (\`KeyError\` hvis nøkkelen mangler), \`d.get('per', 0)\` (gir 0 i stedet)
- \`d['per'] = 1\` legger til eller overskriver
- \`for k in d:\` går gjennom nøklene. \`d.keys()\`, \`d.values()\`, \`d.items()\` → \`for k, v in d.items():\`
- \`'ola' in d\` sjekker nøklene, ikke verdiene.
- \`del d[k]\`, \`d.copy()\`, \`len(d)\`

## Telle-mønsteret
\`\`\`
antall = {}
for ord in tekst.split():
    antall[ord] = antall.get(ord, 0) + 1
\`\`\`
Verdien kan være en liste: \`d.setdefault(k, []).append(v)\` eller sjekk med \`if k not in d: d[k] = []\`.`,
    pitfalls: [
      '`{}` er en tom dict, ikke en tom mengde.',
      '`d[k] += 1` gir `KeyError` første gang. Bruk `d.get(k, 0) + 1`.',
      '`in` på en dict sjekker nøklene.',
      'En liste kan ikke være nøkkel eller ligge i en mengde (`TypeError: unhashable type`).',
    ],
    traces: [
      { id: 'mengde', code: 'a = {1, 2, 3}\nb = {2, 3, 4}\nprint(sorted(a & b), sorted(a - b), sorted(a | b))\nprint({1, 2}.issubset(a))', out: '[2, 3] [1] [1, 2, 3, 4]\nTrue', why: 'Snitt, differanse og union. `{1, 2}` er en delmengde av `a`.' },
      { id: 'telle', code: "antall = {}\nfor b in 'banan':\n    antall[b] = antall.get(b, 0) + 1\nprint(antall)", out: "{'b': 1, 'a': 2, 'n': 2}", why: md`\`get(b, 0)\` gir 0 første gang. En dict husker rekkefølgen nøklene ble lagt inn.` },
      { id: 'keyerror', code: "d = {'a': 1}\nprint(d.get('b'), 'a' in d, 1 in d)\nprint(d['b'])", out: 'None True False\nKeyError', why: md`\`get\` uten standardverdi gir \`None\`. \`in\` sjekker nøklene. \`d['b']\` gir \`KeyError\`.` },
      { id: 'items', code: "d = {'x': 3, 'y': 1}\nfor k, v in sorted(d.items(), key=lambda p: p[1]):\n    print(k, v)", out: 'y 1\nx 3', why: md`\`items()\` gir par, her sortert på verdien.` },
      { id: 'tom', code: 'print(type({}).__name__, type(set()).__name__)\nprint(len(set([1, 1, 2, 2, 2])))', out: 'dict set\n2', why: md`\`{}\` er en tom dict. En mengde har ingen duplikater.` },
    ],
  },
  {
    id: 'unntak',
    num: 12,
    title: 'Unntaksbehandling',
    short: 'try, except, else og finally, og de vanlige feiltypene.',
    refs: 'F uke 34, 40, 42 · Ø7 · ØF8, ØF9, ØF10',
    notes: md`## Formen
\`\`\`
try:
    x = int(input('Tall: '))
    svar = 10 / x
except ValueError:
    print('Ikke et heltall')
except ZeroDivisionError as e:
    print('Feil:', e)
else:
    print(svar)        # bare hvis try gikk uten feil
finally:
    print('ferdig')    # alltid, også etter return
\`\`\`
- Når en linje i \`try\` feiler, hoppes **resten av try** over, og første \`except\` som passer, kjøres.
- \`except\` uten type fanger alt. Er det ingen \`except\` som passer, går feilen videre.
- \`finally\` kjøres alltid, også når \`try\` eller \`except\` har \`return\`.
- \`raise ValueError('melding')\` lager en feil selv.

## Vanlige feiltyper
| Feil | Typisk årsak |
|---|---|
| \`ValueError\` | \`int('abc')\`, \`liste.index(x)\` når x mangler |
| \`TypeError\` | \`'a' + 1\`, feil antall argumenter, \`len(5)\` |
| \`IndexError\` | indeks utenfor lista |
| \`KeyError\` | nøkkel som ikke finnes i en dict |
| \`ZeroDivisionError\` | \`1 / 0\`, \`1 % 0\` |
| \`NameError\` | navn som ikke er definert |
| \`FileNotFoundError\` | fila finnes ikke |
| \`AttributeError\` | metode som ikke finnes, f.eks. \`liste.split()\` |

## På eksamen
«Unntak» (ca. 3 p): en funksjon med \`try/except/else/finally\` kalles med ulike argumenter. Du velger hva den skriver ut og hva den returnerer. Gå linje for linje og stopp der feilen skjer.`,
    pitfalls: [
      'Linjene etter feilen i `try` kjøres ikke.',
      '`else` kjøres bare uten feil, `finally` alltid.',
      'Et `return` i `finally` overstyrer et `return` i `try`.',
    ],
    traces: [
      { id: 'flyt', code: "def f(x):\n    try:\n        print('a')\n        y = 10 // x\n        print('b')\n    except ZeroDivisionError:\n        print('c')\n        return -1\n    else:\n        print('d')\n        return y\n    finally:\n        print('e')\n\nprint(f(0))\nprint(f(5))", out: 'a\nc\ne\n-1\na\nb\nd\ne\n2', why: md`\`f(0)\`: feilen i \`10 // 0\` hopper over \`b\`. \`finally\` kjøres før \`return\` går ut. \`f(5)\`: ingen feil, så \`else\` og deretter \`finally\`.` },
      { id: 'type', code: "for v in ['3', 'x', None]:\n    try:\n        print(int(v) * 2)\n    except ValueError:\n        print('V')\n    except TypeError:\n        print('T')", out: '6\nV\nT', why: md`\`int('x')\` er \`ValueError\`, \`int(None)\` er \`TypeError\`.` },
      { id: 'uncaught', code: "try:\n    d = {}\n    d['a'] += 1\nexcept IndexError:\n    print('I')\nprint('slutt')", out: 'KeyError', why: md`Ingen \`except\` fanger \`KeyError\`, så programmet stopper før \`slutt\`.` },
    ],
  },
  {
    id: 'io',
    num: 13,
    title: 'Input og output',
    short: 'input og print, og lesing og skriving av tekstfiler.',
    refs: 'F uke 34, 40, 42 · Ø1, Ø4, Ø7, Ø8 · ØF1, ØF9, ØF10',
    notes: md`## Tastatur og skjerm
- \`input('Tekst: ')\` returnerer alltid en **streng**. Gjør om med \`int()\` eller \`float()\`.
- \`print(a, b, sep=', ', end='')\`. Standard er \`sep=' '\` og \`end='\n'\`.

## Filer
\`\`\`
with open('data.txt', 'r') as f:      # lukkes av seg selv
    for linje in f:
        deler = linje.strip().split(',')
\`\`\`
- Moduser: \`'r'\` les (standard), \`'w'\` skriv (**tømmer fila først**), \`'a'\` legg til på slutten.
- \`f.read()\` gir hele fila som én streng, \`f.readline()\` én linje, \`f.readlines()\` en liste med linjer (med \`\n\` på slutten).
- \`for linje in f:\` leser én linje om gangen. Husk \`strip()\` for å fjerne \`\n\`.
- \`f.write(tekst)\` skriver **ikke** linjeskift selv, og tar bare strenger: \`f.write(str(x) + '\n')\`. \`f.writelines(liste)\` legger heller ikke til linjeskift.
- Uten \`with\` må du \`f.close()\` selv.
- Fila finnes ikke: \`FileNotFoundError\`.

## Numpy
\`np.loadtxt('fil.txt', delimiter=',', skiprows=1)\`, \`np.savetxt('fil.txt', a, fmt='%.2f')\`.

## På eksamen
«Filbruk» (ca. 6 p) og «plotte fra fil»: les linjer, \`strip\` og \`split\`, gjør om til tall, samle i liste eller dict.`,
    pitfalls: [
      '`input()` gir en streng: `input() + 1` er `TypeError`.',
      'Linjer fra fila har `\\n` på slutten. Glemt `strip()` gir feil sammenligninger og tall.',
      '`\'w\'` sletter det som stod i fila.',
      '`f.write(5)` er `TypeError`. Skriv `str(5)`.',
    ],
    traces: [
      { id: 'print', code: "print(1, 2, 3, sep='-', end='!')\nprint('x')\nprint('a', 'b')", out: '1-2-3!x\na b', why: md`\`end='!'\` erstatter linjeskiftet, så \`x\` kommer på samme linje.` },
      { id: 'fil', code: "with open('t.txt', 'w') as f:\n    f.write('3,4\\n')\n    f.write('5,6\\n')\nsum = 0\nwith open('t.txt') as f:\n    for linje in f:\n        a, b = linje.strip().split(',')\n        sum += int(a) * int(b)\nprint(sum)", out: '42', why: '3·4 + 5·6 = 42. Uten `strip()` ville `int(\'4\\n\')` faktisk gått, men det er god vane.' },
      { id: 'readlines', code: "with open('t.txt', 'w') as f:\n    f.writelines(['a', 'b\\n', 'c'])\nwith open('t.txt') as f:\n    print(f.readlines())", out: "['ab\\n', 'c']", why: md`\`writelines\` legger ikke til linjeskift selv. \`readlines\` beholder \`\n\`.` },
      { id: 'append', code: "with open('t.txt', 'w') as f:\n    f.write('A')\nwith open('t.txt', 'a') as f:\n    f.write('B')\nwith open('t.txt', 'w') as f:\n    f.write('C')\nwith open('t.txt') as f:\n    print(f.read())", out: 'C', why: md`Siste \`'w'\` tømmer fila før den skriver \`C\`.` },
    ],
  },
  {
    id: 'tidtaking',
    num: 14,
    title: 'Tidtaking av kode',
    short: 'Måle hvor lang tid kode tar med timeit og time.perf_counter.',
    refs: 'F uke 37, 41, 43 · Ø7',
    notes: md`## To måter
\`\`\`
import time
start = time.perf_counter()
# koden som skal måles
tid = time.perf_counter() - start   # sekunder, float
\`\`\`
\`\`\`
import timeit
t = timeit.timeit('sum(range(1000))', number=1000)  # total tid for 1000 kjøringer
\`\`\`
- \`perf_counter()\` er en klokke med høy oppløsning. Bare forskjellen mellom to målinger betyr noe.
- \`timeit\` kjører koden mange ganger og gir **total** tid. Del på \`number\` for tid per kjøring.

## Hva du skal kunne forklare
- Oppslag i \`set\`/\`dict\` er mye raskere enn i en liste for store mengder.
- Numpy-operasjoner på hele arrayet er raskere enn en Python-løkke over elementene.
- Mål flere ganger: én måling er usikker.`,
    pitfalls: [
      '`timeit.timeit` gir total tid for alle kjøringene, ikke per kjøring.',
      'Én måling av `perf_counter` er ikke nok til å sammenligne to løsninger.',
    ],
    traces: [
      { id: 'perf', code: 'import time\nstart = time.perf_counter()\nsum(range(1000))\ntid = time.perf_counter() - start\nprint(type(tid).__name__, tid >= 0)', out: 'float True', why: md`\`perf_counter\` gir sekunder som \`float\`, og forskjellen er aldri negativ.` },
    ],
  },
]

export function getTopic(id: string) {
  return topics.find((t) => t.id === id)
}

/** Alle «Hva skriver koden ut?»-oppgavene, med nøkkelen egenvurderingen lagres på: '<tema>.<id>'. */
export const traces = topics.flatMap((topic) => topic.traces.map((trace) => ({ key: `${topic.id}.${trace.id}`, topic, trace })))
export type TraceRef = (typeof traces)[number]

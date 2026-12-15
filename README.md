# Op tijd naar het Kerstfeest!

Een kerstavontuur in pixelstijl met ds. Hans Schipper.

Het is 24 december. Hans is nog in de moestuin in Dalfsen, maar om half twee 's middags begint het
Kerstfeest in de Evenementenhal in Hardenberg. Help hem op tijd te komen: door Dalfsen,
over de Lemelerberg bij Ommen, over de bevroren Vecht en door de kerstmarkt van Hardenberg.
Bij de Evenementenhal wacht nog één laatste uitdaging: Koning Kou.

**Speel het hier:** https://janpieterbaalder.github.io/Kerstspel-Hans/

## Zo speel je

| | Computer | Telefoon / tablet |
|---|---|---|
| Lopen | pijltjes of A / D | knoppen ◀ ▶ |
| Springen (langer = hoger) | spatie, Z of pijl omhoog | knop A |
| Midwinterhoorn blazen | X of C | knop B |
| Pauze | P of Esc | ❚❚ rechtsboven |
| Geluid aan/uit | M | 🔊 rechtsboven |
| Volledig scherm | F11 of de knop ⛶ | knop ⛶ rechtsboven |

Ook een gamepad werkt. Op een telefoon speel je het best met het scherm gedraaid.

**Volledig scherm op de telefoon**
- **Android:** tik op de knop ⛶ rechtsboven. Het spel vult dan het hele scherm en draait mee naar liggend.
- **iPhone/iPad:** Safari laat websites niet echt schermvullend draaien. Tik daarom op de deelknop en kies
  **Zet op beginscherm**. Start het spel daarna via het nieuwe icoontje: dan opent het zonder adresbalk, als een app.

Je kiest zelf hoe moeilijk het is:

- **Makkelijk**: 5 hartjes, onbeperkt levens, geen tijdsdruk. Val je in een gat, dan mag je gewoon verder.
- **Normaal**: 3 hartjes en 3 levens, de klok tikt door, snellere vijanden en een sterkere Koning Kou.

## Wat kom je tegen?

- **Vijanden**: ganzen, egels, sneeuwpoppen die met sneeuwballen gooien, kraaien en een trekker op de dijk.
- **Hulp**: schapen als trampoline, wakken en ijsschotsen op de Vecht, wind op het ijs.
- **Overijsselse lekkernijen**: kniepertjes (+1 hartje), krentenwegge (extra leven), warme chocomel (even onoverwinnelijk) en een bel voor extra tijd.
- **Midwinterhoorn**: zit soms in een cadeau, en verjaagt alle vijanden in de buurt.
- **Midwinterhoornblazers**: de checkpoints. Daar ga je verder als het even misgaat.
- **Kaarsjes**: steek ze allemaal aan voor een grote bonus.
- **Koning Kou** (eindbaas): springt zo hard dat de grond trilt en gooit met sneeuwballen. Op zijn hoofd
  springen kan alleen als hij duizelig is: blaas op je midwinterhoorn, of spring over hem heen als hij
  over het ijs glijdt, zodat hij tegen de muur knalt. Op normaal kost hij vier treffers en wordt hij
  steeds sneller, met meer sneeuwballen en ijsgolven over de grond. Op makkelijk is hij na twee treffers
  verslagen en wordt hij na zijn sneeuwballen vanzelf even duizelig.

Onderweg zie je echte plekken in de achtergrond: de Grote Kerk en Kasteel Rechteren in Dalfsen,
Molen Den Oordt en Kasteel Eerde in Ommen, de Lemelerberg, Saksische boerderijen, knotwilgen
langs de Vecht, Bruchterveld, de Oude Kerk en de kerstmarkt van Hardenberg, en de Evenementenhal.

## Topscores

De top 10 staat online (per moeilijkheid), zodat iedereen kan zien wie het best speelt.
Er is geen account nodig: na het spel vul je alleen een naam in (maximaal 12 tekens).
Als er geen internet is, worden de scores op het apparaat zelf bewaard.

De scorelijst draait op een gratis Supabase-database. Die mag alleen nieuwe scores toevoegen
en lezen; wijzigen of wissen kan niet vanuit het spel.

## Techniek

- Gewone HTML, CSS en JavaScript: geen installatie, geen bouwstap. Open `index.html` via een
  webserver en het werkt.
- Alle pixelart, achtergronden en geluiden worden in de code getekend en gemaakt; er zitten
  geen plaatjes of geluidsbestanden in.
- De muziek bestaat uit chiptune-versies van oude kerstliedjes (Komt allen tezamen, Jingle Bells,
  Deck the Halls, Stille Nacht, We Wish You a Merry Christmas), plus eigen melodieën voor de
  eindbaas en de kaart.

| Bestand | Wat het doet |
|---|---|
| `js/gfx.js` | tekenhulpjes en het pixellettertype |
| `js/sprites.js` | Hans, vijanden, voorwerpen en tegels |
| `js/bg.js` | de achtergronden met Overijsselse plekken |
| `js/audio.js` | muziek en geluidseffecten |
| `js/input.js` | toetsenbord, aanraakknoppen en gamepad |
| `js/knoppen.js` | de retro pixelknoppen voor telefoon en tablet, en volledig scherm |
| `manifest.webmanifest`, `icons/` | app-icoontje en instellingen voor "Zet op beginscherm" |
| `js/levels.js` | de vijf levels |
| `js/entities.js` | Hans, vijanden, Koning Kou en botsingen |
| `js/scores.js` | de online topscores |
| `js/game.js` | menu's, kaart, HUD, einde en de hoofdlus |

Een level direct testen kan met `?level=3` (1 t/m 5) en `?diff=makkelijk` of `?diff=normaal`
achter de link. Zulke testspellen tellen niet mee voor de topscores.

Vrolijk kerstfeest en een gezegend 2027!

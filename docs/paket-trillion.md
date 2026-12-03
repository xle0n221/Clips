# Produktionspaket – „Could You Spend a Trillion Dollars?“ (Auftrag Nutzer 03.12.2026)

Nutzer: „Erste hook sollte direkt das interesse der Zuschauer kriegen. Also fesseln und nicht wegswipen wollen. Analysiere dazu das beste marketing für sowas, die beste schnitt art, Farben etc. Psychologische Tricks anwenden um Zuschauer am video kleben zu lassen.“ + „Alles in opus 5 maximal machen“ + „Tokens sparen“.

Dieses Paket enthält die fertige Analyse, das geprüfte Zahlenmaterial und das Drehbuch. **Die Recherche ist erledigt – nicht wiederholen.**

---

## 1. Marktanalyse (Recherche 03.12.2026)

### Was die Quellen sagen (Hook)
Einigkeit über alle Quellen: Die ersten 1–3 s entscheiden. Wirksamer Hook = **drei Bausteine gleichzeitig**: (a) sofortiger Sinnesreiz, (b) offene Schleife (unbeantwortete Frage), (c) sofortige Relevanz für den Zuschauer. Fehlt einer, bricht die Bindung ein.
- „The hook is an unresolved question or tension that viewers must keep watching to close“ – [highstyle.ai](https://highstyle.ai/insights/viral-hook-frameworks)
- **Stumm-Zuschauer:** „your on-screen caption is often the real hook“ – [yiha.ai](https://yiha.ai/blogs/hook-timing-in-short-form-video-first-3-seconds-retention-rules). → Der Hook muss auch ohne Ton in Bild 1 lesbar sein.
- **Falle:** Eine offene Schleife ohne echte Auflösung am Ende → Zuschauer fühlen sich betrogen – [gpt.social](https://gpt.social/blog/how-to-script-short-form-videos-2026). → Unsere Auflösung (Zins-Umkehr) muss ein echter Knaller sein.
- Typische Fehlstarts laut [go-viral.app](https://www.go-viral.app/blog/hook-first-3-seconds/): „Hey guys, welcome back“, 2 s ohne Text/Ton, vage Neugier.

**Belegstärke – ehrlich:** Alle Quellen sind Marketing-Blogs. Prozentwerte (55 % Halten bei 3 s, 65 % Meta-Zahl, „3,4× Reichweite“) widersprechen sich und haben **keine Primärquelle**. Ich kann diese Zahlen nicht bestätigen. Belastbar ist nur die inhaltliche Übereinstimmung: offene Schleife + Reiz + Relevanz, Caption als Hook.

### Schnitt-Rhythmus
Empfehlungen schwanken stark: alle 2–4 s ([edicionvideopro.com](https://edicionvideopro.com/en/editing-for-platforms-video-marketing/pattern-interrupts-tiktok-retention-guide/)), 3–5 s, bis „alle 10–15 s“. Eine Blog-Zahl („alle 4 s → 58 % statt 41 % Retention“) ist **nicht überprüfbar**. Keine Quelle zu Fortschrittsbalken/Countdown-Psychologie gefunden – das ist hier **unbelegte Hypothese**, nicht Fakt.
**Entscheidung:** Ø 1,8–2,2 s wie bei unseren bisher besten Clips; Montage 0,45 s. Das ist hausinterne Erfahrung (lessons-log), nicht externe Studie.

### Format-Vorbilder für „eine Billion“
- Stapel/Paletten-Visualisierung ist der Klassiker ([laughingsquid](https://laughingsquid.com/?p=29554), [mining.com](https://mining.com/?p=886595)).
- „1 Mio $/Tag → über 2.700 Jahre“ lief 06/2026 als Clip ([uniladtech](https://www.uniladtech.com/news/video-shows-what-trillion-dollars-looks-like-musk-055088-20260616)) – deckt sich mit unserer eigenen Rechnung (2.738 Jahre).
- Tom Scotts Million-vs-Milliarde-Vergleich ist das bekannteste Muster ([flowingdata](https://flowingdata.com/?p=61100)).
- **Lücke, die wir besetzen:** Alle zeigen nur die *Größe*. Keiner zeigt, dass Ausgeben **mathematisch unmöglich** ist, weil die Zinsen schneller zulaufen. Das ist unser Alleinstellungsmerkmal und der Twist.
- `docs/trends/aktuell.md` (19.11.): „What If the World Aged 1 Trillion Years“ 117.359 Aufrufe in 57 s → Billion-Thema zieht. Gemieden werden soll „Preis/Zahl über dem Kopf“ – unser Fortschrittsbalken ist ein anderes Mittel, kein Preisschild über Köpfen.

---

## 2. Die 11 psychologischen Mittel (bewusst eingebaut)

| # | Mittel | Wo im Video |
|---|---|---|
| 1 | **Offene Schleife** ab Bild 1 (Balken bei 0,0000 %) | HUD durchgehend |
| 2 | **Zweite Person** („dein Konto“, „du“) – sofortige Relevanz | gesamtes Skript |
| 3 | **Unerledigte Aufgabe sichtbar** (Zeigarnik-Idee; Hypothese, unbelegt) | Balken + Zähler |
| 4 | **Running Gag mit fester Regel**: kaufen → Balken rührt sich nicht | car, more, mansion |
| 5 | **Dreierregel + Bruch**: 3× kaufen, dann „hör auf zu kaufen“ | → `throw` |
| 6 | **Musterbruch alle ~2 s** (neuer Ort, neue Größenordnung) | alle Szenen |
| 7 | **Präzise Zahlen** = Glaubwürdigkeit (0,00004 %, 2.738 Jahre) | Einblendungen |
| 8 | **Twist bei 72 %** (Zins-Umkehr) – die Auflösung der Schleife | `twist` ~47 s |
| 9 | **Umkehr des Running Gags**: Balken/Zähler laufen RÜCKWÄRTS | `reverse` |
| 10 | **Loop-Ende** + Kommentar-Köder („Could you? Comment.“) | `outro` |
| 11 | **Körper-Anker**: Zahl → Zeit/Höhe, was der Körper versteht | Jahre, Turm ins All |

---

## 3. Geprüfte Zahlen (selbst gerechnet, Herleitung im Repo nachvollziehbar)

Alle mit `python3` nachgerechnet am 03.12.2026, Basis 1 Billion = 1e12 $:

| Aussage | Herleitung | Ergebnis |
|---|---|---|
| 1 Billion Sekunden | 1e12 ÷ 31.556.952 s/Jahr | **31.689 Jahre** |
| 1 Mio $/Tag ausgeben | 1e12 ÷ 1e6 = 1e6 Tage ÷ 365,2425 | **2.738 Jahre** |
| 1.000 $/Sekunde | 1e12 ÷ 1e3 = 1e9 s | **31,7 Jahre** |
| Stapel 100-$-Scheine | 1e10 Scheine × 0,1092 mm | **1.092 km** (≈ 2,7× ISS-Bahn 408 km) |
| Gewicht | 1e10 Scheine × 1 g | **10.000 Tonnen** |
| Zins 4 % p. a. | 4e10 $/Jahr ÷ 365,2425 | **109,5 Mio $/Tag** = **1.268 $/Sekunde** |
| Supersportwagen 400.000 $ | 4e5 ÷ 1e12 | **0,00004 %**; davon 2,5 Mio Stück |
| Villa 100 Mio $ | 1e8 ÷ 1e12 | **0,01 %** |
| Pro Mensch (8,2 Mrd) | 1e12 ÷ 8,2e9 | **122 $** |

**Quellen für die Schein-Maße:** Gewicht ≈ 1 g je Schein laut [BEP-FAQ](https://www.bep.gov/currency/faqs). Dicke 0,0043 Zoll stammt aus einem **archivierten** BEP-FAQ von 2004 ([webharvest.gov](https://webharvest.gov/peth04/20041015012917/http://www.moneyfactory.com/section.cfm/19)); auf der heutigen BEP-Seite nicht gefunden → **im Video als „etwa“ formulieren**, Turmhöhe ist eine Näherung.

**Kennzeichnung:** Der Zinssatz 4 % ist eine **Annahme**, kein Fakt – im Video als „at four percent“ gesprochen, also als Bedingung erkennbar. Preise (Wagen, Villa, Yacht) sind **runde Beispielwerte**, keine Marktpreise; im Skript mit „say“/runden Zahlen formuliert.

---

## 4. Drehbuch (Englisch, ~156 Wörter, Ziel 65–68 s inkl. End-Card)

Zahlen als **Wörter** schreiben (Whisper-Lesson tausch/schnecken). Kein Eigenname. Erzähler: ein Sprecher, trocken-selbstsicher, wird zum Ende hin kälter.

| Szene | Zeit ca. | Text | Einblendung |
|---|---|---|---|
| `hook` | 0,0–5,5 | „A trillion dollars just hit your account. Spend every cent, and it's yours. Easy, right?“ | Balken **0.0000 %** erscheint |
| `car` | 5,5–11 | „Supercar. Four hundred grand. Watch the bar.“ ‖ „Zero point zero zero zero zero four percent.“ | **0.00004 %** |
| `more` | 11–16,5 | „Buy a thousand of them. Nothing. Buy the factory that makes them.“ | **×1,000** |
| `mansion` | 16,5–23 | „A hundred million dollar mansion. A half billion dollar yacht. Your own island.“ | **0.06 %** |
| `check` | 23–28 | „Add it all up. You've spent zero point one percent. You're not even trying.“ | **0.1 %** |
| `montage` | 28–32 | *(ohne Sprache, 4 s, Musik voll, Schnitt 0,45 s)* | Kaufrausch |
| `throw` | 32–38 | „Fine. Stop buying. Just burn it. A million dollars a day, every single day.“ | **1 Mio/Tag** |
| `years` | 38–45 | „You'd be spending for two thousand seven hundred years. Rome wasn't built yet.“ | **2,738 YEARS** |
| `twist` | 45–53 | „But here's the part nobody tells you. That money sits in a bank. At four percent, it earns a hundred nine million a day.“ | **+$109M / DAY** |
| `reverse` | 53–59 | „You spend one million. You earn a hundred nine. The bar goes backwards.“ | Balken läuft **rückwärts** |
| `trap` | 59–64 | „You can't spend it. You'll die richer than the day you got it.“ | Zähler steigt |
| `outro` | 64–67 | „That's not wealth. That's a life sentence. Could you spend it?“ | End-Card + Kommentar |

**Hook-Caption für Stumm-Zuschauer (Bild 1, Pflicht):** `$1,000,000,000,000` groß, darunter `SPEND IT ALL`.
**Cover (erste 0,5 s):** Text „CAN YOU SPEND IT?“

---

## 5. Bild, Farben, Schnitt

**Stil: 3D** (Bau-Kit `src/episode/kit/`, Klotzfigur „YOU“ wie `zeitweltSets.Klotz`) + **2D-HUD** darüber (`EpisodeConfig.hud2d` / eigenes Overlay). Begründung ins Feld `style`: Größenordnungen (Stapel, Paletten, Turm ins All, Figur winzig davor) wirken nur räumlich; der Balken braucht eine flache Ebene.

**Farb-Skript (3 Akte, `COLOR_SCRIPT`/`gradeOf` in `kit/motion.tsx`):**
1. **Akt 1 (hook–check):** kaltes Dunkelblau/Schwarz, einziger warmer Reiz = **Geld-Grün** (#19E57A) als Leuchten. Kontrast maximal → scroll-stoppend.
2. **Akt 2 (montage):** Gold/Warm, volle Sättigung = Kaufrausch.
3. **Akt 3 (twist–outro):** **Rot** (#FF2D3F) – aus Gier wird Falle. Der Farbumschlag markiert den Twist zusätzlich.

**HUD (durchgehend, oberes Drittel):** Balken „SPENT“ + Zähler „BALANCE $…“. Der Balken ist der Running Gag und das Retention-Werkzeug.

**Schnitt:** Ø 1,8–2,2 s, max 3,5 s; Montage 0,45 s. Whip-Pan bei Ortswechsel, ein Match-Cut (Autorad → Münze), harter Schnitt sonst. Jeder Schnitt mit Klang (Muster `scripts/tausch_cuts.py`).

**Sets (mind. 8 Bildwelten):** Konto-Bildschirm → Autohaus → Fabrikhalle → Villa/Yacht/Insel → Geld-Palettenlager → Montage (schnelle Folge) → Verbrennungs-Ofen/Geldregen → Turm aus Geld ins All → Bank-Tresor → Grabstein/Konto.

---

## 6. Ton

- **Stimme:** ElevenLabs (Engine `elevenlabs` in `make_episode.py`, Text to Dialogue, Modell `eleven_v4`). **Neue Erzählerstimme wählen** – nicht DRE/TAY (das sind Figuren des TRX-Clips). Kandidaten über `creative_list_voices` mit einfachem Suchtext (Filter liefern oft 0 Treffer!). Favorit aus der Bibliothek: **„Ethan Hayes – Youthful YouTube Narration Voice American Millennial Male“ `PdSH3mOO4UIY0uOj5QWx`** („deep, warm tone, subtle vocal fry, raspy edge, perfect for TikTok/YouTube Shorts“). 2–3 Kandidaten mit dem Hook-Satz testen und per `earshot realness` (p_real) + Tonhöhe entscheiden.
- **Musik:** eigenes Preset, dunkel-treibend, Moll, 808 + Hi-Hats, Geld-/Kassen-Klang; Drop auf den Twist (≈ 45 s) und Montage voll. Preset `drill` in `scripts/music.py` existiert und passt (145 BPM Half-Time) – oder neue Variante. Nie fremde Melodie.
- **Klang-Motive:** Kassen-„ka-ching“ bei jedem Kauf, tiefer Basstreffer beim Twist, Zähler-Ticken im HUD.
- **Ziel:** −14 LUFS, True Peak ≤ −1 dBFS. Nach `finalize.sh` zusätzlich EQ −3,5 dB @ 6 kHz + 4×-überabgetasteter `alimiter` (Lesson TRX 6).

---

## 7. Produktionsregeln (aus lessons-log, gelten hier)

1. Länge **vorher** aus Wortzahl schätzen: natürliche ElevenLabs-Stimmen ≈ 2,2–2,5 W/s inkl. Pausen → 156 W ≈ 64 s. **Nie nachträglich beschleunigen** (klingt sonst nach Roboter).
2. Keine Notiztexte in API-Felder wie `settings` (→ 422).
3. 3D-Gegenlicht braucht Fülllicht von vorn, sonst Silhouetten.
4. Kontaktabzug: `CHROME_PATH=/opt/pw-browsers/chromium_headless_shell`; Render mit `--browser-executable` auf denselben Pfad, `--concurrency=4` (nicht mehr als `nproc`). 67 s 3D ≈ 33 Min.
5. Zahlen im Skript als Wörter → Whisper-Abgleich ≥ 98 %.
6. Prüfung: Kontaktabzug alle 1,5 s **vor** dem Render; Endkontrolle am MP4 alle 3 s.
7. Audit `docs/audit-trillion.md` nach Muster `docs/audit-2026-11-20.md`, **jede Zeile ≥ 9**, Hook zuerst. Darunter → nacharbeiten, nicht freigeben.

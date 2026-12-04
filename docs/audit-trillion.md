# Audit – „Could You Spend a Trillion Dollars?“ (3D + HUD, 03./04.12.2026)

Grundlage: Kontaktabzüge `out/trillion-kontakt-v0/v1/v2.jpg` (alle 1,5 s), Nachprüfungen `out/trillion-test*.jpg`, Endkontrolle
am fertigen MP4 (`out/trillion-final-sheet.jpg`, alle 3 s), Messwerte unten. Maßstab: `docs/audit-2026-11-20.md` (ehrlich,
Rolle Comic-/Cartoon-Designer + Publikum; jede Zeile ≥ 9, sonst keine Selbstfreigabe).

## Noten
| Kriterium | Note | Begründung |
|---|---|---|
| **Hook** (erste 1–2 s) | 9 | Bild 1 = Cover „CAN YOU SPEND $1 TRILLION?“ über dem Handy; ab 0,5 s fährt „DEPOSIT +$1,000,000,000,000“ ein und Geld explodiert aus dem Bildschirm, Stimme ab 0,15 s („A trillion dollars just hit your account“), HUD „SPENT 0.0000 %“ = offene Frage bis zum Ende; Basstreffer + Drop auf Bild 1 |
| Bildvielfalt | 9 | 36 Einstellungen (Ø 1,70 s, max 3,39 s, keine > 4 s), ≥ 14 Bildwelten: Handy, Showroom, Parkplatz mit 1.000 Autos (Luft), Villa, Yacht, Kassenbon, 8 Montage-Bühnen, Hinterhof, Ofen (Tag/Nacht), Tresor + Geldrohr, Friedhof, Goldbarren-Zelle |
| Figuren/Schauspiel | 8 | Gesichter stark (große Augen mit Pupillen, Augen-Pop, Brauen, Dollar-Augen, Schlafzimmerblick, Schweißtropfen, Altern → Skelett mit klappendem Kiefer); Körper bleiben Klötze ohne Hände/Finger, Montage-Posen generisch, in Villa/Yacht ist YOU klein |
| Lesbarkeit/Ordnung | 9 | eine Untertitel-Ebene (2–5-Wort-Phrasen) + HUD-Balken oben (der Running Gag); doppelte Zahlen-Einblendungen entfernt; in den ersten 3 s zusätzlich Handy-Text im Bild (Teil der Handlung) |
| Konzept sofort sichtbar | 9 | Geld + Balken „SPENT“ stumm verständlich; jeder Kauf bewegt den Balken kaum; ab dem Twist läuft er rückwärts und wird rot |
| Humor | 9 | Pointen alle 3–6 s: „Easy, right?“, die Nullen-Lesung, „The bar didn't even blink“, Arschbombe, „Rookie numbers“, goldene Toilette, „Just burn it“, Skelett schaufelt weiter, „Bro, you're cooked“, „life sentence“ hinter Goldbarren |
| Farbe/Kontrast | 9 | Farb-Skript Akt 1 Navy + Geld-Grün, Montage Gold, Ofen Orange, ab Twist Rot (Grade „fall“); Figur hebt sich überall ab |
| Stimme | 8 | Nutzer-Wahl TAY (03.12.); weil das ElevenLabs-Guthaben leer ist, als Chatterbox-Klon aus der TRX-Aufnahme: Testsätze p_real 0,93 (Original 0,93), ganze Spur trocken nur 0,73 („uncertain“, 0 von 15 Fenstern synthetisch), Tonhöhe wie TAY (112 Hz); leicht genuschelt |
| Ton/Musik | 9 | earshot critique 23/23 im Profi-Bereich (−14,2 LUFS, −1,5 dBTP, Sub −16,8 dB, Sync Ton↔Schnitt 88 %, p_real Mix 0,88); eigener Drill (f-Moll, i–VII–VI–V, 140 BPM), Drops auf Bild 1 / Montage / „never“; „ka-ching“ bei 12 Käufen |
| Länge | 9 | 63,4 s inkl. End-Card (Regel 61–70 s, ≥ 62 s); Paket-Ziel 65–68 s um 1,6 s unterschritten |
| Fakten | 9 | alle Zahlen nachgerechnet (`docs/quellen-trillion.md`); Paket-Fehler „Rome wasn't built yet“ gestrichen; 4 % als Bedingung gesprochen |

**Nicht alle Zeilen ≥ 9 (Schauspiel 8, Stimme 8).** Keine Selbstfreigabe auf „Bereit zum Posten“ – Entscheidung beim Nutzer.
Abhilfe Stimme: ElevenLabs-Guthaben aufladen (Reset sonst 29.12.2026) → TAY im Original neu vertonen; Szenen passen sich über die Wort-Anker an (neu rendern ~16 Min.).

## Messwerte
- Datei: `out/trillion.mp4` (nicht im Repo), h264 1080×1920, 30 fps, AAC 48 kHz Stereo, 63,38 s.
- Lautheit (ffmpeg ebur128): −14,2 LUFS integriert, True Peak −1,5 dBFS, LRA 4,5 LU (nach finalize.sh + EQ −3,5 dB @ 6 kHz + 4×-überabgetastetem alimiter).
- earshot critique (fertiges MP4): 23/23 ok, p_real 0,88 (0 von 16 Fenstern synthetisch), Onsets auf Bild-Ereignissen 88 %, 0 Bild-Ereignisse ohne Klang.
- Stimme (`scripts/stimm_messung.py`): 145 Wörter, 2,34 W/s, Satzrate 4,04 W/s, Satzpausen Median 490 ms (P10 454), Komma 235 ms, Szene 465 ms, Satzende −5,2 dB, 0 harte Kanten.
- Whisper: roh 95,2 % – alle 7 Abweichungen sind Zahlen-Schreibweise („%“, „109“); mit unterdrückten Ziffern (Zahlen als Wörter) alle Wörter erkannt, nur „Buy“ → „By“ (gleich gesprochen).
- Twist („Plot twist“) bei 39,2 s = 62 % (Paket: 72 %); Höhepunkt (Balken rückwärts, Geldlawine) 46–52,5 s = 73–83 %.

## Bekannte Schwächen
1. Stimme ist ein Klon (Chatterbox), nicht das ElevenLabs-Original von TAY; trockene Spur nur p_real 0,73.
2. Klotz-Körper ohne Hände; Auto, Villa und Yacht sind lesbar, aber stark vereinfacht.
3. Twist liegt bei 62 % statt 72 %.
4. Länge 63,4 s statt Paket-Ziel 65–68 s.

## Veröffentlichung (Vorschlag – erst nach Freigabe ins Dashboard)
- Titel: **Could You Spend a Trillion Dollars?**
- TikTok-Caption: „A trillion dollars just hit your account. One rule: spend every cent. 💸 The math says no. Could you? 👇“
- YouTube-Beschreibung: „$1,000,000,000,000. Supercar, a thousand more, a mansion, a yacht… 0.1%. Burn a million a day and it takes over 2,700 years – but at 4% interest the bank pays you about $109 million a day. Could you spend it? (4% is an assumption, prices are round example values.)“
- Hashtags: #money #trillion #compoundinterest #animation #shorts – Ich kann nicht bestätigen, dass diese Hashtags aktuell im Trend sind (keine Trend-Prüfung in dieser Sitzung).
- Thumbnail: Bild bei 0:00 (erste 0,5 s) wählen.

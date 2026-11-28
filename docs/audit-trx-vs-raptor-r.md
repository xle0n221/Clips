# Audit – TRX vs Raptor R (3D-Cartoon, 28.11.2026)

Grundlage: Kontaktabzüge `out/trx-sheet1.jpg` (45 Bilder, alle 1,5 s), Nachprüfung der Fehlerstellen (`out/trx-sheet2/3.jpg`), Endkontrolle am fertigen MP4 (`out/trx-final-sheet.jpg`, alle 3 s), Messwerte unten. Maßstab wie `docs/audit-2026-11-20.md` (ehrlich, 1–10).

## Noten
| Kriterium | Note | Begründung |
|---|---|---|
| **Hook** (erste 1–2 s) | 8 | Cover „720 VS 702“ + Kompressor-Riemen + 808-Drop + Motor in 0,8 s; der Kompressor ist im dunklen Showroom nur schwer zu erkennen, der Konflikt wird erst mit A's erster Zeile klar |
| Bildvielfalt | 9 | 5 Orte (Feldweg, Schlamm, Strand, Stadt, Showroom) + Montage (8 Einstellungen) + Zeitlupe; Schnitt alle ~1,5–2 s |
| Figuren/Schauspiel | 8 | Mimik (Lider, Grinsen, Grillz), Sprünge, Schulterzucken; Klotzfiguren bleiben steif, Lippen nur grob synchron |
| Lesbarkeit/Ordnung | 9 | eine Untertitel-Ebene (Serif, Wort für Wort) + Stat-Karte oben; Stat-Karten jetzt über den Köpfen |
| Konzept sofort sichtbar | 9 | orange vs. schwarz, Zahlen als Karten – auch stumm verständlich |
| Humor | 8 | Roast-Pingpong, „That's a L“, „on my mama“; nach der Kürzung fehlen die Bild-Gags (Bilderrahmen/Museum) |
| Farbe/Kontrast | 9 | Gegenlicht-Sonnenuntergang, Neon-Stadt, Showroom; Fülllicht nach Kontaktabzug 1 ergänzt |
| Stimme/Ton | 9 | ElevenLabs v4, earshot p_real 0,97–0,98 (Hörprobe), Mix p_real 0,80, Sprache vor Musik (Speech 0,69 / Music 0,52) |
| Länge | 9 | 67,4 s (Nutzer-Grenze 68 s) |

**Nicht alle Zeilen ≥ 9 (Hook, Schauspiel, Humor = 8).** Keine Selbstfreigabe auf „Bereit zum Posten“ – Entscheidung beim Nutzer.

## Messwerte (Endkontrolle)
- ffprobe: h264 1080×1920, 30 fps, AAC 48 kHz, 67,42 s, 58,2 MB
- Lautheit: −14,5 LUFS integriert, Spitze −3,5 dBFS (nach EQ + 4×-Limiter; finalize.sh allein ergab +0,8 dBFS)
- earshot Mix (vor Mastering): −14,8 LUFS, p_real 0,80, 1 von 17 Fenstern synthetisch (End-Card-Glocke)
- Whisper-Abgleich Dialog: 124/132 Wörter direkt getimt
- Teil-Piep: „fu…“ / „shi…“ hörbar, Rest gepiept (per Spektrum geortet)

## Bekannte Schwächen
1. Kalt-Start (0–0,8 s) dunkel; Kompressor nicht sofort lesbar.
2. Letzte Nahaufnahme B („Comment who wins“) schneidet die Stirn an.
3. Montage-Flamme wirkt wie ein Rohr.
4. Lippen nur aus Wortzeiten, keine Laut-Formen.

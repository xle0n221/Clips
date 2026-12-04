# Quellen + Rechnungen – „Could You Spend a Trillion Dollars?“ (03.12.2026)

Grundlage: `docs/paket-trillion.md` Abschnitt 3 (Zahlen dort am 03.12.2026 mit `python3` gerechnet). Alle Werte unten am
03.12.2026 in dieser Sitzung **erneut** gerechnet (Python, Basis 1 Billion = 1e12 $, Jahr = 365,2425 Tage).

## Gesprochene Zahlen

| Aussage im Video | Herleitung | Ergebnis | Status |
|---|---|---|---|
| „Supercar. Four hundred grand“ → „zero point zero zero zero zero four percent“ | 4e5 / 1e12 × 100 | 0,00004 % | gerechnet; Preis = runder Beispielwert, kein Marktpreis |
| „Buy a thousand of them“ (Balken 0,04 %) | (1 + 1.000) × 4e5 = 4,004e8 → / 1e12 | 0,04004 % | gerechnet |
| Villa 100 Mio, Yacht 500 Mio → „Add it all up. Zero point one percent“ | 4,004e8 + 1e8 + 5e8 = 1,0004e9 → / 1e12 | 0,10004 % ≈ 0,1 % | gerechnet; Preise = runde Beispielwerte |
| „A million dollars a day … over two thousand seven hundred years“ | 1e12 / 1e6 = 1e6 Tage / 365,2425 | 2.737,9 Jahre (mit Rest nach den Käufen ≈ 998 Mrd: 2.732 Jahre) | gerechnet → „over 2,700“ stimmt in beiden Fällen |
| „You'd be dead for most of them“ | 2.732 Jahre ≫ jede Lebensspanne | – | Folgerung |
| „At four percent interest, your bank pays you a hundred and nine million a day“ | 1e12 × 0,04 / 365,2425 | 109,5 Mio $/Tag (mit 998 Mrd: 109,3 Mio) | **Annahme 4 % p. a.** (als Bedingung gesprochen) |
| „You burn one million. You earn a hundred and nine.“ | 1 Mio vs. 109 Mio pro Tag | netto +108 Mio/Tag | gerechnet unter der Annahme |
| „You'll die richer than the day you got it“ | Zins > Ausgaben → Kontostand wächst | – | Folgerung unter der Annahme (1 Mio/Tag, 4 %) |

## Nur im HUD (nicht gesprochen)

- Montage: 8 Käufe à 125 Mio $ (ohne Preise im Bild) → nach der Montage 2.000.400.000 $ ausgegeben (0,20 %). Fiktive Summe, nicht als Tatsache gesprochen.
- Twist-Zeitraffer bis „YEAR 50“ am Ende der Friedhofs-Szene: B(d) = B0·(1+r)^d − 1e6·((1+r)^d − 1)/r mit r = 0,04/365,2425,
  B0 = 997.999.600.000 $ (1 Billion − 2.000.400.000 $ Käufe) → nach 1 Tag 998.107.897.204 $, nach 1 Jahr 1.038.326.504.491 $,
  nach 10 Jahren 1.484.248.603.760 $, nach 50 Jahren (18.262 Tage) 7.315.036.039.021 $ („SPENT −631,5 %“, so im HUD). Annahme: 4 % p. a., täglich gutgeschrieben und stehen gelassen.
  Ich kann nicht bestätigen, dass eine Bank 4 % auf 1 Billion zahlen würde – es ist ein Gedankenexperiment.

## Gestrichen gegenüber dem Paket (Grund)

1. **„Rome wasn't built yet.“** – falsch. 2.738 Jahre vor Ende 2026 ≈ 712 v. Chr.; die überlieferte Gründung Roms ist
   753 v. Chr. (Varros Zählung, laut Britannica am Ende der Republik allgemein anerkannt):
   https://www.britannica.com/topic/chronology/Sources-used-by-Roman-historians ,
   https://www.britannica.com/place/ancient-Rome/Romes-foundation-myth . Archäologisch sind Siedlungen auf den Hügeln
   noch älter (10. Jh. v. Chr., laut https://www.historytoday.com/archive/months-past/foundation-rome – Sekundärquelle).
   → Ersetzt durch „You'd be dead for most of them.“
2. **„Buy the factory that makes them“, „Your own island“** – ohne Preis wäre die Summe „0,1 %“ nicht prüfbar.
3. **„You can't spend it“** – nur unter der Bedingung 1 Mio/Tag richtig (wer > 109 Mio/Tag ausgibt, wird das Geld los)
   → „Bro, you're cooked“ (Pointe statt Absolutaussage).

## Nicht verwendet

Stapelhöhe/Gewicht der Scheine (Paket: 1.092 km, 10.000 t) kommen im Video nicht vor.

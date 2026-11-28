"""TRX vs Raptor R (28.11.2026): Zeitplan nach make_episode.py fertigstellen.

- Kalt-Start: Szene `intro` (0 … INTRO_S), Stimme beginnt danach (voice.wav vorn mit Stille aufgefüllt, alle Zeiten verschoben)
- Montage: die 5-s-Pause vor b3 (pauseBeforeMs) wird eigene Szene `montage` (a3 endet MONTAGE_GAP_S nach seinem letzten Wort)
- Zeitlupe: Szene `slowmo` (SLOWMO_S) nach b6, danach End-Card (endCard.seconds)
Aufruf: .venv/bin/python scripts/trx_timeline.py   (idempotent über out/trx-raptor-orig/*)
"""
from __future__ import annotations

import json
import shutil
from pathlib import Path

import numpy as np
import soundfile as sf

ROOT = Path(__file__).resolve().parent.parent
D = ROOT / "public" / "episodes" / "trx-raptor"
ORIG = ROOT / "out" / "trx-raptor-orig"
INTRO_S = 1.0
MONTAGE_GAP_S = 0.35
MONTAGE_S = 5.0
SLOWMO_S = 4.5


def main() -> None:
    ORIG.mkdir(parents=True, exist_ok=True)
    for n in ("voice.wav", "timeline.json", "captions.json"):
        if not (ORIG / n).exists():
            shutil.copy(D / n, ORIG / n)
    tl = json.loads((ORIG / "timeline.json").read_text())
    caps = json.loads((ORIG / "captions.json").read_text())
    y, sr = sf.read(ORIG / "voice.wav", dtype="float32")
    first = tl["scenes"][0]["startMs"]
    shift = round(INTRO_S * 1000 - first)
    y = np.concatenate([np.zeros(int(sr * shift / 1000), np.float32), y])
    for c in caps:
        c["startMs"] += shift
        c["endMs"] += shift
    for c in tl["cues"]:
        c["atMs"] += shift
    sc = [{**s, "startMs": s["startMs"] + shift, "endMs": s["endMs"] + shift} for s in tl["scenes"]]
    # Montage zwischen a3 und b3
    ia3 = next(i for i, s in enumerate(sc) if s["id"] == "a3")
    b3 = sc[ia3 + 1]
    last = max(c["endMs"] for c in caps if sc[ia3]["startMs"] <= c["startMs"] < sc[ia3]["endMs"])
    m0 = round(last + MONTAGE_GAP_S * 1000)
    m1 = round(m0 + MONTAGE_S * 1000)
    delta = m1 - b3["startMs"]  # Pause genau auf 5 s Montage bringen
    if delta:
        cut = int(sr * b3["startMs"] / 1000)
        y = np.concatenate([y[:cut], np.zeros(int(sr * delta / 1000), np.float32), y[cut:]]) if delta > 0 else np.concatenate([y[: cut + int(sr * delta / 1000)], y[cut:]])
        for c in caps:
            if c["startMs"] >= b3["startMs"]:
                c["startMs"] += delta
                c["endMs"] += delta
        for c in tl["cues"]:
            if c["atMs"] >= b3["startMs"]:
                c["atMs"] += delta
        for s in sc[ia3 + 1:]:
            s["startMs"] += delta
            s["endMs"] += delta
    sc[ia3]["endMs"] = m0
    sc.insert(ia3 + 1, {"id": "montage", "startMs": m0, "endMs": m1})
    # letzte Dialog-Szene endet kurz nach ihrem letzten Wort, dann Zeitlupe
    lastw = max(c["endMs"] for c in caps)
    sc[-1]["endMs"] = round(lastw + 300)
    s0 = sc[-1]["endMs"]
    sc.append({"id": "slowmo", "startMs": s0, "endMs": round(s0 + SLOWMO_S * 1000)})
    sc.insert(0, {"id": "intro", "startMs": 0, "endMs": sc[0]["startMs"]})
    tl["scenes"] = sc
    end_card = (tl.get("endCard") or {}).get("seconds", 3)
    tl["durationMs"] = round(sc[-1]["endMs"] + end_card * 1000)
    n = int(sr * tl["durationMs"] / 1000)
    y = np.concatenate([y, np.zeros(max(0, n - len(y)), np.float32)])[:n]
    sf.write(D / "voice.wav", y, sr)
    (D / "captions.json").write_text(json.dumps(caps, indent=1) + "\n")
    (D / "timeline.json").write_text(json.dumps(tl, indent=1) + "\n")
    for s in sc:
        print(f"  {s['id']:<8} {s['startMs'] / 1000:6.2f} – {s['endMs'] / 1000:6.2f}  ({(s['endMs'] - s['startMs']) / 1000:4.2f} s)")
    print(f"Gesamt {tl['durationMs'] / 1000:.2f} s inkl. End-Card {end_card} s")


if __name__ == "__main__":
    main()

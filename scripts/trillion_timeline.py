"""Trillion (03.12.2026): Zeitplan nach make_episode.py (+ Pausen) fertigstellen.

- Montage: die Pause vor `throw` (Drehbuch `pauseBeforeMs`) wird eigene Szene `montage` (check endet 0,35 s nach
  seinem letzten Wort, Montage bis zum Start von throw).
- Farb-Skript (Paket Abschnitt 5): `act` je Szene – Montage Gold („glory“), ab dem Twist Rot („fall“).
Idempotent (ist `montage` schon da, werden nur die Akte gesetzt).
Aufruf: .venv/bin/python scripts/trillion_timeline.py
"""
from __future__ import annotations

import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
D = ROOT / "public" / "episodes" / "trillion"
GAP_S = 0.35
ACTS = {"montage": "glory", "twist": "fall", "reverse": "fall", "trap": "fall", "outro": "fall"}


def main() -> None:
    tl = json.loads((D / "timeline.json").read_text())
    caps = json.loads((D / "captions.json").read_text())
    sc = tl["scenes"]
    if not any(s["id"] == "montage" for s in sc):
        i = next(k for k, s in enumerate(sc) if s["id"] == "check")
        chk, thr = sc[i], sc[i + 1]
        last = max(c["endMs"] for c in caps if chk["startMs"] <= c["startMs"] < chk["endMs"])
        m0 = round(last + GAP_S * 1000)
        sc.insert(i + 1, {"id": "montage", "startMs": m0, "endMs": thr["startMs"]})
        chk["endMs"] = m0
        print(f"Montage {m0 / 1000:.2f}–{thr['startMs'] / 1000:.2f} s ({(thr['startMs'] - m0) / 1000:.2f} s)")
    for s in sc:
        if s["id"] in ACTS:
            s["act"] = ACTS[s["id"]]
        else:
            s.pop("act", None)
    (D / "timeline.json").write_text(json.dumps(tl, indent=1) + "\n")
    print("Szenen:", ", ".join(f"{s['id']} {s['startMs'] / 1000:.2f}" for s in sc))


if __name__ == "__main__":
    main()

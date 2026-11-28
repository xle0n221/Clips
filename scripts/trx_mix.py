"""TRX vs Raptor R (28.11.2026): kompletter Ton – Stimme mit Teil-Piep, Drill-Musik (scripts/music.py „drill“),
Motor-Brüllen auf den 808-Drops, Whoosh auf jedem Schnitt. Schreibt out/trx-raptor-mix.wav (48 kHz, Stereo),
das nach dem stummen Render untergemischt wird (ffmpeg -map).

Aufruf: .venv/bin/python scripts/trx_mix.py
Flüche: Piep erst NACH dem Anlaut (CLAUDE.md 22.11.2026). Anlaut wird je Wort aus dem Pegel geortet (Whisper-Start
liegt je Aufnahme verschieden daneben, lessons-log), Stumm-Fenster je Fluch per Spektrum geortet (MUTE_MS), dort 1-kHz-Piep.
"""
from __future__ import annotations

import json
import sys
from pathlib import Path

import numpy as np
import soundfile as sf

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "scripts"))
import music  # noqa: E402

D = ROOT / "public" / "episodes" / "trx-raptor"
SR = 48000
CURSES = ("fuck", "shit")
# Per Spektrum geortet (Vertonung 28.11.2026, natürliche Stimmen), relativ zum Whisper-Wortstart in ms: stumm von … bis.
# fuck: f −100…−40, Vokal ab −20 → stumm ab +20 („fu…“ hörbar). shit: sh 0…+100, Vokal ab +120 → stumm ab +130 („shi…“).
MUTE_MS = {"fuck": (20, 115), "shit": (130, 195)}

# Schnitt-Anker wie in src/episode/scenes/trx.tsx (Wort, Anteil, n-tes Vorkommen) – für die Whooshes
CUTS = {
    "a1": [("on", 0.4, 1), ("TRX", 0.6, 1), ("fuck", 0.85, 1)],
    "b1": [("TRX", 0.4, 1), ("shit", 0.68, 1)],
    "a2": [("Raptor", 0.3, 1), ("your", 0.6, 1), ("That's", 0.85, 1)],
    "b2": [("on", 0.55, 1), ("Where", 0.75, 1)],
    "a3": [("But", 0.3, 1), ("floats", 0.65, 1), ("bang", 0.9, 1)],
    "b3": [("so", 0.45, 1), ("Nobody", 0.62, 1)],
    "a4": [("we", 0.6, 1)],
    "b4": [("bum", 0.45, 1), ("Take", 0.6, 1)],
    "a5": [("I'm", 0.35, 1), ("I'm", 0.65, 2)],
    "b5": [("Edmunds", 0.4, 1), ("cooked", 0.72, 1)],
    "a6": [("Done", 0.3, 1), ("museum", 0.58, 1), ("frame", 0.85, 1)],
    "b6": [("we", 0.35, 1), ("Comment", 0.7, 1)],
}


def norm(t: str) -> str:
    return "".join(ch for ch in t.lower() if ch.isalnum())


def _filt(x, gain_fn):
    """FFT-Filter wie scripts/music.py, aber bei 48 kHz."""
    m = 1 << int(np.ceil(np.log2(len(x) + SR // 8)))
    f = np.fft.rfftfreq(m, 1 / SR)
    return np.fft.irfft(np.fft.rfft(x, m) * gain_fn(f), m)[: len(x)]


def lp(x, fc, o=2):
    return _filt(x, lambda f: 1 / np.sqrt(1 + (f / fc) ** (2 * o)))


def hp(x, fc, o=2):
    return _filt(x, lambda f: 1 / np.sqrt(1 + (fc / np.maximum(f, 1e-3)) ** (2 * o)))


def bp(x, lo, hi, o=2):
    return hp(lp(x, hi, o), lo, o)


def place(buf, x, at, gain=1.0):
    i = int(round(at * SR))
    if i >= len(buf):
        return
    if i < 0:
        x, i = x[-i:], 0
    x = x[: len(buf) - i]
    buf[i:i + len(x)] += x * gain


def engine_roar(dur=1.4, seed=1, f0=38, f1=130):
    """Eigener V8-Kompressor-Sound: Zündimpulse (Grundfrequenz steigt mit der Drehzahl), Ansauggeräusch, Kompressor-Heulen."""
    rng = np.random.default_rng(seed)
    t = np.arange(int(dur * SR)) / SR
    u = t / dur
    rpm = f0 + (f1 - f0) * (1 - np.exp(-u * 4)) - 18 * np.maximum(0, u - 0.75) / 0.25  # hoch, am Ende Gas weg
    ph = np.cumsum(rpm) / SR
    pulses = np.sin(2 * np.pi * ph) + 0.6 * np.sin(4 * np.pi * ph + 0.3) + 0.35 * np.sin(6 * np.pi * ph + 1.1) + 0.25 * np.sign(np.sin(2 * np.pi * ph * 0.5))
    burble = lp(rng.standard_normal(len(t)), 300) * (0.5 + 0.5 * np.sin(2 * np.pi * ph * 0.5))
    body = np.tanh(2.2 * (pulses * 0.5 + burble * 0.6))
    whine = np.sin(2 * np.pi * np.cumsum(rpm * 22) / SR) * 0.12 * np.clip(u * 3, 0, 1)
    intake = bp(rng.standard_normal(len(t)), 600, 3000) * 0.12
    env = np.minimum(1, t / 0.03) * np.minimum(1, (dur - t) / 0.35)
    return lp(body + whine + intake, 6000) * env


def whoosh(dur=0.26, seed=0):
    rng = np.random.default_rng(seed)
    t = np.arange(int(dur * SR)) / SR
    n = rng.standard_normal(len(t))
    out = np.zeros_like(n)
    edges = np.linspace(0, len(t), 6).astype(int)
    for k in range(5):
        a, b = edges[k], edges[k + 1]
        out[a:b] = bp(n, 400 + 500 * k, 1500 + 1400 * k)[a:b]
    return out * np.sin(np.pi * t / dur) ** 2


def main() -> None:
    tl = json.loads((D / "timeline.json").read_text())
    caps = json.loads((D / "captions.json").read_text())
    total = tl["durationMs"] / 1000
    n = int(total * SR)
    v, vsr = sf.read(D / "voice.wav", dtype="float32")
    if v.ndim > 1:
        v = v.mean(axis=1)
    v = np.interp(np.arange(n) / SR, np.arange(len(v)) / vsr, v).astype(np.float64)
    scen = {s["id"]: s for s in tl["scenes"]}

    # --- Teil-Piep ---
    bleep = np.zeros(n)
    for c in caps:
        if not norm(c["text"]).startswith(CURSES):
            continue
        a = c["startMs"] / 1000
        lo, hi = MUTE_MS[next(k for k in CURSES if norm(c["text"]).startswith(k))]
        m0, m1 = a + lo / 1000, a + hi / 1000
        i0, i1 = int(m0 * SR), int(m1 * SR)
        ramp = int(0.008 * SR)
        g = np.ones(n)
        g[i0 - ramp:i0] = np.linspace(1, 0, ramp)
        g[i0:i1] = 0
        g[i1:i1 + ramp] = np.linspace(0, 1, ramp)
        v *= g
        tt = np.arange(i1 - i0) / SR
        tone = np.sin(2 * np.pi * 1000 * tt) * np.minimum(1, tt / 0.006) * np.minimum(1, (tt[-1] - tt) / 0.01)
        bleep[i0:i1] += tone * 10 ** (-17 / 20)
        print(f"Piep {c['text']!r}: Whisper-Start {a:.2f} s, stumm {m0:.2f}–{m1:.2f} s (Anlaut hörbar)")

    # --- Musik ---
    mstart, sstart = scen["montage"]["startMs"] / 1000, scen["slowmo"]["startMs"] / 1000
    mlen = scen["montage"]["endMs"] / 1000 - mstart
    end_dialog = sstart + scen["slowmo"]["endMs"] / 1000 - sstart
    plan = {"drops": [0.0, mstart, sstart], "full": (mstart, mstart + mlen), "calm": (sstart + 0.4, end_dialog), "outro": end_dialog}
    mus = music.render(total, "drill", 145, seed=music.seed_from("trx-raptor"), plan=plan)
    mus = np.interp(np.arange(n) / SR, np.arange(len(mus)) / music.SR, mus)
    if len(mus) < n:
        mus = np.concatenate([mus, np.zeros(n - len(mus))])
    # Pegelkurve: unter dem Dialog leise (−14 dB), Kalt-Start/Montage/Zeitlupe voll, End-Card klingt aus
    gdb = np.full(n, -14.0)
    for a, b in ((0, scen["intro"]["endMs"] / 1000), (mstart - 0.1, mstart + mlen), (sstart - 0.1, end_dialog)):
        gdb[int(a * SR):int(b * SR)] = 0.0
    k = int(0.12 * SR)
    gdb = np.convolve(np.pad(gdb, (k, k), mode="edge"), np.ones(2 * k + 1) / (2 * k + 1), "valid")[:n]
    fade = np.clip((total - np.arange(n) / SR) / 2.6, 0, 1)
    mus = mus * 10 ** (gdb / 20) * fade

    # --- Motor-Brüllen auf den Drops + in der Montage, Whooshes je Schnitt ---
    fx = np.zeros(n)
    for j, at in enumerate([0.0, mstart, mstart + mlen * 0.25, mstart + mlen * 0.84, sstart]):
        r = engine_roar(1.5 if j != 4 else 2.6, seed=j + 3, f1=150 if j else 120)
        if j == 4:  # Zeitlupe: tiefer, gedehnt
            r = lp(r, 1800)
        place(fx, r, at - 0.04, 10 ** ((-6 if j in (0, 1, 4) else -9) / 20))
    cuts = []
    for sid, lst in CUTS.items():
        s = scen[sid]
        t0, t1 = s["startMs"] / 1000, s["endMs"] / 1000
        cuts.append(t0)
        for w, frac, nth in lst:
            hits = [c for c in caps if t0 - 0.06 <= c["startMs"] / 1000 < t1 and norm(c["text"]) == norm(w)]
            cuts.append(hits[nth - 1]["startMs"] / 1000 if len(hits) >= nth else t0 + frac * (t1 - t0))
    cuts += [mstart + mlen * k / 8 for k in range(1, 8)] + [sstart, scen["slowmo"]["endMs"] / 1000]
    for i, ct in enumerate(sorted(set(round(c, 3) for c in cuts))):
        if ct < 0.5:
            continue
        place(fx, whoosh(0.26, i), ct - 0.06 - 0.13, 10 ** (-23 / 20))

    # --- Summe: Stimme Mitte, Musik/FX breit (Haas 12 ms) ---
    vox = v * 10 ** (2 / 20) + bleep
    bed = mus + fx
    d = int(0.012 * SR)
    left = vox + bed
    right = vox + np.concatenate([np.zeros(d), bed[:-d]])
    st = np.stack([left, right], axis=1)
    st = st / max(1e-9, np.abs(st).max()) * 0.89
    out = ROOT / "out" / "trx-raptor-mix.wav"
    sf.write(out, st.astype(np.float32), SR)
    print(f"Mix: {out.relative_to(ROOT)} ({total:.2f} s), {len(set(cuts))} Schnitt-Whooshes, Drops {[round(x, 2) for x in plan['drops']]}")


if __name__ == "__main__":
    main()

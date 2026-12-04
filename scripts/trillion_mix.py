"""Trillion (03.12.2026): kompletter Ton – Stimme (TAY-Klang), Drill-Musik (scripts/music.py „drill“) mit Drops auf Hook,
Montage und Twist, Kassen-„ka-ching“ bei jedem Kauf, Basstreffer, Platten-Stopp + Glitch am Twist, Ofen, Geldlawine,
Zähler-Ticken, Whoosh auf JEDEM Schnitt (Lesson tausch). Klänge aus der earshot-Klangbank (`earshot sfx render`, keine
Modelle, Cache out/trillion-sfx). Schreibt out/trillion-mix.wav (48 kHz, Stereo); wird nach dem stummen Render untergemischt.

Aufruf: .venv/bin/python scripts/trillion_mix.py
Schnitt-Anker = W()-Anker in src/episode/scenes/trillion.tsx (bei Änderung dort hier mitziehen).
"""
from __future__ import annotations

import json
import subprocess
import sys
from pathlib import Path

import numpy as np
import soundfile as sf

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "scripts"))
import music  # noqa: E402

D = ROOT / "public" / "episodes" / "trillion"
SFX = ROOT / "out" / "trillion-sfx"
SR = 48000
EARSHOT = [str(ROOT / ".venv-earshot" / "bin" / "python"), "-m", "earshot"]

CUTS = {
    "hook": [("One", 0.42, 1), ("Easy", 0.78, 1)],
    "car": [("Watch", 0.38, 1), ("Zero", 0.55, 1)],
    "more": [("The", 0.5, 1)],
    "mansion": [("half", 0.5, 1)],
    "check": [("Zero", 0.3, 1), ("Rookie", 0.62, 1)],
    "throw": [("Just", 0.3, 1), ("A", 0.55, 1)],
    "years": [("You'd", 0.55, 1)],
    "twist": [("At", 0.4, 1), ("hundred", 0.72, 1)],
    "reverse": [("earn", 0.38, 1), ("The", 0.68, 1)],
    "trap": [("You'll", 0.4, 1)],
    "outro": [("Could", 0.6, 1)],
}


def norm(t: str) -> str:
    return "".join(ch for ch in t.lower() if ch.isalnum())


def sfx(sound: str, **kw) -> np.ndarray:
    """Klang aus der earshot-Bank (mono, 48 kHz), zwischengespeichert."""
    SFX.mkdir(parents=True, exist_ok=True)
    tag = sound.replace("/", "_") + "".join(f"_{k}{v}" for k, v in sorted(kw.items()))
    p = SFX / f"{tag}.wav"
    if not p.exists():
        cmd = EARSHOT + ["sfx", "render", sound, "-o", str(p), "--sr", str(SR)]
        for k, v in kw.items():
            cmd += [f"--{k}", str(v)]
        subprocess.run(cmd, check=True, capture_output=True)
    x, sr = sf.read(p, dtype="float64")
    if x.ndim > 1:
        x = x.mean(axis=1)
    if sr != SR:
        x = np.interp(np.arange(int(len(x) * SR / sr)) / SR, np.arange(len(x)) / sr, x)
    return x / max(1e-9, np.abs(x).max())


def _filt(x, gain_fn):
    m = 1 << int(np.ceil(np.log2(len(x) + SR // 8)))
    f = np.fft.rfftfreq(m, 1 / SR)
    return np.fft.irfft(np.fft.rfft(x, m) * gain_fn(f), m)[: len(x)]


def lp(x, fc, o=2):
    return _filt(x, lambda f: 1 / np.sqrt(1 + (f / fc) ** (2 * o)))


def hp(x, fc, o=2):
    return _filt(x, lambda f: 1 / np.sqrt(1 + (fc / np.maximum(f, 1e-3)) ** (2 * o)))


def place(buf, x, at, db=0.0):
    i = int(round(at * SR))
    if i >= len(buf):
        return
    if i < 0:
        x, i = x[-i:], 0
    x = x[: len(buf) - i]
    buf[i:i + len(x)] += x * 10 ** (db / 20)


def splash(dur=0.9, seed=1):
    rng = np.random.default_rng(seed)
    t = np.arange(int(dur * SR)) / SR
    n = rng.standard_normal(len(t))
    body = lp(n, 2500) * np.exp(-t * 5) + hp(n, 3000) * np.exp(-t * 9) * 0.5
    thump = np.sin(2 * np.pi * 70 * t) * np.exp(-t * 18)
    out = body + thump * 0.8
    return out / np.abs(out).max() * np.minimum(1, t / 0.004)


def crackle(dur=2.0, seed=2):
    """Feuer: Rauschen tief + zufällige Knackser."""
    rng = np.random.default_rng(seed)
    n = int(dur * SR)
    roar = lp(rng.standard_normal(n), 700) * 0.5
    clicks = np.zeros(n)
    for _ in range(int(dur * 18)):
        i = int(rng.integers(0, n - 400))
        clicks[i:i + 400] += hp(rng.standard_normal(400), 2000) * np.exp(-np.arange(400) / 60) * rng.uniform(0.3, 1)
    env = np.minimum(1, np.arange(n) / (0.15 * SR)) * np.minimum(1, (n - np.arange(n)) / (0.3 * SR))
    out = (roar + clicks) * env
    return out / np.abs(out).max()


def wind(dur, seed=3):
    rng = np.random.default_rng(seed)
    n = int(dur * SR)
    x = lp(rng.standard_normal(n), 500)
    mod = 0.6 + 0.4 * np.sin(2 * np.pi * 0.23 * np.arange(n) / SR)
    x = x * mod * np.minimum(1, np.arange(n) / (0.4 * SR)) * np.minimum(1, (n - np.arange(n)) / (0.4 * SR))
    return x / np.abs(x).max()


def main() -> None:
    tl = json.loads((D / "timeline.json").read_text())
    caps = json.loads((D / "captions.json").read_text())
    scen = {s["id"]: s for s in tl["scenes"]}
    end_card = (tl.get("endCard") or {}).get("seconds", 2)
    last_end = tl["scenes"][-1]["endMs"] / 1000
    total = max(tl["durationMs"] / 1000, last_end + end_card)
    n = int(total * SR)

    def wt(scene: str, word: str, frac: float = 0.0, nth: int = 1) -> float:
        s = scen[scene]
        t0, t1 = s["startMs"] / 1000, s["endMs"] / 1000
        hits = [c for c in caps if t0 - 0.06 <= c["startMs"] / 1000 < t1 and norm(c["text"]) == norm(word)]
        return hits[nth - 1]["startMs"] / 1000 if len(hits) >= nth else t0 + frac * (t1 - t0)

    v, vsr = sf.read(D / "voice.wav", dtype="float64")
    if v.ndim > 1:
        v = v.mean(axis=1)
    v = np.interp(np.arange(n) / SR, np.arange(len(v)) / vsr, v, right=0.0)

    m0, m1 = scen["montage"]["startMs"] / 1000, scen["montage"]["endMs"] / 1000
    t_plot, t_never = wt("twist", "Plot"), wt("twist", "never", 0.25)

    # --- Musik: Drill, Drops auf Bild 1, Montage-Start und „never“, Montage voll ---
    # Eigene Variante (nicht wie TRX: c-Moll, i–VI–iv–V, 145 BPM): f-Moll, i–VII–VI–V (andalusische Kadenz), 140 BPM
    plan = {"drops": [0.0, m0, t_never], "full": (m0, m1), "bass": [0, 10, 8, 7]}
    mus = music.render(total, "drill", 140, seed=music.seed_from("trillion"), plan=plan, key=5)
    mus = np.interp(np.arange(n) / SR, np.arange(len(mus)) / music.SR, mus, right=0.0)
    # Tiefbass anheben (earshot critique v1: Sub 20–60 Hz −19,4 dB, Profi-Spanne −17,7 … −2,6 dB): Low-Shelf +7 dB unter ~70 Hz
    mus = _filt(mus, lambda f: 1 + (10 ** (7 / 20) - 1) / (1 + (f / 70.0) ** 4))
    gdb = np.full(n, -13.0)
    gdb[: int(0.9 * SR)] = -4.0  # Kalt-Start-Drop hörbar unter dem ersten Wort
    gdb[int((m0 - 0.1) * SR):int(m1 * SR)] = 0.0
    k = int(0.1 * SR)
    gdb = np.convolve(np.pad(gdb, (k, k), mode="edge"), np.ones(2 * k + 1) / (2 * k + 1), "valid")[:n]
    g = 10 ** (gdb / 20)
    # Platten-Stopp: ab „Plot“ in 0,3 s auf null, still bis zum Drop auf „never“
    i0, i1, i2 = int(t_plot * SR), int((t_plot + 0.3) * SR), int((t_never - 0.02) * SR)
    g[i0:i1] *= np.linspace(1, 0, i1 - i0)
    g[i1:i2] = 0
    fade = np.clip((total - np.arange(n) / SR) / (end_card + 0.6), 0, 1)
    # Zweiband-Ducking: unter der Stimme nur Mitten/Höhen −13 dB, Bass (< 150 Hz) höchstens −6 dB (Sprache bleibt frei, Sub bleibt)
    low = lp(mus, 150, 4)
    high = mus - low
    g_low = np.maximum(g, 10 ** (-6 / 20) * (g > 0))
    mus = (high * g + low * g_low) * fade

    fx = np.zeros(n)
    # Hook: Basstreffer auf „trillion“, Benachrichtigung auf „account“
    place(fx, sfx("pro_impact/deep"), wt("hook", "trillion") - 0.08, -3)
    place(fx, lp(sfx("sub_drop/808"), 160), wt("hook", "trillion") - 0.05, -5)
    place(fx, lp(sfx("sub_drop/808"), 160), m0, -7)
    place(fx, sfx("notify/m1"), wt("hook", "account") - 0.05, -10)
    place(fx, sfx("swipe/paper"), wt("hook", "account") + 0.1, -14)
    # Kassen-„ka-ching“ je Kauf
    kaching_at = [wt("car", "grand", 0.3), wt("more", "thousand", 0.2), wt("mansion", "mansion", 0.4), wt("mansion", "yacht", 0.9)]
    kaching_at += [m0 + (m1 - m0) / 8 * j + 0.06 for j in range(8)]
    for j, at in enumerate(kaching_at):
        place(fx, sfx("toggle/latch"), at - 0.07, -12)
        place(fx, sfx("pro_notify/ding_2296"), at, -9 if j < 4 else -12)
    # Villa: Platscher bei der Landung (Einstellung 1 endet bei „half“, Landung bei 75 % davon)
    ms0, mhalf = scen["mansion"]["startMs"] / 1000, wt("mansion", "half", 0.5)
    place(fx, splash(), ms0 + max(0.6, (mhalf - ms0) * 0.75), -9)
    # Ofen: Wusch + Feuer bei „burn“, Feuer leise in throw/years
    tb = wt("throw", "Just", 0.3)
    place(fx, sfx("whoosh_big/gust"), tb - 0.1, -10)
    yrs = scen["years"]
    place(fx, crackle(yrs["endMs"] / 1000 - tb + 0.3, 5), tb, -22)
    # Zeitraffer-Ticken: wird schneller (throw ab „A“ bis „dead“)
    ta, td = wt("throw", "A", 0.55), wt("years", "dead", 0.7)
    t, step = ta, 0.32
    while t < td:
        place(fx, sfx("fit/tick/domino"), t, -19)
        t += step
        step = max(0.07, step * 0.93)
    # Knochen-Klappern auf „dead“
    for j in range(5):
        place(fx, sfx("knock/wood"), td + 0.05 + j * 0.07, -14 - j)
    # Twist: Glitch + Tape-Stopp auf „Plot“, Sub-Drop auf „never“
    place(fx, sfx("downlifter/tape"), t_plot - 0.02, -6)
    place(fx, sfx("pro_glitch/framelock"), t_plot, -12)
    place(fx, sfx("sub_drop/808"), t_never - 0.03, -4)
    # Tresor: Grollen + Papier, Geldstrom
    tv = wt("twist", "At", 0.4)
    place(fx, sfx("cut_hit/rumble"), tv - 0.05, -8)
    for j in range(6):
        place(fx, sfx("swipe/paper"), tv + 0.3 + j * 0.42, -17)
    # reverse: kleines Puff (ein Bündel), Lawine bei „earn“, Rückspul-Klang bei „backwards“, Schädel-Pop bei „The“
    place(fx, sfx("pro_pop/thup"), wt("reverse", "burn", 0.1) + 0.55, -12)
    te = wt("reverse", "earn", 0.38)
    place(fx, sfx("whoosh_big/thump_deep"), te - 0.12, -6)
    place(fx, sfx("pro_impact/rumble"), te, -9)
    for j in range(8):
        place(fx, sfx("swipe/paper"), te + 0.1 + j * 0.18, -15)
    place(fx, sfx("pro_pop/double"), wt("reverse", "The", 0.68) + 0.05, -10)
    tbk = wt("reverse", "backwards", 0.8)
    place(fx, sfx("reverse_swell/dark"), tbk - 0.6, -10)
    # Zähler rattert (rückwärts) bis Ende trap
    tt_end = scen["trap"]["endMs"] / 1000
    t = tbk
    while t < tt_end:
        place(fx, sfx("pro_typing_key/tick"), t, -22)
        t += 0.09
    # Friedhof: Wind + Glocke; Zelle: Metall-Schlag; Loop-Benachrichtigung auf „Could“
    place(fx, wind(scen["trap"]["endMs"] / 1000 - scen["trap"]["startMs"] / 1000 + 0.4), scen["trap"]["startMs"] / 1000, -20)
    place(fx, sfx("fit/bell/small_bell"), scen["trap"]["startMs"] / 1000 + 0.2, -14)
    place(fx, sfx("cut_hit/punch"), wt("trap", "You'll", 0.4) - 0.01, -12)  # Schnitt zum Grabstein (earshot: Schnitt ohne Klang)
    place(fx, sfx("impact/metal"), scen["outro"]["startMs"] / 1000, -12)
    place(fx, sfx("notify/m1"), wt("outro", "Could", 0.6) + 0.25, -11)
    place(fx, sfx("pro_logo_sting/swell_sting"), last_end + 0.05, -12)

    # --- Whoosh auf jedem Schnitt (Szenen + Einstellungen + Montage) ---
    scene_cuts = {round(scen[s]["startMs"] / 1000, 3): s for s in scen if s != "hook"}
    cuts = list(scene_cuts)
    for sid, lst in CUTS.items():
        s = scen[sid]
        t0, t1 = s["startMs"] / 1000, s["endMs"] / 1000
        for w, frac, nth in lst:
            hits = [c for c in caps if t0 - 0.06 <= c["startMs"] / 1000 < t1 and norm(c["text"]) == norm(w)]
            cuts.append(hits[nth - 1]["startMs"] / 1000 if len(hits) >= nth else t0 + frac * (t1 - t0))
    cuts += [m0 + (m1 - m0) * j / 8 for j in range(1, 8)]
    kinds = ["whoosh_fast/tight", "whoosh_fast/whip", "whoosh_fast/crisp", "whoosh_fast/tight"]
    cuts = sorted(set(round(c, 3) for c in cuts))
    whips = {"car", "mansion", "trap"}  # Übergang „whip“ (6 Bilder vor/nach dem Schnitt) – Klang-Spitze am Beginn des Wischers
    for j, ct in enumerate(cuts):
        sid = scene_cuts.get(round(ct, 3))
        if sid:  # Szenenwechsel: kräftiger als Einstellungswechsel (earshot: 2 Szenenwechsel ohne Akzent)
            w = sfx("whoosh_fast/whip")
            apex = int(np.argmax(np.abs(w)))
            place(fx, w, ct - (0.12 if sid in whips else 0.0) - apex / SR, -15)
            continue
        w = sfx(kinds[j % len(kinds)])
        apex = int(np.argmax(np.abs(w)))
        place(fx, w, ct - apex / SR, -18 if m0 <= ct < m1 else -19)

    # --- Summe: Stimme Mitte, Musik/FX leicht breit (Haas 12 ms) ---
    vox = v * 10 ** (2 / 20)
    bed = mus + fx * 10 ** (-1 / 20)
    d = int(0.012 * SR)
    left = vox + bed
    right = vox + np.concatenate([np.zeros(d), bed[:-d]])
    st = np.stack([left, right], axis=1)
    st = st / max(1e-9, np.abs(st).max()) * 0.89
    out = ROOT / "out" / "trillion-mix.wav"
    sf.write(out, st.astype(np.float32), SR)
    print(f"Mix: {out.relative_to(ROOT)} ({total:.2f} s), {len(cuts)} Schnitt-Whooshes, {len(kaching_at)} ka-ching, Drops {[round(x, 2) for x in plan['drops']]}")


if __name__ == "__main__":
    main()

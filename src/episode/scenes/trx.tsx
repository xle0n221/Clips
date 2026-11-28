/**
 * „TRX vs Raptor R“ (3D-Cartoon, 28.11.2026) – Szenen. Paket: docs/paket-trx-vs-raptor-r.md (Shot-Liste Abschnitt 2).
 * Schnitte auf Wort-Anker (captions.json, `W`), alle 1,5–2 s; Montage 5 s (Schnitt alle ~0,6 s), Zeitlupe am Ende.
 * Szenen-IDs = episodes/trx-raptor.json + intro/montage/slowmo (scripts/trx_timeline.py).
 */
import React from "react";
import type { TransitionSpec } from "../kit/transitions";
import { Shot, V3 } from "../kit/camera";
import type { EpisodeConfig } from "./index";
import {
  BeachSet,
  CitySet,
  DirtSet,
  Drift,
  Dude,
  DudeProps,
  MudSet,
  PictureFrame,
  shots,
  ShowroomSet,
  Spray,
  Stanchion,
  Supercharger,
  T,
  Tacho,
  Truck,
  useWords,
} from "./trxSets";
import { fly, frameOn, ramp, TextLabel } from "./zeitweltSets";

type Cam = { pos: V3; look: V3; fov: number };
const S: React.FC<{ readonly f: number; readonly len: number; readonly a: Cam; readonly b?: Cam; readonly shake?: number; readonly ease?: "smooth" | "linear" | "in" | "out" | "inOut" }> = ({
  f,
  len,
  a,
  b,
  shake = 0.02,
  ease = "inOut",
}) => <Shot frame={f} duration={len} {...fly(a, b ?? a)} shake={shake} ease={ease} />;

/** Sprecher dieser Szene redet (Lippen), der andere nicht. */
const useTalk = (who: "a" | "b") => {
  const w = useWords();
  return { ...w, mouth: (local: number) => w.talk(local) * (who === "a" ? 0.8 : 1) };
};

/* ------------------------------------------------------------------ */
/* intro – Kalt-Start: Kompressor-Riemen läuft an, Funken, Motor-Brüllen */
/* ------------------------------------------------------------------ */
export const Intro: React.FC = () => {
  const { frame, duration } = useWords();
  const sp = 0.05 + ramp(frame, 0, 14) * 0.55;
  return (
    <>
      <ShowroomSet frame={frame} turn={0}>
        <group />
      </ShowroomSet>
      <pointLight position={[-2, 3, 3]} color="#FFE6CC" intensity={10} distance={10} />
      <group position={[0, 0, 0]}>
        <Supercharger frame={frame * 1} speed={sp} label="RAPTOR R" />
      </group>
      <Spray t={frame - 8} origin={[-1.2, -0.6, 0.7]} dir={[0.12, 0.08, 0.1]} spread={0.25} count={70} color="#FFB347" size={0.09} g={0.002} life={20} additive seed={3} />
      <pointLight position={[0, 1, 3]} color="#FFB06A" intensity={22} distance={10} />
      <pointLight position={[2, 3, 4]} color="#FFFFFF" intensity={12} distance={10} />
      <S f={frame} len={duration} a={frameOn([0, 0.2, 0.4], 3.6, 0.45, 0.5, [0.25, 0.2, 1])} b={frameOn([0, 0.2, 0.4], 2.6, 0.45, 0.5, [0.15, 0.15, 1])} shake={0.06} ease="out" />
    </>
  );
};

/* ------------------------------------------------------------------ */
/* Feldweg-Bauteile                                                    */
/* ------------------------------------------------------------------ */
const RAP: V3 = [0, 0, 0];
const TRX: V3 = [-13, 0, -3];
const DirtWorld: React.FC<{ readonly frame: number; readonly a?: Partial<DudeProps>; readonly b?: Partial<DudeProps>; readonly trxSpin?: number; readonly dust?: number }> = ({
  frame,
  a,
  b,
  trxSpin = 0,
  dust = -1,
}) => (
  <>
    <DirtSet frame={frame} />
    <Truck kind="raptor" frame={frame} position={RAP} dirt={0.25} />
    <Truck kind="trx" frame={frame} position={TRX} yaw={0.18} spin={trxSpin} dirt={0.2} />
    <Dude who="a" frame={frame} position={[2.2, 0, 2.5]} rotation={[0, -0.15, 0]} seed={2} {...a} />
    <Dude who="b" frame={frame} position={[-10.2, 0, -0.6]} rotation={[0, 0.35, 0]} seed={5} {...b} />
    {dust >= 0 ? <Spray t={dust} origin={[2.2, 0.3, 2.5]} dir={[0.12, 0.05, 0.04]} spread={0.15} count={120} color={T.dust} size={0.55} g={0.0004} life={40} seed={9} opacity={0.5} /> : null}
  </>
);

/* a1 – „Yo lil bro, Raptor R got 720 horsepower, on everything. TRX only 702, f— outta here.“ */
export const A1: React.FC = () => {
  const { frame, duration, W, mouth } = useTalk("a");
  const c = [W("on", 0.4), W("TRX", 0.6), W("fuck", 0.85)];
  const { i, f, len } = shots(frame, c, duration);
  const t = mouth(frame);
  if (i === 0)
    return (
      <>
        <DirtWorld frame={frame} a={{ talk: t, lean: -0.06, reach: [0.1, 0.5], spread: [0.15, 0.35] }} b={{ mouth: "smile" }} />
        <S f={f} len={len} a={frameOn([1.6, 2.6, 2.5], 6.2, 0.5, 0.45, [0.35, -0.08, 1])} b={frameOn([1.8, 2.6, 2.5], 5.0, 0.48, 0.45, [0.3, -0.1, 1])} />
      </>
    );
  if (i === 1) {
    const tap = Math.abs(Math.sin((f / 8) * Math.PI));
    return (
      <>
        <DirtWorld frame={frame} a={{ talk: t, position: [3.6, 0, 2.3], rotation: [0, 0.35, 0], reach: [0.2, 1.0 + tap * 0.3], spread: [0.1, -0.5], bend: [0.2, 0.5], look: -0.3 }} />
        <S f={f} len={len} a={frameOn([3.4, 2.4, 1.9], 3.8, 0.5, 0.5, [0.45, 0.25, 1])} b={frameOn([3.4, 2.4, 1.9], 3.3, 0.5, 0.5, [0.4, 0.2, 1])} />
      </>
    );
  }
  if (i === 2)
    return (
      <>
        <DirtWorld frame={frame} a={{ talk: t }} b={{ eyes: "happy", mouth: "grin", hop: Math.abs(Math.sin(f * 0.35)) * 0.15, reach: [0.3, 1.2 + Math.sin(f * 0.6) * 0.4], spread: [0.3, 0.1] }} />
        <S f={f} len={len} a={frameOn([-10.2, 2.3, -0.6], 7.5, 0.5, 0.5, [0.25, 0.05, 1])} b={frameOn([-10.2, 2.3, -0.6], 6.4, 0.5, 0.5, [0.2, 0.05, 1])} />
      </>
    );
  const turn = ramp(f, 0, 14) * -2.2;
  return (
    <>
      <DirtWorld frame={frame} a={{ talk: t, rotation: [0, -0.15 + turn, 0], mouth: "smirk" }} dust={f - 2} />
      <S f={f} len={len} a={frameOn([2.2, 2.0, 2.5], 5.6, 0.5, 0.5, [0.1, 0.0, 1])} b={frameOn([2.2, 2.0, 2.5], 6.4, 0.5, 0.5, [0.15, 0.05, 1])} />
    </>
  );
};

/* b1 – „Big dawg, you tripping, yeah yeah. TRX got more torque, that sh— hits harder off the line, you dig.“ */
export const B1: React.FC = () => {
  const { frame, duration, W, mouth } = useTalk("b");
  const c = [W("TRX", 0.4), W("shit", 0.68)];
  const { i, f, len } = shots(frame, c, duration);
  const t = mouth(frame);
  if (i === 0) {
    // springt vom Trittbrett, landet (Squash), zeigt nach vorn
    const air = Math.max(0, Math.sin(Math.min(1, f / 14) * Math.PI)) * 1.1;
    const land = f > 14 && f < 20 ? 0.85 : 1;
    return (
      <>
        <DirtWorld frame={frame} b={{ talk: t, position: [-10.6 + Math.min(1, f / 14) * 1.2, 0, 0.2], rotation: [0, 0.5, 0], hop: air, squash: land, reach: [0.3, f > 12 ? 1.5 : 0.6], spread: [0.4, 0.05], bend: [0.3, 0.05] }} a={{ mouth: "flat" }} />
        <S f={f} len={len} a={frameOn([-9.6, 2.2, 0.2], 6.2, 0.5, 0.5, [0.55, 0.05, 1])} b={frameOn([-9.4, 2.2, 0.2], 5.4, 0.5, 0.5, [0.5, 0.05, 1])} />
      </>
    );
  }
  if (i === 1)
    return (
      <>
        <DirtWorld frame={frame} trxSpin={frame * 0.9} b={{ talk: t }} />
        <Spray t={f + 10} origin={[-15.6, 0.3, -1.3]} dir={[-0.35, 0.12, 0.12]} spread={0.3} count={260} color="#F3D2A6" size={0.9} g={0.0006} life={50} seed={4} opacity={0.6} />
        <S f={f} len={len} a={frameOn([-15.8, 1.0, -1.4], 3.2, 0.42, 0.5, [-0.15, -0.12, 1])} b={frameOn([-15.8, 1.0, -1.4], 2.8, 0.42, 0.5, [-0.25, -0.14, 1])} shake={0.06} />
      </>
    );
  return (
    <>
      <DirtWorld frame={frame} b={{ talk: t, mouth: "grin", eyes: "happy", position: [-9.4, 0, 0.2], rotation: [0, 0.3, 0], sway: Math.sin(f * 0.25) }} />
      <pointLight position={[-9.3, 2.0, 1.6]} color="#FFE29A" intensity={f % 12 < 3 ? 6 : 1.5} distance={3} />
      <S f={f} len={len} a={frameOn([-9.3, 2.25, 0.2], 2.6, 0.48, 0.5, [0.3, 0.05, 1])} b={frameOn([-9.3, 2.25, 0.2], 2.2, 0.48, 0.5, [0.25, 0.04, 1])} />
    </>
  );
};

/* ------------------------------------------------------------------ */
/* Schlamm                                                             */
/* ------------------------------------------------------------------ */
/* a2 – „Mad weak talk, folks. Raptor R tows 8,700 pounds, your TRX only 8,100. That's a L.“ */
export const A2: React.FC = () => {
  const { frame, duration, W, mouth } = useTalk("a");
  const c = [W("Raptor", 0.3), W("your", 0.6), W("That's", 0.85)];
  const { i, f, len } = shots(frame, c, duration);
  const t = mouth(frame);
  if (i === 0) {
    const x = -10 + f * 0.32;
    return (
      <>
        <MudSet frame={frame} />
        <Truck kind="raptor" frame={frame} position={[x, 0, 0]} spin={-x / 0.95} bounce={Math.sin(f * 0.7) * 0.08} pitch={Math.sin(f * 0.4) * 0.03} dirt={0.9} />
        {[-1, 1].map((sz) => (
          <Spray key={sz} t={f} origin={[x - 2.9, 0.3, sz * 1.8]} dir={[-0.2, 0.32, sz * 0.18]} spread={0.3} count={180} color="#4A3020" size={0.32} g={0.012} life={60} seed={sz + 11} opacity={0.95} drag={0.94} />
        ))}
        <Spray t={f} origin={[x + 2.9, 0.4, 1.8]} dir={[0.1, 0.25, 0.3]} spread={0.3} count={120} color="#5A3A26" size={0.3} g={0.01} life={60} seed={14} opacity={0.95} drag={0.94} />
        <S f={f} len={len} a={frameOn([x, 1.8, 0], 7.5, 0.55, 0.5, [0.3, -0.05, 1])} b={frameOn([x + 2, 1.8, 0], 6.6, 0.55, 0.5, [0.15, -0.06, 1])} shake={0.07} ease="linear" />
      </>
    );
  }
  const mudWorld = (a: Partial<DudeProps>, b?: Partial<DudeProps>) => (
    <>
      <MudSet frame={frame} />
      <Truck kind="raptor" frame={frame} position={[0, 0, 0]} dirt={0.9} />
      <Truck kind="trx" frame={frame} position={[-2, 0, -9]} yaw={0.3} dirt={0.8} />
      <Dude who="a" frame={frame} position={[-5.6, 0, 1.9]} rotation={[0, 0.4, 0]} seed={2} {...a} />
      {b ? <Dude who="b" frame={frame} position={[2.5, 0, -5.5]} rotation={[0, -0.6, 0]} seed={5} {...b} /> : null}
    </>
  );
  if (i === 1)
    return (
      <>
        {mudWorld({ talk: t, reach: [0.2, 1.1], bend: [0.2, 0.05], spread: [0.1, -0.3], look: 0.5 })}
        {/* Anhängerkupplung */}
        <mesh position={[-4.95, 1.05, 0]}>
          <boxGeometry args={[0.7, 0.18, 0.2]} />
          <meshStandardMaterial color="#2A2A2A" metalness={0.7} roughness={0.3} />
        </mesh>
        <mesh position={[-5.35, 1.18, 0]}>
          <sphereGeometry args={[0.13, 12, 10]} />
          <meshStandardMaterial color={T.chrome} metalness={0.9} roughness={0.15} />
        </mesh>
        <S f={f} len={len} a={frameOn([-5.3, 1.9, 1.2], 4.8, 0.5, 0.5, [-0.45, 0.1, 1])} b={frameOn([-5.3, 1.9, 1.2], 4.0, 0.5, 0.5, [-0.4, 0.08, 1])} />
      </>
    );
  if (i === 2) {
    const shrug = ramp(f, 2, 10) * (1 - ramp(f, len - 8, len));
    return (
      <>
        {mudWorld({ talk: t, spread: [0.35 + shrug * 0.5, 0.35 + shrug * 0.5], reach: [0.4, 0.4], bend: [1.2 * shrug, 1.2 * shrug], nod: -shrug * 0.08 })}
        <S f={f} len={len} a={frameOn([-5.6, 2.5, 1.9], 3.2, 0.5, 0.5, [0.15, 0.04, 1])} b={frameOn([-5.6, 2.5, 1.9], 2.8, 0.5, 0.5, [0.1, 0.03, 1])} />
      </>
    );
  }
  // „That's a L.“ – B hinten: Mund offen, Augen groß (Reaktion)
  return (
    <>
      {mudWorld({ talk: t, mouth: "smirk" }, { eyes: "wide", mouth: "o", reach: [0.6, 0.6], spread: [0.5, 0.5], lean: -0.1 })}
      <S f={f} len={len} a={frameOn([2.5, 2.3, -5.5], 3.6, 0.48, 0.5, [-0.35, 0.05, 1])} b={frameOn([2.5, 2.3, -5.5], 2.9, 0.48, 0.5, [-0.3, 0.05, 1])} />
    </>
  );
};

/* b2 – „Edmunds ran my TRX 0 to 60 in 4.2, on my mama. Where your time at, clown?“ */
export const B2: React.FC = () => {
  const { frame, duration, W, mouth } = useTalk("b");
  const c = [W("on", 0.55), W("Where", 0.75)];
  const { i, f, len } = shots(frame, c, duration);
  const t = mouth(frame);
  const world = (b: Partial<DudeProps>) => (
    <>
      <MudSet frame={frame} />
      <Truck kind="trx" frame={frame} position={[0, 0, 0]} dirt={0.9} />
      <Dude who="b" frame={frame} position={[4.6, 0, 2.3]} rotation={[0, -0.3, 0]} seed={5} {...b} />
    </>
  );
  if (i === 0)
    return (
      <>
        {world({ talk: t, eyes: "happy", reach: [0.55, 0.3], bend: [0.5, 0.3], spread: [0.1, 0.2], lean: 0.06, hop: Math.abs(Math.sin(f * 0.3)) * 0.08 })}
        <S f={f} len={len} a={frameOn([3.9, 2.4, 1.8], 5.2, 0.5, 0.5, [0.3, 0.1, 1])} b={frameOn([3.9, 2.4, 1.8], 4.4, 0.5, 0.5, [0.25, 0.08, 1])} />
      </>
    );
  if (i === 1)
    return (
      <>
        {world({ talk: t })}
        <Spray t={f} origin={[-4.9, 1.5, -0.9]} dir={[-0.22, 0.04, 0]} spread={0.12} count={140} color="#EAF2F6" size={0.38} g={-0.0008} life={40} seed={21} opacity={0.6} />
        <Spray t={f} origin={[-4.9, 1.5, 0.9]} dir={[-0.22, 0.04, 0]} spread={0.12} count={140} color="#EAF2F6" size={0.38} g={-0.0008} life={40} seed={22} opacity={0.6} />
        <Spray t={f - 3} origin={[-4.9, 1.5, 0.9]} dir={[-0.15, 0.0, 0.05]} spread={0.2} count={80} color="#7A5A40" size={0.16} g={0.008} life={25} seed={23} opacity={0.9} />
        <S f={f} len={len} a={frameOn([-4.7, 1.5, 0.6], 2.6, 0.5, 0.5, [-0.7, 0.05, 1])} b={frameOn([-4.7, 1.5, 0.6], 2.2, 0.5, 0.5, [-0.6, 0.05, 1])} shake={0.05} />
      </>
    );
  return (
    <>
      {world({ talk: t, reach: [0.2, 1.55], bend: [0.2, 0.0], spread: [0.2, 0.0], rotation: [0, 0.05, 0], lean: 0.12 })}
      <S f={f} len={len} a={frameOn([4.6, 2.3, 2.3], 3.4, 0.48, 0.5, [0.05, 0.05, 1])} b={frameOn([4.6, 2.3, 2.3], 2.6, 0.48, 0.5, [0.03, 0.04, 1])} ease="out" />
    </>
  );
};

/* ------------------------------------------------------------------ */
/* Strand                                                              */
/* ------------------------------------------------------------------ */
const jump = (u: number) => {
  // über die Düne bei x = 0: Anfahrt, Absprung, Flug, Landung
  const x = -16 + u * 32;
  const fly = Math.max(0, Math.sin(Math.min(1, Math.max(0, (x + 7) / 16)) * Math.PI));
  const dune = Math.max(0, 3.2 - Math.abs(x) * 0.45);
  return { x, y: Math.max(dune * 0.6, fly * 5.2), pitch: (x < 1 ? 0.25 : -0.2) * fly };
};

/* a3 – „Ford ain't even posted one. But Raptor R like 400 pounds lighter, that's why it floats in the dunes, bang.“ */
export const A3: React.FC = () => {
  const { frame, duration, W, mouth } = useTalk("a");
  const c = [W("But", 0.3), W("floats", 0.65), W("bang", 0.9)];
  const { i, f, len } = shots(frame, c, duration);
  const t = mouth(frame);
  if (i === 0 || i === 2) {
    const slow = i === 2;
    const u = slow ? 0.36 + (f / len) * 0.22 : Math.min(1, f / Math.max(30, len));
    const j = jump(u);
    return (
      <>
        <BeachSet frame={frame} />
        <Truck kind="raptor" frame={frame} position={[j.x, j.y, 3.2]} pitch={j.pitch} spin={-j.x / 0.95} />
        <Spray t={slow ? f * 0.4 + 20 : f - 6} origin={[0, 1.6, 3.2]} dir={[-0.1, 0.28, 0.12]} spread={0.4} count={260} color={T.sand} size={0.3} g={slow ? 0.003 : 0.01} life={70} seed={31} opacity={0.9} />
        <S
          f={f}
          len={len}
          a={slow ? frameOn([j.x, j.y + 2, 3.2], 9, 0.45, 0.5, [0.2, -0.25, 1]) : frameOn([j.x * 0.85, 3.2, 3.2], 13, 0.5, 0.5, [0.25, -0.05, 1])}
          b={slow ? frameOn([j.x + 1, j.y + 2, 3.2], 8, 0.45, 0.5, [0.15, -0.28, 1]) : frameOn([j.x * 0.85, 3.2, 3.2], 13, 0.5, 0.5, [0.2, -0.05, 1])}
          shake={slow ? 0.01 : 0.05}
          ease="linear"
        />
      </>
    );
  }
  const nod = i === 3 ? Math.sin(Math.min(1, f / 12) * Math.PI) * 0.18 : 0;
  return (
    <>
      <BeachSet frame={frame} jumpDune={false} />
      <Truck kind="raptor" frame={frame} position={[0, 0, -1]} yaw={-0.3} />
      <Dude who="a" frame={frame} position={[2.6, 0, 2.6]} rotation={[0, -0.25, 0]} seed={2} talk={t} lean={-0.08} reach={[0.1, 0.1]} spread={[0.12, 0.12]} nod={nod} />
      <S
        f={f}
        len={len}
        a={i === 1 ? frameOn([2.2, 2.4, 2.4], 6.6, 0.5, 0.5, [0.15, -0.2, 1]) : frameOn([2.6, 2.6, 2.6], 2.8, 0.48, 0.5, [0.05, 0.0, 1])}
        b={i === 1 ? frameOn([2.4, 2.4, 2.4], 5.6, 0.5, 0.5, [0.1, -0.2, 1]) : frameOn([2.6, 2.6, 2.6], 2.6, 0.48, 0.5, [0.05, 0.0, 1])}
      />
    </>
  );
};

/* ------------------------------------------------------------------ */
/* Montage (5 s, Schnitt alle ~0,6 s, Musik voll)                      */
/* ------------------------------------------------------------------ */
export const Montage: React.FC = () => {
  const { frame, duration } = useWords();
  const step = duration / 8;
  const cuts = Array.from({ length: 7 }, (_, k) => Math.round(step * (k + 1)));
  const { i, f, len } = shots(frame, cuts, duration);
  if (i === 0)
    return (
      <>
        <ShowroomSet frame={frame} turn={0} tint="#9AA3AE" />
        <Supercharger frame={frame} speed={0.6} color="#4A4E57" label="TRX" />
        <pointLight position={[-2, 3, 3]} color="#DDE6FF" intensity={14} distance={10} />
        <S f={f} len={len} a={frameOn([0, 0.3, 0.4], 4.2, 0.45, 0.5, [-0.3, 0.2, 1])} b={frameOn([0, 0.3, 0.4], 3.2, 0.45, 0.5, [-0.2, 0.15, 1])} shake={0.05} />
      </>
    );
  if (i === 1)
    return (
      <>
        <CitySet frame={frame} />
        <Truck kind="raptor" frame={frame} position={[0, 0, 0]} yaw={-0.2} />
        <S f={f} len={len} a={frameOn([4.2, 2.0, -0.8], 2.6, 0.5, 0.5, [1, 0.08, 0.15])} b={frameOn([4.2, 2.0, -0.8], 2.0, 0.5, 0.5, [1, 0.05, 0.25])} shake={0.04} />
      </>
    );
  if (i === 2)
    return (
      <>
        <MudSet frame={frame} />
        <Truck kind="raptor" frame={frame} position={[0, 0, 0]} spin={-frame * 1.1} dirt={0.9} />
        <Spray t={f + 4} origin={[-2.9, 0.4, 1.9]} dir={[-0.3, 0.3, 0.15]} spread={0.3} count={160} color="#4A3020" size={0.28} g={0.012} life={40} seed={41} opacity={0.95} drag={0.94} />
        <S f={f} len={len} a={frameOn([-2.9, 1.0, 1.6], 3.0, 0.5, 0.5, [0.2, 0.0, 1])} b={frameOn([-2.9, 1.0, 1.6], 2.6, 0.5, 0.5, [0.3, 0.0, 1])} shake={0.07} />
      </>
    );
  if (i === 3)
    return (
      <>
        <CitySet frame={frame} />
        <Truck kind="trx" frame={frame} position={[0, 0, 0]} flame={0.6 + 0.4 * Math.abs(Math.sin(f * 0.7))} bounce={Math.sin(f * 2.3) * 0.02} />
        <pointLight position={[-5.2, 1.2, 0.9]} color="#FF8A2A" intensity={8} distance={5} />
        <S f={f} len={len} a={frameOn([-4.9, 1.3, 0.6], 2.4, 0.5, 0.45, [-0.7, 0.1, 1])} b={frameOn([-4.9, 1.3, 0.6], 2.0, 0.5, 0.45, [-0.6, 0.1, 1])} shake={0.06} />
      </>
    );
  if (i === 4) {
    const j = jump(0.42 + (f / len) * 0.12);
    return (
      <>
        <BeachSet frame={frame} />
        <Truck kind="raptor" frame={frame} position={[j.x, j.y, 2]} pitch={j.pitch} spin={-j.x} />
        <Spray t={f + 20} origin={[0, 1.6, 2]} dir={[-0.1, 0.3, 0.15]} spread={0.45} count={260} color={T.sand} size={0.32} g={0.006} life={70} seed={33} opacity={0.9} />
        <S f={f} len={len} a={frameOn([j.x, j.y + 1.5, 2], 8, 0.5, 0.5, [0.1, -0.35, 1])} shake={0.02} ease="linear" />
      </>
    );
  }
  if (i === 5)
    return (
      <>
        <ShowroomSet frame={frame} tint="#9AA3AE" turn={0.9 + f * 0.01}>
          <Truck kind="trx" frame={frame} position={[0, 0, 0]} />
        </ShowroomSet>
        <S f={f} len={len} a={frameOn([3.5, 2.2, 2.2], 3.0, 0.5, 0.5, [0.6, 0.1, 1])} b={frameOn([3.5, 2.2, 2.2], 2.4, 0.5, 0.5, [0.5, 0.1, 1])} />
      </>
    );
  if (i === 6) {
    const brake = 1 - ramp(f, 0, len * 0.7);
    const x = 6 - brake * 10;
    return (
      <>
        <CitySet frame={frame} signal="red" />
        <Truck kind="raptor" frame={frame} position={[x, 0, 2.2]} yaw={0} pitch={-(1 - brake) * 0.03 * (f < len * 0.8 ? 1 : 0)} spin={-x} />
        <Truck kind="trx" frame={frame} position={[x - 0.4, 0, -2.4]} yaw={0} pitch={-(1 - brake) * 0.03 * (f < len * 0.8 ? 1 : 0)} spin={-x} />
        <S f={f} len={len} a={frameOn([10, 2, 0], 9, 0.55, 0.5, [1, 0.1, 0.3])} shake={0.03} />
      </>
    );
  }
  return (
    <>
      <color attach="background" args={["#050608"]} />
      <ambientLight intensity={0.6} />
      <pointLight position={[0, 1, 3]} color="#FF6A13" intensity={8} distance={8} />
      <Tacho t={ramp(f, 0, len * 0.7)} />
      <S f={f} len={len} a={frameOn([0, 0, 0], 4, 0.5, 0.5, [0, 0, 1])} b={frameOn([0, 0, 0], 3.4, 0.5, 0.5, [0, 0, 1])} shake={0.08} />
    </>
  );
};

/* ------------------------------------------------------------------ */
/* Stadt in der Dämmerung                                              */
/* ------------------------------------------------------------------ */
const CityWorld: React.FC<{ readonly frame: number; readonly b?: Partial<DudeProps>; readonly a?: Partial<DudeProps>; readonly gate?: number; readonly showA?: boolean }> = ({ frame, b, a, gate = 1, showA }) => (
  <>
    <CitySet frame={frame} signal="green" />
    <Truck kind="trx" frame={frame} position={[0, 0, 1.4]} gate={gate} />
    <Truck kind="raptor" frame={frame} position={[1.5, 0, -3.2]} />
    <Dude who="b" frame={frame} position={[-5.4, 0, 2.6]} rotation={[0, 0.5, 0]} seed={5} {...b} />
    {showA ? <Dude who="a" frame={frame} position={[-2.0, 0, -0.9]} rotation={[0, 0.2, 0]} seed={2} {...a} /> : null}
  </>
);

/* b3 – „Payload 1,400 versus my 1,310, so what, slime? Nobody buying these to haul gravel.“ */
export const B3: React.FC = () => {
  const { frame, duration, W, mouth } = useTalk("b");
  const c = [W("so", 0.45), W("Nobody", 0.62)];
  const { i, f, len } = shots(frame, c, duration);
  const t = mouth(frame);
  const bob = Math.abs(Math.sin(frame * 0.32)) * 0.12;
  if (i === 0)
    return (
      <>
        <CityWorld frame={frame} b={{ talk: t, hop: bob, sway: Math.sin(frame * 0.16), reach: [0.4, 0.8], spread: [0.3, 0.1] }} />
        <S f={f} len={len} a={frameOn([-5.0, 2.1, 2.4], 6.4, 0.52, 0.5, [-0.35, 0.05, 1])} b={frameOn([-5.0, 2.1, 2.4], 5.4, 0.52, 0.5, [-0.3, 0.05, 1])} />
      </>
    );
  if (i === 1) {
    const shrug = ramp(f, 0, 6);
    return (
      <>
        <CityWorld frame={frame} b={{ talk: t, spread: [0.3 + shrug * 0.6, 0.3 + shrug * 0.6], bend: [shrug, shrug], reach: [0.4, 0.4], hop: bob * 0.5 }} />
        <S f={f} len={len} a={frameOn([-5.4, 2.2, 2.6], 3.0, 0.5, 0.5, [0.15, 0.06, 1])} b={frameOn([-5.4, 2.2, 2.6], 2.6, 0.5, 0.5, [0.1, 0.06, 1])} />
      </>
    );
  }
  return (
    <>
      <CityWorld frame={frame} b={{ talk: t, eyes: "happy", lean: -0.15, sway: Math.sin(frame * 0.4) * 1.6, spread: [0.5, 0.5], reach: [0.2, 0.2] }} />
      <S f={f} len={len} a={frameOn([-5.4, 2.0, 2.6], 4.2, 0.5, 0.5, [0.3, -0.05, 1])} b={frameOn([-5.4, 2.0, 2.6], 3.6, 0.5, 0.5, [0.35, -0.05, 1])} />
    </>
  );
};

/* a4 – „Raptor R rolling 37-inch tires, we turnt, lil bro.“ */
export const A4: React.FC = () => {
  const { frame, duration, W, mouth } = useTalk("a");
  const c = [W("we", 0.6)];
  const { i, f, len } = shots(frame, c, duration);
  const t = mouth(frame);
  const knock = Math.abs(Math.sin((frame / 7) * Math.PI));
  const world = (a: Partial<DudeProps>) => (
    <>
      <CitySet frame={frame} signal="green" />
      <Truck kind="raptor" frame={frame} position={[0, 0, 0]} />
      <Truck kind="trx" frame={frame} position={[-1, 0, -6]} />
      <Dude who="a" frame={frame} position={[4.5, 0, 2.3]} rotation={[0, -1.0, 0]} seed={2} {...a} />
    </>
  );
  if (i === 0)
    return (
      <>
        {world({ talk: t, crouch: 0.75, reach: [0.4, 1.0 + knock * 0.35], bend: [0.6, 0.4], look: -0.5 })}
        <S f={f} len={len} a={frameOn([3.7, 1.3, 1.9], 4.6, 0.5, 0.5, [0.15, 0.12, 1])} b={frameOn([3.7, 1.3, 1.9], 4.0, 0.5, 0.5, [0.25, 0.1, 1])} />
      </>
    );
  const up = 0.75 * (1 - ramp(f, 0, Math.min(len, 30)));
  return (
    <>
      {world({ talk: t, crouch: up, reach: [0.15, 0.15], mouth: "smirk" })}
      <S f={f} len={len} a={frameOn([4.5, 2.0, 2.3], 4.8, 0.55, 0.5, [0.3, -0.25, 1])} b={frameOn([4.5, 2.4, 2.3], 4.3, 0.5, 0.5, [0.35, -0.3, 1])} ease="out" />
    </>
  );
};

/* b4 – „TRX bed one inch longer, bum ass. Take that, yeah yeah.“ */
export const B4: React.FC = () => {
  const { frame, duration, W, mouth } = useTalk("b");
  const c = [W("bum", 0.45), W("Take", 0.6)];
  const { i, f, len } = shots(frame, c, duration);
  const t = mouth(frame);
  if (i === 0) {
    const g = ramp(f, 2, 16);
    return (
      <>
        <CityWorld frame={frame} gate={g} b={{ talk: t, position: [-6.0, 0, 2.2], rotation: [0, -1.2, 0], reach: [1.2, 1.2 - g * 0.6], bend: [0.3, 0.3] }} />
        <S f={f} len={len} a={frameOn([-4.8, 2.0, 1.6], 4.6, 0.5, 0.5, [-0.8, 0.2, 1])} b={frameOn([-4.8, 2.0, 1.6], 4.0, 0.5, 0.5, [-0.7, 0.2, 1])} />
      </>
    );
  }
  if (i === 1)
    return (
      <>
        <CityWorld frame={frame} b={{ talk: t, mouth: "grin" }} showA a={{ mouth: "flat", eyes: "lid" }} />
        <S f={f} len={len} a={frameOn([-2.0, 2.6, -0.9], 2.6, 0.48, 0.5, [0.3, 0.05, 1])} b={frameOn([-2.0, 2.6, -0.9], 2.3, 0.48, 0.5, [0.25, 0.05, 1])} />
      </>
    );
  const dance = Math.sin(frame * 0.45);
  return (
    <>
      <CityWorld frame={frame} b={{ talk: t, eyes: "happy", hop: Math.abs(dance) * 0.25, sway: dance * 1.4, reach: [0.4, 1.5], spread: [0.6, 0.05], bend: [1.0, 0.0], rotation: [0, 0.3 + dance * 0.2, 0] }} />
      <S f={f} len={len} a={frameOn([-5.4, 2.0, 2.6], 4.4, 0.5, 0.5, [0.1, 0.02, 1])} b={frameOn([-5.4, 2.0, 2.6], 3.6, 0.5, 0.5, [0.15, 0.02, 1])} />
    </>
  );
};

/* ------------------------------------------------------------------ */
/* Showroom                                                            */
/* ------------------------------------------------------------------ */
/* a5 – „You paying about 96 grand, I'm paying 112. I'm paying for the 720, ion even care.“ */
export const A5: React.FC = () => {
  const { frame, duration, W, mouth } = useTalk("a");
  const c = [W("I'm", 0.35, 1), W("I'm", 0.65, 2)];
  const { i, f, len } = shots(frame, c, duration);
  const t = mouth(frame);
  const show = (a: Partial<DudeProps>) => (
    <>
      <ShowroomSet frame={frame}>
        <Truck kind="raptor" frame={frame} position={[0, 0, 0]} />
      </ShowroomSet>
      <Dude who="a" frame={frame} position={[5.6, 0, 4.2]} rotation={[0, -0.35, 0]} seed={2} {...a} />
    </>
  );
  if (i === 0)
    return (
      <>
        {show({ talk: t, reach: [0.1, 0.1] })}
        <S f={f} len={len} a={frameOn([3.5, 2.5, 2.8], 8.5, 0.5, 0.5, [0.4, 0.15, 1])} b={frameOn([3.8, 2.5, 3.0], 7.4, 0.5, 0.5, [0.35, 0.12, 1])} />
      </>
    );
  if (i === 1)
    return (
      <>
        {show({ talk: t, eyes: "lid" })}
        <S f={f} len={len} a={frameOn([5.6, 2.62, 4.2], 2.4, 0.46, 0.5, [-0.25, 0.03, 1])} b={frameOn([5.6, 2.62, 4.2], 2.1, 0.46, 0.5, [-0.2, 0.03, 1])} />
      </>
    );
  const turn = ramp(f, len * 0.5, len) * -2.6;
  return (
    <>
      {show({ talk: t, rotation: [0, -0.35 + turn, 0], mouth: "smirk" })}
      <S f={f} len={len} a={frameOn([5.6, 2.3, 4.2], 4.4, 0.5, 0.5, [0.35, 0.1, 1])} b={frameOn([5.6, 2.3, 4.2], 4.0, 0.5, 0.5, [0.3, 0.1, 1])} />
    </>
  );
};

/* b5 – „Bro, they dropped a new TRX already, Edmunds got it at 102,590, I'm cooked but I'm copping.“ */
export const B5: React.FC = () => {
  const { frame, duration, W, mouth } = useTalk("b");
  const c = [W("Edmunds", 0.4), W("cooked", 0.72)];
  const { i, f, len } = shots(frame, c, duration);
  const t = mouth(frame);
  const show = (b: Partial<DudeProps>) => (
    <>
      <ShowroomSet frame={frame} tint="#9AA3AE">
        <Truck kind="trx" frame={frame} position={[0, 0, 0]} />
      </ShowroomSet>
      <Dude who="b" frame={frame} position={[5.4, 0, 4.0]} rotation={[0, -0.4, 0]} seed={5} {...b} />
    </>
  );
  if (i === 0)
    return (
      <>
        {show({ talk: t, eyes: "wide", reach: [0.3, 1.4], spread: [0.3, 0.2], hop: Math.abs(Math.sin(f * 0.3)) * 0.1 })}
        <S f={f} len={len} a={frameOn([3.0, 2.4, 2.6], 8.8, 0.5, 0.5, [0.5, 0.15, 1])} b={frameOn([3.2, 2.4, 2.8], 7.6, 0.5, 0.5, [0.45, 0.12, 1])} />
      </>
    );
  if (i === 1)
    return (
      <>
        {/* Hand aufs Herz, Augen groß: der Preis tut weh */}
        {show({ talk: t, eyes: "wide", mouth: "o", reach: [1.1, 0.2], bend: [1.6, 0.1], spread: [-0.5, 0.2], lean: -0.08 })}
        <S f={f} len={len} a={frameOn([5.4, 2.2, 4.0], 3.0, 0.5, 0.5, [-0.2, 0.05, 1])} b={frameOn([5.4, 2.2, 4.0], 2.6, 0.5, 0.5, [-0.15, 0.05, 1])} />
      </>
    );
  return (
    <>
      {show({ talk: t, eyes: "happy", mouth: "grin", hop: Math.abs(Math.sin(f * 0.4)) * 0.2, reach: [1.4, 1.4], spread: [-0.2, -0.2], bend: [0.6, 0.6] })}
      <S f={f} len={len} a={frameOn([5.4, 2.1, 4.0], 4.0, 0.5, 0.5, [0.2, 0.05, 1])} b={frameOn([5.4, 2.1, 4.0], 3.4, 0.5, 0.5, [0.25, 0.05, 1])} />
    </>
  );
};

/* a6 – „And your 702 one? Done since '24. That's a museum piece, lil bro, frame it.“ */
export const A6: React.FC = () => {
  const { frame, duration, W, mouth } = useTalk("a");
  const c = [W("Done", 0.3), W("museum", 0.58), W("frame", 0.85)];
  const { i, f, len } = shots(frame, c, duration);
  const t = mouth(frame);
  if (i <= 1)
    return (
      <>
        <ShowroomSet frame={frame} turn={0.3}>
          <Truck kind="raptor" frame={frame} position={[0, 0, 0]} />
        </ShowroomSet>
        <Dude who="a" frame={frame} position={[5.6, 0, 4.2]} rotation={[0, -0.35, 0]} seed={2} talk={t} eyes="lid" look={i === 1 ? 0.6 : 0} />
        <S
          f={f}
          len={len}
          a={i === 0 ? frameOn([5.6, 2.62, 4.2], 2.8, 0.46, 0.5, [0.2, 0.03, 1]) : frameOn([5.6, 2.62, 4.2], 2.2, 0.46, 0.5, [-0.3, 0.03, 1])}
          b={i === 0 ? frameOn([5.6, 2.62, 4.2], 2.5, 0.46, 0.5, [0.15, 0.03, 1]) : frameOn([5.6, 2.62, 4.2], 2.0, 0.46, 0.5, [-0.25, 0.03, 1])}
        />
      </>
    );
  // Museum: alter TRX hinter Kordeln, Schild; auf „frame“ fällt ein Goldrahmen um B + Truck
  const drop = i === 3 ? 1 - ramp(f, 0, 9) : 1;
  return (
    <>
      <ShowroomSet frame={frame} turn={0} tint="#C9A044">
        <Truck kind="trx" frame={frame} position={[0, 0, 0]} lights={0.3} />
      </ShowroomSet>
      {[-6, -2, 2, 6].map((x) => (
        <Stanchion key={x} x={x} zz={4.6} />
      ))}
      <mesh position={[0, 0.95, 4.6]}>
        <boxGeometry args={[12, 0.08, 0.08]} />
        <meshStandardMaterial color="#8A1424" roughness={0.6} />
      </mesh>
      <group position={[4.8, 1.2, 5.2]} rotation={[-0.5, -0.2, 0]}>
        <mesh>
          <boxGeometry args={[2.4, 1.0, 0.08]} />
          <meshStandardMaterial color="#C9A044" metalness={0.8} roughness={0.3} />
        </mesh>
        <TextLabel text="EXHIBIT: 702 HP" width={2.2} height={0.5} position={[0, 0.18, 0.05]} color="#1A1A1A" bg={null} stroke={null} size={0.7} />
        <TextLabel text="ENDED 2024" width={2.0} height={0.36} position={[0, -0.22, 0.05]} color="#1A1A1A" bg={null} stroke={null} size={0.7} />
      </group>
      <Dude who="b" frame={frame} position={[-1.5, 0, 3.4]} rotation={[0, 0.1, 0]} seed={5} eyes={i === 3 ? "wide" : "dot"} mouth={i === 3 ? "o" : "smile"} />
      <group position={[-0.8, 2.6 + drop * 9, 3.0]}>
        <PictureFrame w={11.5} h={5.6} />
      </group>
      {i === 3 && f > 8 ? <Spray t={f - 8} origin={[-0.8, 0.2, 3.0]} dir={[0, 0.05, 0.1]} spread={0.4} count={90} color="#E6DCC8" size={0.3} g={0.0005} life={25} seed={51} opacity={0.5} /> : null}
      <S
        f={f}
        len={len}
        a={i === 2 ? frameOn([0, 2.4, 2.5], 9.5, 0.5, 0.5, [0.3, 0.12, 1]) : frameOn([-0.8, 2.6, 3.0], 9.0, 0.5, 0.5, [0, 0.05, 1])}
        b={i === 2 ? frameOn([0.5, 2.4, 2.5], 8.4, 0.5, 0.5, [0.25, 0.1, 1]) : frameOn([-0.8, 2.6, 3.0], 8.6, 0.5, 0.5, [0, 0.05, 1])}
        shake={i === 3 && f > 8 && f < 14 ? 0.12 : 0.02}
      />
    </>
  );
};

/* b6 – „Say less, big dawg, we settling this on the dirt. Comment who wins.“ */
export const B6: React.FC = () => {
  const { frame, duration, W, mouth } = useTalk("b");
  const c = [W("we", 0.35), W("Comment", 0.7)];
  const { i, f, len } = shots(frame, c, duration);
  const t = mouth(frame);
  if (i === 0) {
    const clap = Math.abs(Math.sin((f / 6) * Math.PI));
    return (
      <>
        <DirtWorld frame={frame} b={{ talk: t, position: [-6.5, 0, 1.6], rotation: [0, 0.4, 0], reach: [1.2, 1.2], spread: [-0.25 * clap, -0.25 * clap], bend: [0.4, 0.4] }} />
        {clap > 0.95 ? <Spray t={2} origin={[-6.3, 2.0, 2.4]} dir={[0, 0.04, 0.05]} spread={0.3} count={40} color={T.dust} size={0.3} g={0} life={8} seed={f} opacity={0.5} /> : null}
        <S f={f} len={len} a={frameOn([-6.5, 2.2, 1.6], 4.4, 0.5, 0.5, [0.3, 0.05, 1])} b={frameOn([-6.5, 2.2, 1.6], 3.8, 0.5, 0.5, [0.25, 0.05, 1])} />
      </>
    );
  }
  if (i === 1)
    return (
      <>
        <DirtWorld frame={frame} trxSpin={frame * 0.5} b={{ talk: t, position: [-6.5, 0, 1.6], rotation: [0, 0.4, 0], reach: [0.3, 1.5], spread: [0.3, -0.4] }} a={{ mouth: "smirk", rotation: [0, -0.9, 0] }} />
        <S f={f} len={len} a={frameOn([-3, 2.4, 0], 14, 0.5, 0.5, [0.15, 0.08, 1])} b={frameOn([-3, 2.4, 0], 12.5, 0.5, 0.5, [0.1, 0.08, 1])} />
      </>
    );
  return (
    <>
      <DirtWorld frame={frame} b={{ talk: t, position: [-6.5, 0, 1.6], rotation: [0, 0.05, 0], reach: [0.2, 1.55], bend: [0.2, 0], spread: [0.2, 0], lean: 0.12 }} />
      <S f={f} len={len} a={frameOn([-6.5, 2.4, 1.6], 3.2, 0.47, 0.5, [0, 0.03, 1])} b={frameOn([-6.5, 2.4, 1.6], 2.5, 0.47, 0.5, [0, 0.03, 1])} ease="out" />
    </>
  );
};

/* ------------------------------------------------------------------ */
/* slowmo – Zeitlupe: beide Trucks nebeneinander, Staubwolke, Gegenlicht, beide lachen aus dem Fenster */
/* ------------------------------------------------------------------ */
export const Slowmo: React.FC = () => {
  const { frame, duration } = useWords();
  const u = frame / duration;
  const zz = -14 + u * 6; // fahren langsam auf die Kamera zu (Front zeigt nach +z)
  const yaw = -Math.PI / 2;
  const bounce = (k: number) => Math.sin(frame * 0.12 + k) * 0.05;
  return (
    <>
      <DirtSet frame={frame * 0.3} sunX={0} />
      <Truck kind="raptor" frame={frame * 0.25} position={[2.75, 0, zz]} yaw={yaw} spin={-zz / 0.95} bounce={bounce(0)} dirt={0.3} />
      <Truck kind="trx" frame={frame * 0.25} position={[-2.75, 0, zz - 0.8]} yaw={yaw} spin={-zz / 0.95} bounce={bounce(2)} dirt={0.3} />
      {/* beide lehnen sich aus dem Fenster und lachen */}
      <Dude who="a" frame={frame * 0.35} position={[0.8, 0, zz + 1.6]} rotation={[0, -0.45, 0]} scale={0.95} eyes="happy" mouth="grin" lean={-0.15} reach={[1.4, 0.3]} spread={[0.9, 0.1]} />
      <Dude who="b" frame={frame * 0.35} position={[-0.8, 0, zz + 1.2]} rotation={[0, 0.45, 0]} scale={0.95} eyes="happy" mouth="grin" lean={-0.15} reach={[0.3, 1.4]} spread={[0.1, 0.9]} />
      <Spray t={frame * 0.35 + 30} origin={[0, 0.5, zz - 5]} dir={[0, 0.05, -0.12]} spread={0.5} count={320} color={T.dust} size={1.1} g={-0.0002} life={200} seed={61} opacity={0.45} />
      <Drift frame={frame * 0.3} center={[0, 2.5, zz]} size={[20, 6, 14]} color="#FFE0B0" count={160} dot={0.12} opacity={0.6} speed={[0.01, 0.004, 0]} />
      <S f={frame} len={duration} a={frameOn([0, 3.0, zz + 1], 16, 0.52, 0.5, [0, -0.04, 1])} b={frameOn([0, 3.0, zz + 1], 17, 0.52, 0.5, [0, -0.06, 1])} shake={0.008} ease="linear" />
    </>
  );
};

export const TRX_SCENES: Record<string, React.FC> = {
  intro: Intro,
  a1: A1,
  b1: B1,
  a2: A2,
  b2: B2,
  a3: A3,
  montage: Montage,
  b3: B3,
  a5: A5,
  b6: B6,
  slowmo: Slowmo,
};

const CUT: TransitionSpec = { kind: "cut" };
export const TRX_CONFIG: EpisodeConfig = {
  transitions: {
    a1: CUT,
    b1: CUT,
    a2: { kind: "whip", dir: 1 },
    b2: CUT,
    a3: { kind: "whip", dir: -1 },
    montage: CUT,
    b3: { kind: "whip", dir: 1 },
    a5: { kind: "whip", dir: -1 },
    b6: { kind: "whip", dir: 1 },
    slowmo: CUT,
  },
  filmLook: { grain: 0.07, vignette: 0.45, dof: [0.1, 0.12, 5] },
  statCards: { top: 330, frames: 36 },
  noHud: true,
};

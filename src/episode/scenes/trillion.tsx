/**
 * „Could You Spend a Trillion Dollars?“ (3D, 03.12.2026) – Szenen + HUD. Paket: docs/paket-trillion.md,
 * Drehbuch episodes/trillion.json. Schnitte auf Wort-Anker (captions.json, `W`), Ø ~2 s; Montage 8 × ~0,45 s.
 * Szenen-IDs = Drehbuch + `montage` (scripts/trillion_timeline.py). HUD „SPENT“-Balken = Running Gag, läuft am Ende rückwärts.
 */
import type { Caption } from "@remotion/captions";
import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { Shot, V3 } from "../kit/camera";
import type { TransitionSpec } from "../kit/transitions";
import { CAPTION_FONT } from "../overlays/fonts";
import { coverClear } from "../overlays/Cover";
import type { Timeline } from "../types";
import type { EpisodeConfig } from "./index";
import {
  Bag,
  Bills,
  Bundle,
  CarLot,
  CashPile,
  DeadTree,
  Diamond,
  Dome,
  Floor,
  Furnace,
  Glow,
  GoldBars,
  GoldStage,
  GoldToilet,
  Grave,
  Island,
  Jet,
  M,
  NeonRing,
  Phone,
  Pipe,
  Receipt,
  Rig,
  RocketShip,
  Sea,
  Shovel,
  Spot,
  Stars,
  Supercar,
  Throne,
  Tub,
  Vault,
  Villa,
  Yacht,
  You,
  YouProps,
} from "./trillionSets";
import { shots, Spray, useWords } from "./trxSets";
import { fly, frameOn, ramp } from "./zeitweltSets";

type Cam = { pos: V3; look: V3; fov: number };
const S: React.FC<{ readonly f: number; readonly len: number; readonly a: Cam; readonly b?: Cam; readonly shake?: number; readonly ease?: "smooth" | "linear" | "in" | "out" | "inOut" | "snap" }> = ({
  f,
  len,
  a,
  b,
  shake = 0.015,
  ease: e = "inOut",
}) => <Shot frame={f} duration={len} {...fly(a, b ?? a)} shake={shake} ease={e} />;

/** Augen-Pop: 1 → peak → hold in den ersten Bildern einer Einstellung. */
const popAt = (f: number, peak = 1.35, hold = 1.15) => (f < 0 ? 1 : f < 4 ? 1 + (peak - 1) * (f / 4) : f < 10 ? peak + (hold - peak) * ((f - 4) / 6) : hold);
/** Blick zur Kamera: Drehung um y, damit die Figur an `p` zur Kamera an `cam` schaut. */
const faceTo = (p: V3, cam: V3) => Math.atan2(cam[0] - p[0], cam[2] - p[2]);
const fog = (color: string, near: number, far: number) => <fog attach="fog" args={[color, near, far]} />;
const ease01 = (t: number) => Math.min(1, Math.max(0, t));

/* ------------------------------------------------------------------ */
/* hook – Handy, Geld explodiert, YOU staunt                           */
/* ------------------------------------------------------------------ */
const PHONE_AT: V3 = [0, 0, -3];
const VoidWorld: React.FC<{ readonly frame: number; readonly note: number; readonly balance: string; readonly glow?: number }> = ({ frame, note, balance, glow = 1 }) => (
  <>
    <color attach="background" args={[M.navy]} />
    {fog(M.navy, 14, 60)}
    <Dome id="void" top="#02040C" mid={M.navy2} low="#0A1A2A" />
    <Floor color="#070B18" rough={0.3} />
    <NeonRing r={5.5} />
    <Rig rim={M.green} f={1.4} />
    <group position={PHONE_AT} scale={1.6}>
      <Phone frame={frame} balance={balance} note={note} glow={glow} />
    </group>
  </>
);

export const Hook: React.FC = () => {
  const { frame, duration, W } = useWords();
  const wTril = W("trillion", 0.05);
  const wAcc = W("account", 0.3);
  const c = [W("One", 0.42), W("Easy", 0.78)];
  const { i, f, len } = shots(frame, c, duration);
  const tDep = wTril + 4; // Einzahlung schon bei „trillion“ (Bewegung direkt nach dem Cover)
  const note = ramp(frame, tDep - 4, tDep + 5);
  const bal = frame >= tDep ? "$1,000,000,000,000" : "$0.00";
  void wAcc;
  if (i === 0)
    return (
      <>
        <VoidWorld frame={frame} note={note} balance={bal} />
        <Bills t={frame - tDep - 3} center={[0, 4.4, -2.4]} mode="burst" dir={[0, 0.3, 1.5]} count={110} speed={1.15} seed={3} />
        <Glow at={[0, 4.6, -2.2]} size={6 * ease01(ramp(frame, wTril, wAcc))} color={M.green} opacity={0.5} />
        <S f={f} len={len} a={frameOn([0, 4.3, -2.6], 9.6, 0.52, 0.5, [0, 0.04, 1])} b={frameOn([0, 4.5, -2.6], 6.8, 0.5, 0.5, [0, 0.04, 1])} shake={frame >= tDep && frame < tDep + 10 ? 0.12 : 0.02} ease="out" />
      </>
    );
  if (i === 1) {
    const you: V3 = [0, 0, 1.6];
    const cam = frameOn([0, 2.45, 1.6], 2.3, 0.46, 0.5, [0.12, 0.04, 1]);
    const up = ramp(f, 2, 7);
    return (
      <>
        <VoidWorld frame={frame} note={1} balance={bal} />
        <You frame={frame} position={you} rotation={[0, faceTo(you, cam.pos) * 0.7, 0]} eyes="wide" pop={popAt(f)} brows={1} mouth="o" look={[0, 0.2]} armR={{ up: 0.2 + up * 2.5, out: 0.15, bend: 0.5 }} />
        <Bills t={f + 30} center={[0, 3.2, 0]} mode="burst" dir={[0, 0.3, 1.4]} count={90} speed={1} seed={5} />
        <pointLight position={[0, 2.6, 3.2]} color={M.green} intensity={5} distance={5} />
        <S f={f} len={len} a={cam} b={frameOn([0, 2.45, 1.6], 2.0, 0.46, 0.5, [0.1, 0.04, 1])} />
      </>
    );
  }
  const you: V3 = [0, 0, 1.6];
  const crack = Math.abs(Math.sin(f * 0.5));
  return (
    <>
      <VoidWorld frame={frame} note={1} balance={bal} />
      <You
        frame={frame}
        position={you}
        rotation={[0, 0.15, 0]}
        eyes="dollar"
        brows={0.7}
        mouth="grin"
        armL={{ up: 1.35, out: -0.42 - crack * 0.05, bend: 1.5 }}
        armR={{ up: 1.35, out: -0.42 - crack * 0.05, bend: 1.5 }}
        hop={Math.abs(Math.sin(f * 0.25)) * 0.08}
      />
      <Bills t={frame} center={[0, 7, 0]} size={[14, 14, 10]} count={180} seed={7} />
      <S f={f} len={len} a={frameOn([0, 3.4, 0.6], 9.5, 0.5, 0.5, [0.25, 0.1, 1])} b={frameOn([0, 3.0, 0.8], 7.8, 0.5, 0.5, [0.18, 0.08, 1])} />
    </>
  );
};

/* ------------------------------------------------------------------ */
/* car – Showroom, Bündel auf die Haube, Balken rührt sich nicht       */
/* ------------------------------------------------------------------ */
const CAR_YOU: V3 = [2.9, 0, 2.3];
const ShowroomWorld: React.FC<{ readonly frame: number; readonly bundleOnHood?: boolean }> = ({ frame, bundleOnHood }) => (
  <>
    <color attach="background" args={["#04060E"]} />
    {fog("#04060E", 12, 45)}
    <Floor color="#06080F" rough={0.18} />
    <NeonRing r={4.2} />
    <mesh position={[0, 0.06, 0]}>
      <cylinderGeometry args={[4.0, 4.0, 0.12, 64]} />
      <meshStandardMaterial color="#10131C" roughness={0.3} metalness={0.6} />
    </mesh>
    {/* Glaswand mit Lichtstreifen */}
    {Array.from({ length: 9 }, (_, k) => (
      <mesh key={k} position={[-12 + k * 3, 4, -9]}>
        <boxGeometry args={[0.12, 8, 0.1]} />
        <meshBasicMaterial color={k % 3 === 1 ? M.green : "#9FB4D8"} toneMapped={false} />
      </mesh>
    ))}
    <group rotation={[0, 0.3 + frame * 0.0025, 0]} position={[0, 0.12, 0]}>
      <Supercar color="#14C96F" />
      {bundleOnHood ? <Bundle position={[0, 0.98, 1.55]} rotation={[0.15, 0.3, 0]} scale={1.3} /> : null}
    </group>
    <Spot at={[0, 0, 0]} h={10} r={4} opacity={0.08} />
    <Rig rim={M.green} k={2.4} f={1.4} />
  </>
);

export const Car: React.FC = () => {
  const { frame, duration, W } = useWords();
  const wGrand = W("grand", 0.3);
  const c = [W("Watch", 0.38), W("Zero", 0.55)];
  const { i, f, len } = shots(frame, c, duration);
  const slapped = frame >= wGrand;
  if (i === 0) {
    const sw = ramp(frame, wGrand - 7, wGrand);
    return (
      <>
        <ShowroomWorld frame={frame} bundleOnHood={slapped} />
        <You
          frame={frame}
          position={CAR_YOU}
          rotation={[0, -0.55, 0]}
          eyes={slapped ? "happy" : "open"}
          brows={0.6}
          mouth="grin"
          look={[-0.6, 0]}
          armL={{ up: 2.7 - sw * 1.6, out: -0.2, bend: 0.3 }}
          holdL={!slapped ? <Bundle position={[0, -0.12, 0]} rotation={[Math.PI / 2, 0, 0]} scale={1.3} /> : undefined}
          armR={{ up: 0.3, out: 0.35, bend: 1.2 }}
        />
        {slapped ? <Spray t={frame - wGrand} origin={[1.4, 1.2, 1.7]} dir={[0, 0.12, 0.05]} spread={0.5} count={40} color={M.green} size={0.25} g={0.004} life={14} additive seed={2} /> : null}
        <S f={f} len={len} a={frameOn([1.0, 1.0, 0.8], 8.4, 0.6, 0.5, [0.75, 0.14, 1])} b={frameOn([1.1, 1.0, 0.8], 7.6, 0.6, 0.5, [0.7, 0.13, 1])} />
      </>
    );
  }
  if (i === 1)
    return (
      <>
        <ShowroomWorld frame={frame} bundleOnHood />
        <You frame={frame} position={CAR_YOU} rotation={[0, 0.1, 0]} eyes="open" brows={0.9} mouth="smile" look={[0, 1]} nod={-0.25} armL={{ up: 0.25, out: 0.65, bend: 1.7 }} armR={{ up: 0.25, out: 0.65, bend: 1.7 }} />
        <S f={f} len={len} a={frameOn([2.9, 2.3, 2.3], 4.0, 0.62, 0.5, [0.1, -0.45, 1])} b={frameOn([2.9, 2.3, 2.3], 3.6, 0.62, 0.5, [0.08, -0.5, 1])} />
      </>
    );
  const twitch = f > 8 && f % 9 < 2 ? 1 : 0;
  return (
    <>
      <ShowroomWorld frame={frame} bundleOnHood />
      <You frame={frame} position={CAR_YOU} rotation={[0, 0.2, 0]} eyes="lid" brows={-0.35 + twitch * 0.2} mouth="flat" look={[0, 0.8]} nod={-0.12} blinkSeed={99} />
      <S f={f} len={len} a={frameOn([2.9, 2.5, 2.3], 1.9, 0.46, 0.5, [0.2, 0.02, 1])} b={frameOn([2.9, 2.5, 2.3], 1.7, 0.46, 0.5, [0.2, 0.02, 1])} shake={0.006} />
    </>
  );
};

/* ------------------------------------------------------------------ */
/* more – 1.000 Autos von oben                                         */
/* ------------------------------------------------------------------ */
const LotWorld: React.FC<{ readonly frame: number }> = ({ frame }) => (
  <>
    <color attach="background" args={[M.navy]} />
    {fog("#0A1022", 40, 220)}
    <Dome id="lot" top="#02040C" mid={M.navy2} low="#13203D" />
    <Stars count={180} opacity={0.6} />
    <CarLot n={1000} cols={40} />
    <group position={[0, 0, 0]}>
      <Supercar color={M.green} glow={M.green} spin={0} />
    </group>
    <Rig rim="#7FA8FF" k={2.0} f={1.2} amb={0.5} />
    <pointLight position={[0, 6, 0]} color={M.green} intensity={20 + 4 * Math.sin(frame * 0.2)} distance={18} />
  </>
);

export const More: React.FC = () => {
  const { frame, duration, W } = useWords();
  const c = [W("The", 0.5)];
  const { i, f, len } = shots(frame, c, duration);
  if (i === 0)
    return (
      <>
        <LotWorld frame={frame} />
        <You frame={frame} position={[0, 1.3, 0.2]} eyes="happy" mouth="grin" brows={0.8} armL={{ up: 2.8, out: 0.3, bend: 0.2 }} armR={{ up: 2.8, out: 0.3, bend: 0.2 }} hop={Math.abs(Math.sin(f * 0.3)) * 0.2} />
        <S f={f} len={len} a={frameOn([0, 1.5, 0], 12, 0.52, 0.5, [0, 0.9, 1])} b={frameOn([0, 0, -8], 120, 0.5, 0.5, [0, 3.2, 1])} ease="in" shake={0.005} />
      </>
    );
  const blink = (f > 6 && f < 10) || (f > 16 && f < 20);
  return (
    <>
      <LotWorld frame={frame} />
      <You frame={frame} position={[0, 1.3, 0.2]} rotation={[0, 0.1, 0]} eyes={blink ? "closed" : "wide"} pop={1.1} brows={1} worry={0.3} mouth="flat" look={[0, 1]} nod={-0.2} armL={{ up: 0.1, out: 0.3 }} armR={{ up: 0.1, out: 0.3 }} />
      <S f={f} len={len} a={frameOn([0, 3.2, 0.2], 3.2, 0.5, 0.5, [0.15, 0.05, 1])} b={frameOn([0, 3.3, 0.2], 2.6, 0.48, 0.5, [0.12, 0.04, 1])} />
    </>
  );
};

/* ------------------------------------------------------------------ */
/* mansion – Villa (Arschbombe) + Yacht                                */
/* ------------------------------------------------------------------ */
export const Mansion: React.FC = () => {
  const { frame, duration, W } = useWords();
  const c = [W("half", 0.5)];
  const { i, f, len } = shots(frame, c, duration);
  if (i === 0) {
    const T0 = Math.max(18, len * 0.72);
    const u = Math.min(1, f / T0);
    const x = -1.6 + u * 1.6;
    const z = -1.0 + u * 1.6;
    const y = 3.65 + Math.sin(u * Math.PI) * 1.6 - u * 3.65 - (u >= 1 ? 1.4 : 0);
    const land = Math.max(0, f - T0);
    return (
      <>
        <color attach="background" args={[M.navy]} />
        {fog("#081124", 30, 110)}
        <Dome id="villa" top="#02040C" mid="#0B1430" low="#1A2A50" />
        <Stars />
        <Villa frame={frame} />
        <You frame={frame} position={[x, y, z]} rotation={[u * 1.4, 0.3, 0]} eyes="happy" mouth="grin" brows={1} armL={{ up: 1.0, out: -0.2, bend: 1.8 }} armR={{ up: 1.0, out: -0.2, bend: 1.8 }} sit={u > 0.1 && u < 1 ? 1 : 0} />
        {land > 0 ? <Spray t={land} origin={[0, 0.3, 0.6]} dir={[0, 0.38, 0.06]} spread={0.55} count={240} color="#BFF6FF" size={0.36} g={0.012} life={40} seed={4} opacity={0.85} /> : null}
        <Rig rim="#7FD8FF" key1="#FFE2B0" k={1.4} f={1.0} amb={0.4} />
        <S f={f} len={len} a={frameOn([0.3, 4.6, -3], 20, 0.5, 0.5, [0.55, 0.16, 1])} b={frameOn([0.3, 4.4, -3], 18, 0.5, 0.5, [0.5, 0.15, 1])} />
      </>
    );
  }
  const bow: V3 = [9.4, 2.75, 0];
  return (
    <>
      <color attach="background" args={["#030713"]} />
      {fog("#06102A", 40, 160)}
      <Dome id="sea" top="#02040C" mid="#0A1533" low="#1B2D58" />
      <Stars count={300} />
      <Sea frame={frame} />
      <Yacht frame={frame} />
      <You frame={frame} position={bow} rotation={[0, 1.15, 0]} eyes="happy" mouth="grin" brows={0.8} armL={{ up: 0.3, out: 1.45, bend: 0.1 }} armR={{ up: 0.3, out: 1.45, bend: 0.1 }} />
      <Rig rim="#9FC8FF" key1="#DDE8FF" k={1.8} f={1.5} amb={0.45} />
      <S f={f} len={len} a={frameOn([8.2, 3.6, 0], 10.5, 0.52, 0.5, [1, 0.13, 0.72])} b={frameOn([8.5, 3.6, 0], 9.4, 0.52, 0.5, [1, 0.12, 0.8])} shake={0.01} />
    </>
  );
};

/* ------------------------------------------------------------------ */
/* check – Kassenbon, 0,1 %, Schulterzucken                            */
/* ------------------------------------------------------------------ */
const ReceiptWorld: React.FC<{ readonly unroll: number }> = ({ unroll }) => (
  <>
    <color attach="background" args={["#05070F"]} />
    {fog("#05070F", 10, 40)}
    <Floor color="#0A0E1A" rough={0.4} />
    <group position={[-0.6, 0, -0.8]}>
      <Receipt top={26} w={2.2} unroll={unroll} />
    </group>
    <Spot at={[0, 0, 0.6]} h={12} r={3} opacity={0.1} />
    <Rig rim={M.green} k={2.2} f={1.4} />
    <pointLight position={[0, 9, 2]} color="#DDE8FF" intensity={10} distance={20} />
  </>
);

export const Check: React.FC = () => {
  const { frame, duration, W } = useWords();
  const c = [W("Zero", 0.3), W("Rookie", 0.62)];
  const { i, f, len } = shots(frame, c, duration);
  const you: V3 = [0.6, 0, 1.0];
  if (i === 0)
    return (
      <>
        <ReceiptWorld unroll={ramp(frame, 0, 28)} />
        <You frame={frame} position={you} rotation={[0, -0.3, 0]} eyes="open" brows={0.9} mouth="o" look={[-0.4, 1]} nod={-0.3} />
        <S f={f} len={len} a={frameOn([0, 5, 0], 13, 0.6, 0.5, [0.15, -0.25, 1])} b={frameOn([0, 6, 0], 14, 0.62, 0.5, [0.12, -0.3, 1])} />
      </>
    );
  if (i === 1)
    return (
      <>
        <ReceiptWorld unroll={1} />
        <You frame={frame} position={you} rotation={[0, 0.15, 0]} eyes="wide" pop={popAt(f, 1.3, 1.15)} brows={1} worry={1} mouth="o" sweat={ramp(f, 2, 8)} look={[0, 1]} nod={-0.12} />
        <S f={f} len={len} a={frameOn([0.6, 2.5, 1.0], 1.9, 0.47, 0.5, [0.15, 0.03, 1])} b={frameOn([0.6, 2.5, 1.0], 1.75, 0.47, 0.5, [0.15, 0.03, 1])} />
      </>
    );
  const sh = ramp(f, 0, 6);
  return (
    <>
      <ReceiptWorld unroll={1} />
      <You frame={frame} position={you} rotation={[0, 0.2, 0]} eyes="lid" brows={0.4} worry={0.8} mouth="smirk" sweat={1} turnHead={0.15} armL={{ up: 0.25 + sh * 0.35, out: 0.4 + sh * 0.7, bend: 0.4 + sh * 1.1 }} armR={{ up: 0.25 + sh * 0.35, out: 0.4 + sh * 0.7, bend: 0.4 + sh * 1.1 }} hop={sh * 0.05} />
      <S f={f} len={len} a={frameOn([0.6, 1.9, 1.0], 3.8, 0.5, 0.5, [0.2, 0.05, 1])} b={frameOn([0.6, 1.9, 1.0], 3.4, 0.5, 0.5, [0.2, 0.05, 1])} />
    </>
  );
};

/* ------------------------------------------------------------------ */
/* montage – Kaufrausch (8 × ~0,45 s, Gold)                            */
/* ------------------------------------------------------------------ */
export const Montage: React.FC = () => {
  const { frame, duration } = useWords();
  const n = 8;
  const cuts = Array.from({ length: n - 1 }, (_, k) => Math.round((duration / n) * (k + 1)));
  const { i, f, len } = shots(frame, cuts, duration);
  const you = (p: Partial<YouProps>) => <You frame={frame} eyes="happy" mouth="grin" brows={0.8} {...p} />;
  const cam = (p: V3, H: number, dir: V3 = [0.25, 0.12, 1], yf = 0.5) => <S f={f} len={len} a={frameOn(p, H, yf, 0.5, dir)} b={frameOn(p, H * 0.88, yf, 0.5, dir)} shake={0.03} />;
  switch (i) {
    case 0:
      return (
        <>
          <GoldStage frame={frame} id="jet" />
          <group position={[-1, 2.2, -3]} rotation={[0, 0.25, 0]}>
            <Jet />
          </group>
          {you({ position: [1.8, 0, 1.2], rotation: [0, -0.3, 0], armR: { up: 2.9, out: 0.4, bend: 0.3 + Math.abs(Math.sin(f * 0.8)) * 0.6 } })}
          {cam([0, 2.5, 0], 9)}
        </>
      );
    case 1:
      return (
        <>
          <GoldStage frame={frame} id="toilet" hue={1} />
          <group position={[0, 0, 0]}>
            <GoldToilet />
          </group>
          {you({ position: [0, 0.55, 0.15], sit: 1, crown: true, armR: { up: 2.6, out: 0.3, bend: 0.4 }, armL: { up: 0.3, out: 0.3 } })}
          {cam([0, 1.9, 0], 5.0, [0.85, 0.22, 1])}
        </>
      );
    case 2:
      return (
        <>
          <GoldStage frame={frame} id="diamond" />
          <group position={[-0.9, 2.2, 0]}>
            <Diamond frame={frame} />
          </group>
          {you({ position: [1.0, 0, 0.6], rotation: [0, -0.7, 0], eyes: "dollar", armL: { up: 1.5, out: -0.4, bend: 0.6 }, armR: { up: 1.3, out: 0.2, bend: 0.8 } })}
          {cam([0, 2.1, 0.3], 5.2)}
        </>
      );
    case 3:
      return (
        <>
          <GoldStage frame={frame} id="rocket" hue={1} />
          <group position={[-1.2, ramp(f, 2, len) * 1.5, -1]}>
            <RocketShip frame={frame} />
          </group>
          <Spray t={f + 6} origin={[-1.2, 0.2, -1]} dir={[0, 0.02, 0.08]} spread={0.6} count={120} color="#FFD08A" size={0.6} g={-0.0005} life={30} seed={9} opacity={0.6} />
          {you({ position: [1.6, 0, 1.2], rotation: [0, -0.2, 0], armR: { up: 2.4, out: 0.5, bend: 1.6 } })}
          {cam([0, 3.4, 0], 9.5, [0.2, 0.05, 1])}
        </>
      );
    case 4:
      return (
        <>
          <GoldStage frame={frame} id="island" />
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]}>
            <circleGeometry args={[40, 48]} />
            <meshStandardMaterial color="#19B5C9" roughness={0.2} metalness={0.2} emissive="#0E7F9A" emissiveIntensity={0.4} />
          </mesh>
          <Island />
          {you({ position: [1.4, 0.35, 2.2], armL: { up: 2.8, out: 0.3 }, armR: { up: 2.8, out: 0.3 } })}
          {cam([0, 1.2, 0], 13, [0.3, 0.9, 1])}
        </>
      );
    case 5:
      return (
        <>
          <GoldStage frame={frame} id="statue" hue={1} />
          <mesh position={[0, 0.5, -1.5]}>
            <boxGeometry args={[3.2, 1.0, 3.2]} />
            <meshStandardMaterial color="#F2EEE6" roughness={0.6} />
          </mesh>
          <You frame={frame} position={[0, 1.0, -1.5]} scale={3} gold mouth="grin" armR={{ up: 2.9, out: 0.2, bend: 0.1 }} />
          {you({ position: [1.4, 0, 2.2], rotation: [0, -0.4, 0], armR: { up: 2.4, out: -0.3, bend: 0.2 }, look: [-0.4, 1] })}
          {cam([0, 5.5, 0], 13, [0.2, 0.08, 1])}
        </>
      );
    case 6:
      return (
        <>
          <GoldStage frame={frame} id="tub" />
          <Tub />
          {you({ position: [0, -0.8, 0], eyes: "dollar", armL: { up: 2.3, out: 0.6, bend: 0.3 }, armR: { up: 2.3, out: 0.6, bend: 0.3 } })}
          <CashPile at={[0, 0.7, 0]} r={1.3} h={0.5} count={60} seed={21} />
          <Bills t={frame} center={[0, 4, 0]} size={[5, 5, 3]} count={60} seed={23} />
          {cam([0, 1.8, 0], 4.6)}
        </>
      );
    default:
      return (
        <>
          <GoldStage frame={frame} id="throne" hue={1} />
          <group position={[0, 0, -0.4]}>
            <Throne />
          </group>
          {you({ position: [0, 0.6, -0.1], sit: 1, crown: true, eyes: "lid", mouth: "smirk", armL: { up: 0.5, out: 0.5, bend: 1.2 }, armR: { up: 0.5, out: 0.5, bend: 1.2 } })}
          <Bills t={frame} center={[0, 5, 0]} size={[7, 6, 4]} count={90} seed={27} />
          {cam([0, 2.3, 0], 5.6)}
        </>
      );
  }
};

/* ------------------------------------------------------------------ */
/* throw – Tüten weg, Ofen, Tag/Nacht                                  */
/* ------------------------------------------------------------------ */
const FURNACE_YOU: V3 = [1.9, 0, 1.6];
/** Schaufel-Bewegung (0..1 → Arme). */
const shovelArms = (ph: number): Pick<YouProps, "armL" | "armR"> => {
  const s = (Math.sin(ph) + 1) / 2;
  return { armL: { up: 0.9 + s * 0.9, out: -0.3, bend: 0.6 + s * 0.4 }, armR: { up: 0.7 + s * 0.9, out: -0.5, bend: 0.9 } };
};
const FurnaceWorld: React.FC<{ readonly frame: number; readonly web?: number; readonly sky?: number; readonly red?: number; readonly pile?: number }> = ({ frame, web = 0, sky = -1, red = 0, pile = 1 }) => {
  const day = sky >= 0 ? (Math.sin(sky) + 1) / 2 : 0;
  return (
    <>
      <color attach="background" args={["#07060A"]} />
      {fog("#07060A", 10, 40)}
      <Floor color="#120D0C" rough={0.7} />
      {/* Rückwand mit Fenster (Tag/Nacht) */}
      <mesh position={[0, 4, -3.2]}>
        <boxGeometry args={[18, 10, 0.3]} />
        <meshStandardMaterial color={red ? "#2A0A0E" : "#1A1214"} roughness={0.9} />
      </mesh>
      <mesh position={[-2.6, 5.7, -3.0]}>
        <planeGeometry args={[1.8, 1.4]} />
        <meshBasicMaterial color={sky >= 0 ? `hsl(${210 - day * 170}, ${40 + day * 40}%, ${8 + day * 50}%)` : "#0B1430"} toneMapped={false} />
      </mesh>
      {sky >= 0 ? (
        <mesh position={[-2.6 + Math.cos(sky) * 0.6, 5.7 + Math.sin(sky) * 0.45, -2.98]}>
          <circleGeometry args={[0.16, 20]} />
          <meshBasicMaterial color={day > 0.5 ? "#FFE9A8" : "#E8EEFF"} toneMapped={false} />
        </mesh>
      ) : null}
      {[-1, 1].map((s) => (
        <mesh key={s} position={[-2.6 + s * 0.95, 5.7, -2.95]}>
          <boxGeometry args={[0.12, 1.6, 0.1]} />
          <meshStandardMaterial color="#2B2B2B" />
        </mesh>
      ))}
      <Furnace frame={frame} web={web} />
      <CashPile at={[4.2, 0, 0.2]} r={2.2} h={1.8 * pile} count={200} seed={13} />
      <ambientLight intensity={0.25} />
      <directionalLight position={[3, 7, 9]} color="#FFD9B0" intensity={1.2} />
      <directionalLight position={[-4, 5, -6]} color={red ? M.red : "#FF9A4A"} intensity={1.6} />
      {red ? <pointLight position={[0, 6, 4]} color={M.red} intensity={14 * red} distance={20} /> : null}
    </>
  );
};

export const Throw: React.FC = () => {
  const { frame, duration, W } = useWords();
  const c = [W("Just", 0.3), W("A", 0.55)];
  const { i, f, len } = shots(frame, c, duration);
  if (i === 0) {
    const fl = ramp(f, 0, 8);
    return (
      <>
        <color attach="background" args={["#0B0812"]} />
        {fog("#0B0812", 8, 30)}
        <Floor color="#120E16" rough={0.6} />
        <You frame={frame} position={[0, 0, 0.5]} rotation={[0, 0.1, 0]} eyes="lid" brows={-1} mouth="frown" armL={{ up: 0.4 + fl * 2.4, out: 0.6, bend: 0.2 }} armR={{ up: 0.4 + fl * 2.4, out: 0.6, bend: 0.2 }} />
        {[0, 1, 2, 3].map((k) => {
          const tt = Math.max(0, f - 4);
          const vx = [-0.02, -0.008, 0.008, 0.02][k];
          return (
            <Bag
              key={k}
              color={["#111111", "#F2F2F2", "#C8102E", M.gold][k]}
              position={[[-0.7, -0.25, 0.25, 0.7][k] + vx * 1.4 * tt, 2.3 + (0.07 + k * 0.008) * tt - 0.0019 * tt * tt, 0.9 + 0.01 * tt]}
              rotation={[tt * 0.08 * (k + 1), tt * 0.05, tt * 0.06]}
              scale={1.1}
            />
          );
        })}
        <Rig rim="#B07AFF" k={1.8} f={1.3} amb={0.4} />
        <S f={f} len={len} a={frameOn([0, 2.2, 0.5], 5.2, 0.5, 0.5, [0.15, 0.05, 1])} b={frameOn([0, 2.2, 0.5], 4.6, 0.5, 0.5, [0.15, 0.05, 1])} />
      </>
    );
  }
  if (i === 1)
    return (
      <>
        <FurnaceWorld frame={frame} />
        <You frame={frame} position={FURNACE_YOU} rotation={[0, -0.45, 0]} eyes="happy" mouth="grin" brows={0.6} {...shovelArms(frame * 0.35)} holdL={<Shovel />} />
        <Spray t={(frame * 1) % 20} origin={[0, 1.8, 0.8]} dir={[0, 0.12, 0.04]} spread={0.4} count={50} color="#FFB347" size={0.12} g={-0.0008} life={20} additive seed={frame % 3} />
        <S f={f} len={len} a={frameOn([1.2, 2.3, 1.0], 7.0, 0.5, 0.5, [0.12, 0.1, 1])} b={frameOn([1.2, 2.3, 1.0], 6.2, 0.5, 0.5, [0.1, 0.1, 1])} />
      </>
    );
  return (
    <>
      <FurnaceWorld frame={frame} sky={frame * 0.9} />
      <You frame={frame} position={FURNACE_YOU} rotation={[0, -0.45, 0]} eyes="lid" mouth="flat" brows={0} {...shovelArms(frame * 1.4)} holdL={<Shovel />} />
      <S f={f} len={len} a={frameOn([0.5, 3.0, 0.0], 9.4, 0.5, 0.5, [0.12, 0.12, 1])} shake={0.004} />
    </>
  );
};

/* ------------------------------------------------------------------ */
/* years – altern, Skelett schaufelt weiter                            */
/* ------------------------------------------------------------------ */
export const Years: React.FC = () => {
  const { frame, duration, W } = useWords();
  const c = [W("You'd", 0.55)];
  const { i, f, len } = shots(frame, c, duration);
  if (i === 0) {
    const age = ramp(f, 2, len - 2);
    return (
      <>
        <FurnaceWorld frame={frame} web={age} sky={frame * 2.2} />
        <You frame={frame} position={FURNACE_YOU} rotation={[0, -0.2, 0]} eyes={age > 0.6 ? "lid" : "open"} mouth="flat" brows={-0.2 * age} worry={age * 0.6} age={age} lean={age * 0.25} {...shovelArms(frame * (0.9 - age * 0.5))} holdL={<Shovel />} />
        <S f={f} len={len} a={frameOn([1.9, 2.3, 1.6], 3.6, 0.5, 0.5, [0.15, 0.06, 1])} b={frameOn([1.9, 2.4, 1.6], 3.0, 0.48, 0.5, [0.1, 0.05, 1])} />
      </>
    );
  }
  return (
    <>
      <FurnaceWorld frame={frame} web={1.4} />
      <You frame={frame} position={FURNACE_YOU} rotation={[0, -0.35, 0]} skeleton talk={Math.abs(Math.sin(f * 0.3)) * 0.6} lean={0.18} {...shovelArms(frame * 0.4)} holdL={<Shovel />} />
      <Spray t={20} origin={[1.9, 2.8, 1.6]} dir={[0, 0.0, 0.0]} spread={2.5} count={60} color="#C9C2B0" size={0.08} g={0} life={1000} seed={8} opacity={0.35} />
      <S f={f} len={len} a={frameOn([1.6, 2.2, 1.4], 5.0, 0.5, 0.5, [0.35, 0.1, 1])} b={frameOn([1.8, 2.4, 1.5], 3.4, 0.47, 0.5, [0.3, 0.06, 1])} />
    </>
  );
};

/* ------------------------------------------------------------------ */
/* twist – Standbild rot, Tresor mit Geldrohr                          */
/* ------------------------------------------------------------------ */
export const Twist: React.FC = () => {
  const { frame, duration, W } = useWords();
  const c = [W("At", 0.4), W("hundred", 0.72)];
  const { i, f, len } = shots(frame, c, duration);
  if (i === 0) {
    const frozen = 14; // Standbild: alles steht
    return (
      <>
        <FurnaceWorld frame={frozen} web={1.4} red={1} />
        <You frame={frozen} position={FURNACE_YOU} rotation={[0, -0.35, 0]} turnHead={0.35 * ramp(f, 0, 5)} skeleton talk={ramp(f, 4, 9)} lean={0.18} {...shovelArms(2.2)} holdL={<Shovel />} />
        <S f={f} len={len} a={frameOn([1.8, 2.4, 1.5], 4.4, 0.47, 0.5, [0.12, 0.05, 1])} b={frameOn([1.9, 2.5, 1.6], 1.7, 0.46, 0.5, [0.08, 0.03, 1])} ease="snap" shake={0.03} />
      </>
    );
  }
  return (
    <>
      <color attach="background" args={["#120306"]} />
      {fog("#120306", 14, 50)}
      <Floor color="#1A0A0D" rough={0.5} />
      <Vault frame={frame} red={1} />
      <Pipe at={[0, 8.5, -4]} />
      <Bills t={frame} center={[0, 8.3, -4]} size={[2.2, 8.3, 2.2]} mode="stream" count={260} speed={1.3} seed={31} scale={1.2} />
      <CashPile at={[0, 0, -4]} r={4.2} h={2.6} count={320} seed={33} grow={0.35 + ramp(f, 0, len) * 0.65} />
      <ambientLight intensity={0.55} />
      <directionalLight position={[4, 8, 10]} color="#FFD9D0" intensity={2.0} />
      <directionalLight position={[-6, 6, 2]} color={M.red} intensity={2.2} />
      {i === 1 ? (
        <S f={f} len={len} a={frameOn([0, 4.5, -4], 15, 0.52, 0.5, [0.2, 0.12, 1])} b={frameOn([0, 4.2, -4], 12.5, 0.52, 0.5, [0.15, 0.1, 1])} />
      ) : (
        <S f={f} len={len} a={frameOn([0, 3.6, -4], 8.5, 0.5, 0.5, [0.45, -0.22, 1])} b={frameOn([0, 3.8, -4], 7.4, 0.5, 0.5, [0.5, -0.25, 1])} shake={0.03} />
      )}
    </>
  );
};

/* ------------------------------------------------------------------ */
/* reverse – ein Bündel rein, Lawine raus, Schädel taucht auf          */
/* ------------------------------------------------------------------ */
export const Reverse: React.FC = () => {
  const { frame, duration, W } = useWords();
  const c = [W("earn", 0.38), W("The", 0.68)];
  const { i, f, len } = shots(frame, c, duration);
  if (i === 0) {
    const u = ramp(f, 4, 18);
    const bx = 1.2 - u * 1.2;
    const by = 2.4 + Math.sin(u * Math.PI) * 1.2 - u * 0.8;
    return (
      <>
        <FurnaceWorld frame={frame} web={1.4} red={1} />
        <You frame={frame} position={FURNACE_YOU} rotation={[0, -0.6, 0]} skeleton lean={0.1} armL={{ up: 0.6 + u * 1.4, out: -0.2, bend: 0.5 }} armR={{ up: 0.3, out: 0.2 }} />
        {u < 1 ? <Bundle position={[bx, by, 1.1 - u * 0.4]} rotation={[u * 6, u * 3, 0]} scale={0.9} /> : <Spray t={f - 18} origin={[0, 1.7, 0.8]} dir={[0, 0.1, 0.05]} spread={0.4} count={30} color="#FFB347" size={0.15} g={-0.001} life={12} additive seed={4} />}
        <S f={f} len={len} a={frameOn([0.8, 2.0, 0.8], 5.4, 0.5, 0.5, [0.45, 0.1, 1])} b={frameOn([0.8, 2.0, 0.8], 5.0, 0.5, 0.5, [0.45, 0.1, 1])} />
      </>
    );
  }
  if (i === 1)
    return (
      <>
        <FurnaceWorld frame={frame} web={1.4} red={1} pile={1.3} />
        <You frame={frame} position={FURNACE_YOU} rotation={[0, -0.6, 0]} skeleton talk={1} armL={{ up: 2.6, out: 0.5 }} armR={{ up: 2.6, out: 0.5 }} />
        <Bills t={frame} center={[1.5, 12, 1.2]} size={[5, 12, 4]} mode="stream" count={320} speed={1.6} seed={41} scale={1.3} />
        <CashPile at={[1.6, 0, 1.4]} r={3.6} h={3.2} count={360} seed={43} grow={ramp(f, 0, len)} />
        <S f={f} len={len} a={frameOn([1.2, 3.2, 1.2], 9, 0.5, 0.5, [0.35, 0.12, 1])} b={frameOn([1.2, 3.4, 1.2], 10.5, 0.5, 0.5, [0.35, 0.12, 1])} shake={0.04} />
      </>
    );
  const rise = ramp(f, 0, 8);
  return (
    <>
      <FurnaceWorld frame={frame} web={1.4} red={1} pile={1.3} />
      <CashPile at={[1.6, 0, 1.4]} r={3.6} h={3.2} count={360} seed={43} grow={1} />
      <You frame={frame} position={[1.7, -1.0 + rise * 0.55, 1.9]} rotation={[0, 0.2, 0]} skeleton talk={ramp(f, 6, 12)} nod={-0.35} armL={{ up: 0.2, out: 0.2 }} armR={{ up: 0.2, out: 0.2 }} />
      <S f={f} len={len} a={frameOn([1.7, 2.0, 1.9], 2.6, 0.5, 0.5, [0.15, 0.25, 1])} b={frameOn([1.7, 2.0, 1.9], 2.3, 0.5, 0.5, [0.15, 0.25, 1])} />
    </>
  );
};

/* ------------------------------------------------------------------ */
/* trap – Friedhof, Geld quillt aus dem Grab                           */
/* ------------------------------------------------------------------ */
const GraveWorld: React.FC<{ readonly frame: number; readonly grow: number }> = ({ frame, grow }) => (
  <>
    <color attach="background" args={["#0A0306"]} />
    {fog("#1A0509", 8, 40)}
    <Dome id="grave" top="#050104" mid="#2A060C" low="#4A0D16" />
    <mesh position={[-12, 14, -40]}>
      <circleGeometry args={[3.4, 32]} />
      <meshBasicMaterial color="#FF5A4A" toneMapped={false} fog={false} />
    </mesh>
    <Glow at={[-12, 14, -41]} size={22} color={M.red} opacity={0.5} />
    <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
      <planeGeometry args={[120, 120]} />
      <meshStandardMaterial color="#120A0C" roughness={1} />
    </mesh>
    <Grave position={[0, 0, -0.8]} main scale={1.3} />
    <Grave position={[-3.6, 0, -3]} rotation={[0, 0.2, -0.08]} />
    <Grave position={[3.4, 0, -2.6]} rotation={[0, -0.3, 0.06]} />
    <Grave position={[-6, 0, -7]} rotation={[0, 0.1, 0.1]} />
    <Grave position={[6.5, 0, -8]} rotation={[0, -0.2, -0.05]} />
    <DeadTree at={[-5.5, 0, -4.5]} s={1.3} />
    {/* Erdhügel + Geld */}
    <mesh position={[0, 0, 1.2]} scale={[1.3, 0.35, 2.1]}>
      <sphereGeometry args={[1, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2]} />
      <meshStandardMaterial color="#2A1A14" roughness={1} />
    </mesh>
    <CashPile at={[0, 0.2, 1.3]} r={1.6} h={1.6} count={150} seed={51} grow={grow} />
    <Bills t={frame} center={[0, 0.4, 1.3]} mode="burst" dir={[0, 1.6, 0.25]} count={120} speed={0.9} seed={53} />
    <ambientLight intensity={0.4} />
    <directionalLight position={[-6, 8, -6]} color={M.red} intensity={2.6} />
    <directionalLight position={[3, 4, 10]} color="#FFD9D0" intensity={1.6} />
  </>
);

export const Trap: React.FC = () => {
  const { frame, duration, W } = useWords();
  const c = [W("You'll", 0.4)];
  const { i, f, len } = shots(frame, c, duration);
  if (i === 0)
    return (
      <>
        <GraveWorld frame={frame} grow={0.3 + ramp(frame, 0, duration) * 0.7} />
        <S f={f} len={len} a={frameOn([0, 2.0, -0.5], 8.5, 0.55, 0.5, [0.25, 0.18, 1])} b={frameOn([0, 2.0, -0.5], 7.4, 0.55, 0.5, [0.2, 0.16, 1])} />
      </>
    );
  return (
    <>
      <GraveWorld frame={frame} grow={0.3 + ramp(frame, 0, duration) * 0.7} />
      <S f={f} len={len} a={frameOn([0, 1.6, 0.2], 4.2, 0.52, 0.5, [-0.25, 0.12, 1])} b={frameOn([0, 1.6, 0.2], 3.4, 0.52, 0.5, [-0.2, 0.1, 1])} />
    </>
  );
};

/* ------------------------------------------------------------------ */
/* outro – Zelle aus Goldbarren, Blick in die Kamera, Handy (Loop)     */
/* ------------------------------------------------------------------ */
const CellWorld: React.FC = () => (
  <>
    <color attach="background" args={["#0E0306"]} />
    {fog("#0E0306", 8, 30)}
    <mesh position={[0, 4, -2.2]}>
      <boxGeometry args={[14, 10, 0.3]} />
      <meshStandardMaterial color="#2A0A10" roughness={0.9} />
    </mesh>
    <Floor color="#160709" rough={0.8} />
    <group position={[0, 0, 0.6]}>
      <GoldBars n={6} gap={0.74} h={5.2} />
    </group>
    <Spot at={[0, 0, -0.4]} h={8} r={2.2} color="#FFE2B0" opacity={0.12} />
    <ambientLight intensity={0.3} />
    <directionalLight position={[2, 8, 6]} color="#FFE2B0" intensity={2.0} castShadow />
    <directionalLight position={[-5, 4, -4]} color={M.red} intensity={2.4} />
    <directionalLight position={[0, 2, 12]} color="#FFD0C8" intensity={0.9} />
  </>
);

export const Outro: React.FC = () => {
  const { frame, duration, W } = useWords();
  const c = [W("Could", 0.6)];
  const { i, f, len } = shots(frame, c, duration);
  const you: V3 = [0, 0, -0.1];
  if (i === 0)
    return (
      <>
        <CellWorld />
        <You frame={frame} position={you} eyes="open" brows={-0.2} worry={1} mouth="frown" look={[0, -0.3]} armL={{ up: 1.45, out: 0.35, bend: 0.5 }} armR={{ up: 1.45, out: 0.35, bend: 0.5 }} />
        <S f={f} len={len} a={frameOn([0, 2.2, 0], 5.2, 0.5, 0.5, [0.12, 0.05, 1])} b={frameOn([0, 2.3, 0], 4.2, 0.5, 0.5, [0.1, 0.05, 1])} />
      </>
    );
  const lift = ramp(f, 1, 8);
  return (
    <>
      <CellWorld />
      <You frame={frame} position={you} eyes="open" brows={0.6} mouth="smirk" look={[0.35, 0]} armL={{ up: 1.45, out: 0.35, bend: 0.5 }} armR={{ up: 0.3 + lift * 0.95, out: -0.05, bend: 0.3 + lift * 1.1 }} />
      <group position={[0.7, 1.2 + lift * 0.62, 0.32]} rotation={[0, -0.2, 0]} scale={0.2}>
        <Phone frame={frame} balance="$1,000,000,000,000" note={ramp(f, 5, 12)} />
      </group>
      <pointLight position={[0.6, 2.3, 1.2]} color={M.green} intensity={3 * lift} distance={3} />
      <S f={f} len={len} a={frameOn([0.18, 2.3, 0], 3.2, 0.48, 0.5, [0.04, 0.03, 1])} b={frameOn([0.18, 2.33, 0], 2.85, 0.47, 0.5, [0.03, 0.03, 1])} ease="out" />
    </>
  );
};

/* ------------------------------------------------------------------ */
/* HUD: Balken „SPENT“ + Kontostand (Running Gag)                      */
/* ------------------------------------------------------------------ */
const T = 1e12;
const norm = (t: string) => t.toLowerCase().replace(/[^a-z0-9']/g, "");
/** Startzeit (ms) des n-ten Worts in einer Szene (captions.json), sonst Anteil der Szene. */
const wordMs = (tl: Timeline, caps: readonly Caption[], scene: string, word: string, frac = 0, nth = 1) => {
  const s = tl.scenes.find((x) => x.id === scene);
  if (!s) return Infinity;
  const hits = caps.filter((c) => c.startMs >= s.startMs - 60 && c.startMs < s.endMs && norm(c.text) === norm(word));
  const h = hits[nth - 1];
  return h ? h.startMs : s.startMs + (s.endMs - s.startMs) * frac;
};
const sceneMs = (tl: Timeline, id: string) => tl.scenes.find((x) => x.id === id) ?? { startMs: Infinity, endMs: Infinity };

type HudState = { spent: number; balance: number; mode: "green" | "gold" | "fire" | "red"; day: number; pop: number; glitch: number; big: string; bigK: number };

const RATE_D = 0.04 / 365.2425; // Annahme 4 % p. a., täglich gutgeschrieben (Drehbuch: "at four percent interest")
/** Kontostand nach d Tagen bei täglicher Gutschrift und 1 Mio $ Ausgaben pro Tag (Herleitung docs/quellen-trillion.md). */
export const balanceAfter = (b0: number, d: number) => {
  const g = Math.pow(1 + RATE_D, d);
  return b0 * g - 1e6 * ((g - 1) / RATE_D);
};

/** Kontostand/Balken zum Zeitpunkt ms (alle Werte aus Wort-Ankern, Herleitung docs/quellen-trillion.md). */
export const hudAt = (tl: Timeline, caps: readonly Caption[], ms: number): HudState => {
  const w = (scene: string, word: string, frac = 0, nth = 1) => wordMs(tl, caps, scene, word, frac, nth);
  const tAcc = w("hook", "trillion", 0.05) + 133; // = Einzahlung im Bild (Hook, tDep)
  const steps: [number, number][] = [
    [w("car", "grand", 0.3), 4e5],
    [w("more", "thousand", 0.2), 4e8],
    [w("mansion", "mansion", 0.4), 1e8],
    [w("mansion", "yacht", 0.9), 5e8],
  ];
  const mont = sceneMs(tl, "montage");
  for (let k = 0; k < 8; k++) steps.push([mont.startMs + ((mont.endMs - mont.startMs) / 8) * k + 60, 1.25e8]);
  let spent = 0;
  let lastStep = -Infinity;
  for (const [at, v] of steps)
    if (ms >= at) {
      spent += v;
      lastStep = at;
    }
  const base = spent; // 2.000.400.000 $ nach der Montage
  const tBurn = w("throw", "burn", 0.35);
  const tYears = sceneMs(tl, "years");
  const tDead = w("years", "dead", 0.7);
  const tPlot = w("twist", "plot", 0.02);
  const tNever = w("twist", "never", 0.25);
  const tEarnTw = w("twist", "pays", 0.7);
  const tEarn = w("reverse", "earn", 0.4);
  const tBack = w("reverse", "backwards", 0.8);
  const tTrapEnd = sceneMs(tl, "trap").endMs;
  let mode: HudState["mode"] = ms >= mont.startMs ? "gold" : "green";
  let day = 0;
  let glitch = 0;
  let big = "";
  let bigK = 0;
  let balance = T - spent;
  if (ms < tAcc) balance = 0;
  else if (ms < tAcc + 450) balance = T * Math.pow((ms - tAcc) / 450, 3);
  const tMore = w("more", "thousand", 0.2);
  if (ms >= tMore && ms < tMore + 1300) {
    big = "×1,000";
    bigK = (ms - tMore) / 1300;
  }
  if (ms >= tBurn) {
    mode = "fire";
    // Tage ohne Zinsen (Projektion): in throw langsam → schneller, in years bis der Balken voll ist
    const toYears = Math.max(0, Math.min(ms, tYears.startMs) - tBurn);
    day = 1 + Math.floor(Math.pow(toYears / 1000, 2.2) * 40);
    if (ms >= tYears.startMs) {
      const u = Math.min(1, (ms - tYears.startMs) / Math.max(1, tDead - tYears.startMs));
      const d0 = day;
      const dMax = (T - base) / 1e6;
      day = Math.round(d0 + (dMax - d0) * Math.pow(u, 2.4));
      if (ms >= tYears.startMs + 300 && ms < tYears.startMs + 2400) {
        big = "2,700+ YEARS";
        bigK = (ms - tYears.startMs - 300) / 2100;
      }
    }
    spent = Math.min(T, base + day * 1e6);
    balance = T - spent;
  }
  if (ms >= tPlot) {
    mode = "red";
    glitch = ms < tNever ? 1 : Math.max(0, 1 - (ms - tNever) / 400);
    if (ms >= tNever) {
      // Wirklichkeit mit Zinsen: zurück auf den Stand nach dem ersten Tag (1 Mio verbrannt, 109 Mio Zinsen kommen gleich)
      day = 1;
      balance = T - base - 1e6;
    }
    if (ms >= tEarnTw && ms < tEarnTw + 1800) {
      big = "+$109,000,000 / DAY";
      bigK = (ms - tEarnTw) / 1800;
    }
  }
  if (ms >= tEarn) {
    day = 1;
    balance = balanceAfter(T - base, 1);
  }
  if (ms >= tBack) {
    // rückwärts: Zeitraffer bis Jahr 50 am Ende von trap (Zins > Ausgaben)
    const u = Math.min(1, (ms - tBack) / Math.max(1, tTrapEnd - tBack));
    day = Math.max(1, Math.round(1 + (50 * 365.2425 - 1) * Math.pow(u, 2.2)));
    balance = balanceAfter(T - base, day);
  }
  spent = T - balance;
  const pop = ms >= lastStep && ms < lastStep + 330 ? 1 - (ms - lastStep) / 330 : 0;
  return { spent: ms < tAcc + 450 ? 0 : spent, balance, mode, day, pop, glitch, big, bigK };
};

const money = (v: number) => "$" + Math.round(v).toLocaleString("en-US");
const pct = (p: number) => {
  const a = Math.abs(p);
  const s = a === 0 ? "0.0000" : a < 0.001 ? a.toFixed(5) : a < 1 ? a.toFixed(2) : a.toFixed(1);
  return (p < 0 ? "−" : "") + s + "%";
};
const ACC = { green: M.green, gold: M.gold, fire: "#FF8A2A", red: M.red } as const;
/** Große Zahlen-Einblendungen (×1,000 / 2,700+ YEARS / +$109M) – aus: sie wiederholten nur den Untertitel (3 Text-Ebenen). */
const SHOW_BIG = false;

export const TrillionHud: React.FC<{ readonly timeline: Timeline; readonly captions: readonly Caption[] }> = ({ timeline, captions }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const ms = (frame / fps) * 1000;
  const first = coverClear(timeline.cover);
  if (frame < first) return null;
  const s = hudAt(timeline, captions, ms);
  const p = (s.spent / T) * 100;
  const acc = ACC[s.mode];
  const fadeIn = interpolate(frame, [first, first + 6], [0, 1], { extrapolateRight: "clamp" });
  const fill = Math.max(0, Math.min(1, p / 100));
  const jit = s.glitch > 0 ? Math.sin(frame * 7.3) * 10 * s.glitch : 0;
  const popS = 1 + s.pop * 0.28;
  return (
    <AbsoluteFill style={{ pointerEvents: "none", opacity: fadeIn }}>
      <div
        style={{
          position: "absolute",
          top: 168,
          left: 60 + jit,
          right: 60 - jit,
          padding: "20px 30px 22px",
          borderRadius: 30,
          background: "rgba(4,6,16,0.74)",
          border: `4px solid ${acc}`,
          boxShadow: `0 0 34px ${acc}66, 0 10px 0 rgba(0,0,0,0.45)`,
          fontFamily: CAPTION_FONT,
          fontWeight: 900,
          color: "#FFFFFF",
          filter: s.glitch > 0.5 ? "hue-rotate(-20deg) saturate(1.6)" : undefined,
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
          <span style={{ fontSize: 44, letterSpacing: 2 }}>SPENT</span>
          <span style={{ fontSize: 66, color: p < 0 ? M.red : acc, transform: `scale(${popS})`, transformOrigin: "right center", display: "inline-block", textShadow: s.pop > 0 ? `0 0 26px ${acc}` : undefined }}>{pct(p)}</span>
        </div>
        <div style={{ position: "relative", height: 36, marginTop: 10, borderRadius: 18, background: "#1A2030", overflow: "hidden", border: "3px solid rgba(255,255,255,0.18)" }}>
          <div style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: `${fill * 100}%`, background: `linear-gradient(90deg, ${acc}, #FFFFFF)`, boxShadow: `0 0 20px ${acc}` }} />
          <div style={{ position: "absolute", left: `calc(${fill * 100}% - 4px)`, top: -2, bottom: -2, width: 8, borderRadius: 4, background: "#FFFFFF", boxShadow: `0 0 14px ${acc}` }} />
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginTop: 12 }}>
          <span style={{ fontSize: 30, color: s.day > 0 ? acc : "#9AA8BE", letterSpacing: 2 }}>{s.day <= 0 ? "BALANCE" : s.day < 730 ? `DAY ${s.day.toLocaleString("en-US")}` : `YEAR ${Math.floor(s.day / 365.2425).toLocaleString("en-US")}`}</span>
          <span style={{ fontSize: 42, fontVariantNumeric: "tabular-nums", color: s.balance > T ? M.red : "#FFFFFF" }}>{money(Math.max(0, s.balance))}</span>
        </div>
      </div>
      {SHOW_BIG && s.big ? (
        <div
          style={{
            position: "absolute",
            top: 440,
            left: 40,
            right: 40,
            textAlign: "center",
            fontFamily: CAPTION_FONT,
            fontWeight: 900,
            fontSize: s.big.length > 12 ? 78 : 120,
            color: acc,
            WebkitTextStroke: "8px #05060C",
            paintOrder: "stroke fill",
            textShadow: "0 10px 0 rgba(0,0,0,0.55)",
            transform: `scale(${s.bigK < 0.12 ? 0.6 + (s.bigK / 0.12) * 0.55 : s.bigK < 0.2 ? 1.15 - ((s.bigK - 0.12) / 0.08) * 0.15 : 1}) rotate(-3deg)`,
            opacity: s.bigK > 0.85 ? (1 - s.bigK) / 0.15 : 1,
          }}
        >
          {s.big}
        </div>
      ) : null}
    </AbsoluteFill>
  );
};

export const TRILLION_SCENES: Record<string, React.FC> = {
  hook: Hook,
  car: Car,
  more: More,
  mansion: Mansion,
  check: Check,
  montage: Montage,
  throw: Throw,
  years: Years,
  twist: Twist,
  reverse: Reverse,
  trap: Trap,
  outro: Outro,
};

const CUT: TransitionSpec = { kind: "cut" };
export const TRILLION_CONFIG: EpisodeConfig = {
  transitions: {
    car: { kind: "whip", dir: 1 },
    more: CUT,
    mansion: { kind: "whip", dir: -1 },
    check: CUT,
    montage: { kind: "wipe", shape: "diamond", color: M.gold },
    throw: CUT,
    years: CUT,
    twist: { kind: "wipe", shape: "burst", color: M.red },
    reverse: CUT,
    trap: { kind: "whip", dir: 1 },
    outro: { kind: "match" },
  },
  filmLook: { grain: 0.05, vignette: 0.4 },
  overlay: TrillionHud,
  noHud: true,
};

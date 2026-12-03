/**
 * „Could You Spend a Trillion Dollars?“ (3D, 03.12.2026) – Bausteine. Paket: docs/paket-trillion.md.
 * Figur YOU (große Augen mit Pupillen, Brauen, Münder, Altern, Skelett, Gold-Statue), Geld (Bündel, Haufen, Regen als
 * Instanzen), Handy, Supersportwagen ohne Logo, Parkplatz mit 1.000 Autos, Villa, Yacht, Kassenbon, Montage-Requisiten,
 * Ofen, Tresor mit Geldrohr, Friedhof, Zelle aus Goldbarren. Farb-Skript: Akt 1 kaltes Dunkelblau + Geld-Grün,
 * Akt 2 Gold, Akt 3 Rot. Alles aus `frame` berechnet (keine Effekte), Instanzen werden im Render gesetzt (wie Spray).
 */
import { RoundedBox } from "@react-three/drei";
import React, { useMemo } from "react";
import {
  AdditiveBlending,
  BoxGeometry,
  CanvasTexture,
  Color,
  DoubleSide,
  ExtrudeGeometry,
  InstancedMesh,
  MeshStandardMaterial,
  Object3D,
  PlaneGeometry,
  RepeatWrapping,
  Shape,
  SRGBColorSpace,
} from "three";
import { V3 } from "../kit/camera";
import { blinkAt } from "../kit/motion";
import { seeded } from "../kit/toon";
import { softDot, TextLabel } from "./zeitweltSets";

export const M = {
  green: "#19E57A",
  greenDeep: "#0B9A50",
  red: "#FF2D3F",
  redDeep: "#8E0E1C",
  gold: "#FFC23A",
  goldDeep: "#C98A12",
  navy: "#050816",
  navy2: "#0B1430",
  steel: "#1B2338",
  ink: "#141414",
  white: "#F4F4F0",
  skin: "#E9B48C",
  hair: "#2B1E16",
  hoodie: "#17191F",
  hoodieHi: "#2A2E38",
  jeans: "#243452",
  bill: "#C4DDB2",
  billDark: "#3F6B45",
  bone: "#EFE8D6",
  fire: "#FF7A1A",
} as const;

/* ------------------------------------------------------------------ */
/* Texturen                                                            */
/* ------------------------------------------------------------------ */
const texCache = new Map<string, CanvasTexture>();
const canvasTex = (key: string, w: number, h: number, draw: (c: CanvasRenderingContext2D) => void, repeat?: [number, number]) => {
  const hit = texCache.get(key);
  if (hit) return hit;
  const cv = document.createElement("canvas");
  cv.width = w;
  cv.height = h;
  const c = cv.getContext("2d");
  if (!c) throw new Error("2D-Kontext fehlt");
  draw(c);
  const t = new CanvasTexture(cv);
  t.colorSpace = SRGBColorSpace;
  t.anisotropy = 4;
  if (repeat) {
    t.wrapS = RepeatWrapping;
    t.wrapT = RepeatWrapping;
    t.repeat.set(repeat[0], repeat[1]);
  }
  texCache.set(key, t);
  return t;
};

/** Stilisierter Geldschein (kein Nachbau einer echten Note): Rahmen, Medaillon, „100“, „$“. */
export const billTex = () =>
  canvasTex("bill", 512, 220, (c) => {
    const g = c.createLinearGradient(0, 0, 512, 220);
    g.addColorStop(0, "#D9EBC9");
    g.addColorStop(1, "#AFCF9C");
    c.fillStyle = g;
    c.fillRect(0, 0, 512, 220);
    c.strokeStyle = M.billDark;
    c.lineWidth = 10;
    c.strokeRect(9, 9, 494, 202);
    c.lineWidth = 3;
    c.strokeRect(24, 24, 464, 172);
    c.fillStyle = "#8FB57E";
    c.beginPath();
    c.ellipse(256, 110, 62, 72, 0, 0, Math.PI * 2);
    c.fill();
    c.strokeStyle = M.billDark;
    c.lineWidth = 5;
    c.stroke();
    c.fillStyle = M.billDark;
    c.font = "bold 92px sans-serif";
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.fillText("$", 256, 114);
    c.font = "bold 46px sans-serif";
    c.fillText("100", 82, 62);
    c.fillText("100", 430, 160);
    c.globalAlpha = 0.35;
    for (let i = 0; i < 14; i++) c.fillRect(330 + i * 9, 50, 3, 40);
    c.globalAlpha = 1;
  });

/** Seiten eines Bündels: Papierkanten + Banderole. */
const stackSideTex = () =>
  canvasTex("stackSide", 256, 64, (c) => {
    c.fillStyle = "#B7CFA5";
    c.fillRect(0, 0, 256, 64);
    c.strokeStyle = "rgba(60,90,60,0.35)";
    c.lineWidth = 1;
    for (let y = 2; y < 64; y += 3) {
      c.beginPath();
      c.moveTo(0, y);
      c.lineTo(256, y);
      c.stroke();
    }
    c.fillStyle = "#F1E7C9";
    c.fillRect(112, 0, 32, 64);
  });

const bundleMats = () => {
  const side = new MeshStandardMaterial({ map: stackSideTex(), roughness: 0.8 });
  const top = new MeshStandardMaterial({ map: billTex(), roughness: 0.7 });
  return [side, side, top, top, side, side];
};

/* ------------------------------------------------------------------ */
/* Kleine Helfer                                                       */
/* ------------------------------------------------------------------ */
export const clamp01 = (t: number) => Math.min(1, Math.max(0, t));
export const ease = (t: number) => {
  const x = clamp01(t);
  return x * x * (3 - 2 * x);
};
const Std: React.FC<{ readonly color: string; readonly rough?: number; readonly metal?: number; readonly emissive?: string; readonly ei?: number }> = ({ color, rough = 0.5, metal = 0, emissive, ei = 0 }) => (
  <meshStandardMaterial color={color} roughness={rough} metalness={metal} emissive={emissive ?? "#000000"} emissiveIntensity={ei} />
);
const GOLD = { color: "#FFC64A", rough: 0.22, metal: 1 } as const;

/** Leuchtpunkt/Halo (additiv). */
export const Glow: React.FC<{ readonly at: V3; readonly size: number; readonly color: string; readonly opacity?: number }> = ({ at, size, color, opacity = 0.7 }) => (
  <mesh position={at}>
    <planeGeometry args={[size, size]} />
    <meshBasicMaterial map={softDot()} color={color} transparent opacity={opacity} blending={AdditiveBlending} depthWrite={false} toneMapped={false} />
  </mesh>
);

/** Himmels-/Hintergrundkugel mit senkrechtem Verlauf. */
export const Dome: React.FC<{ readonly top: string; readonly mid: string; readonly low: string; readonly id: string }> = ({ top, mid, low, id }) => {
  const tex = canvasTex(`dome-${id}`, 4, 256, (c) => {
    const g = c.createLinearGradient(0, 0, 0, 256);
    g.addColorStop(0, top);
    g.addColorStop(0.5, mid);
    g.addColorStop(0.72, low);
    g.addColorStop(1, low);
    c.fillStyle = g;
    c.fillRect(0, 0, 4, 256);
  });
  return (
    <mesh>
      <sphereGeometry args={[150, 32, 16]} />
      <meshBasicMaterial map={tex} side={1} fog={false} depthWrite={false} toneMapped={false} />
    </mesh>
  );
};

/** Sterne (Punkte auf der Kuppel). */
export const Stars: React.FC<{ readonly count?: number; readonly seed?: number; readonly opacity?: number }> = ({ count = 260, seed = 3, opacity = 0.9 }) => {
  const pos = useMemo(() => {
    const r = seeded(seed);
    const a = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const th = r() * Math.PI * 2;
      const ph = 0.12 + r() * 1.2;
      a[i * 3] = Math.cos(th) * Math.cos(ph) * 120;
      a[i * 3 + 1] = Math.sin(ph) * 120;
      a[i * 3 + 2] = Math.sin(th) * Math.cos(ph) * 120;
    }
    return a;
  }, [count, seed]);
  return (
    <points>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[pos, 3]} />
      </bufferGeometry>
      <pointsMaterial map={softDot()} color="#DDE8FF" size={1.1} sizeAttenuation transparent opacity={opacity} depthWrite={false} toneMapped={false} fog={false} />
    </points>
  );
};

/** Licht-Rig: Schlüssel, Gegenlicht (Kante), Füllung von vorn (Lesson TRX: sonst Silhouetten). */
export const Rig: React.FC<{ readonly key1?: string; readonly rim?: string; readonly fill?: string; readonly amb?: number; readonly k?: number; readonly r?: number; readonly f?: number }> = ({
  key1 = "#FFFFFF",
  rim = M.green,
  fill = "#C9D6FF",
  amb = 0.35,
  k = 2.2,
  r = 2.6,
  f = 1.3,
}) => (
  <>
    <ambientLight intensity={amb} />
    <directionalLight position={[5, 9, 7]} color={key1} intensity={k} castShadow shadow-mapSize={[1024, 1024]} />
    <directionalLight position={[-6, 5, -8]} color={rim} intensity={r} />
    <directionalLight position={[0, 3, 14]} color={fill} intensity={f} />
  </>
);

/* ------------------------------------------------------------------ */
/* Figur YOU                                                           */
/* ------------------------------------------------------------------ */
export type Arm = { readonly up?: number; readonly out?: number; readonly bend?: number; readonly twist?: number };
export type YouProps = {
  readonly frame: number;
  readonly position?: V3;
  readonly rotation?: V3;
  readonly scale?: number;
  readonly eyes?: "open" | "wide" | "lid" | "happy" | "closed" | "dollar";
  /** Blick der Pupillen [x, y] −1..1 (+x = Bild rechts aus Sicht der Figur nach links … einfach: + = rechts im Bild bei Blick zur Kamera) */
  readonly look?: readonly [number, number];
  /** Brauen: −1 böse, 0 normal, 1 hochgezogen */
  readonly brows?: number;
  /** Brauen schräg (Sorge, +) */
  readonly worry?: number;
  readonly mouth?: "smile" | "grin" | "o" | "open" | "flat" | "frown" | "smirk" | "scream";
  readonly talk?: number;
  readonly armL?: Arm;
  readonly armR?: Arm;
  readonly lean?: number;
  readonly turnHead?: number;
  readonly nod?: number;
  readonly hop?: number;
  readonly squash?: number;
  readonly walk?: number;
  /** 0..1 grau + Bart */
  readonly age?: number;
  readonly skeleton?: boolean;
  /** Gold-Statue (Montage) */
  readonly gold?: boolean;
  readonly sweat?: number;
  readonly blinkSeed?: number;
  readonly pop?: number;
  readonly holdR?: React.ReactNode;
  readonly holdL?: React.ReactNode;
  readonly sit?: number;
  readonly crown?: boolean;
};

const mixHex = (a: string, b: string, t: number) => "#" + new Color(a).lerp(new Color(b), clamp01(t)).getHexString();

const ArmRig: React.FC<{ readonly side: 1 | -1; readonly a: Arm; readonly sleeve: string; readonly hand: string; readonly bone: boolean; readonly gold: boolean; readonly children?: React.ReactNode }> = ({ side, a, sleeve, hand, bone, gold, children }) => {
  const { up = 0.12, out = 0.12, bend = 0.25, twist = 0 } = a;
  return (
    <group position={[side * 0.56, 1.78, 0]} rotation={[-up, twist * side, side * out]}>
      <mesh position={[0, -0.25, 0]} castShadow>
        <capsuleGeometry args={[0.13, 0.32, 4, 10]} />
        {gold ? <Std {...GOLD} color={GOLD.color} /> : <Std color={sleeve} rough={0.8} />}
      </mesh>
      <group position={[0, -0.5, 0]} rotation={[-bend, 0, 0]}>
        <mesh position={[0, -0.22, 0]} castShadow>
          <capsuleGeometry args={[bone ? 0.05 : 0.12, 0.3, 4, 10]} />
          {gold ? <Std {...GOLD} color={GOLD.color} /> : bone ? <Std color={M.bone} rough={0.6} /> : <Std color={sleeve} rough={0.8} />}
        </mesh>
        <group position={[0, -0.5, 0]}>
          <mesh castShadow>
            <sphereGeometry args={[bone ? 0.09 : 0.14, 14, 12]} />
            {gold ? <Std {...GOLD} color={GOLD.color} /> : <Std color={hand} rough={0.6} />}
          </mesh>
          {children}
        </group>
      </group>
    </group>
  );
};

/** Auge: Weiß, Pupille (Blick), Glanzpunkt, Lid (0..1). `dollar` = Dollar-Pupillen. */
const Eye: React.FC<{ readonly x: number; readonly kind: NonNullable<YouProps["eyes"]>; readonly lid: number; readonly look: readonly [number, number]; readonly pop: number; readonly skin: string }> = ({ x, kind, lid, look, pop, skin }) => {
  const z = 0.48;
  if (kind === "closed" || lid >= 0.98)
    return (
      <mesh position={[x, 2.5, z + 0.004]} rotation={[0, 0, 0]}>
        <torusGeometry args={[0.12, 0.024, 6, 16, Math.PI]} />
        <meshBasicMaterial color={M.ink} />
      </mesh>
    );
  if (kind === "happy")
    return (
      <mesh position={[x, 2.46, z + 0.004]}>
        <torusGeometry args={[0.12, 0.028, 6, 16, Math.PI]} />
        <meshBasicMaterial color={M.ink} />
      </mesh>
    );
  const s = (kind === "wide" ? 1.18 : 1) * pop;
  const lidK = kind === "lid" ? Math.max(lid, 0.45) : lid;
  return (
    <group position={[x, 2.5, z]} scale={[s, s, 1]}>
      <mesh scale={[1, 1.18, 1]}>
        <circleGeometry args={[0.15, 28]} />
        <meshBasicMaterial color="#FFFFFF" />
      </mesh>
      <mesh position={[0, 0, -0.001]} scale={[1, 1.18, 1]}>
        <circleGeometry args={[0.168, 28]} />
        <meshBasicMaterial color={M.ink} />
      </mesh>
      {kind === "dollar" ? (
        <TextLabel text="$" width={0.2} height={0.24} position={[look[0] * 0.05, look[1] * 0.05, 0.003]} color={M.greenDeep} bg={null} stroke={null} size={1.0} />
      ) : (
        <group position={[look[0] * 0.055, look[1] * 0.06, 0.002]}>
          <mesh>
            <circleGeometry args={[kind === "wide" ? 0.06 : 0.075, 20]} />
            <meshBasicMaterial color={M.ink} />
          </mesh>
          <mesh position={[0.025, 0.03, 0.001]}>
            <circleGeometry args={[0.024, 10]} />
            <meshBasicMaterial color="#FFFFFF" />
          </mesh>
        </group>
      )}
      {lidK > 0.02 ? (
        <mesh position={[0, 0.19 - lidK * 0.19, 0.004]} scale={[1, lidK, 1]}>
          <planeGeometry args={[0.36, 0.38]} />
          <meshBasicMaterial color={skin} />
        </mesh>
      ) : null}
      {lidK > 0.02 ? (
        <mesh position={[0, 0.19 - lidK * 0.38, 0.005]}>
          <planeGeometry args={[0.33, 0.025]} />
          <meshBasicMaterial color={M.ink} />
        </mesh>
      ) : null}
    </group>
  );
};

const Mouth: React.FC<{ readonly kind: NonNullable<YouProps["mouth"]>; readonly talk: number }> = ({ kind, talk }) => {
  const z = 0.482;
  const y = 2.17;
  if (kind === "o" || kind === "scream" || kind === "open" || talk > 0.12) {
    const h = kind === "scream" ? 0.3 : kind === "o" ? 0.16 : kind === "open" ? 0.2 : 0.07 + talk * 0.13;
    const w = kind === "scream" ? 0.2 : kind === "o" ? 0.1 : 0.15;
    return (
      <group position={[0, y, z]}>
        <mesh scale={[w, h, 1]}>
          <circleGeometry args={[1, 24]} />
          <meshBasicMaterial color="#3A0E14" />
        </mesh>
        <mesh position={[0, -h * 0.45, 0.001]} scale={[w * 0.7, h * 0.35, 1]}>
          <circleGeometry args={[1, 18]} />
          <meshBasicMaterial color="#D9566A" />
        </mesh>
        {kind !== "o" ? (
          <mesh position={[0, h * 0.72, 0.002]}>
            <planeGeometry args={[w * 1.3, h * 0.25]} />
            <meshBasicMaterial color="#FFFFFF" />
          </mesh>
        ) : null}
      </group>
    );
  }
  if (kind === "flat")
    return (
      <mesh position={[0, y, z]}>
        <planeGeometry args={[0.24, 0.035]} />
        <meshBasicMaterial color="#3A0E14" />
      </mesh>
    );
  if (kind === "grin")
    return (
      <group position={[0, y + 0.03, z]}>
        <mesh rotation={[0, 0, Math.PI]}>
          <circleGeometry args={[0.17, 24, 0, Math.PI]} />
          <meshBasicMaterial color="#3A0E14" />
        </mesh>
        <mesh position={[0, -0.025, 0.001]}>
          <planeGeometry args={[0.3, 0.05]} />
          <meshBasicMaterial color="#FFFFFF" />
        </mesh>
      </group>
    );
  const down = kind === "frown";
  const tilt = kind === "smirk" ? 0.35 : 0;
  return (
    <mesh position={[kind === "smirk" ? 0.05 : 0, down ? y - 0.06 : y + 0.05, z]} rotation={[0, 0, (down ? 0 : Math.PI) + tilt]}>
      <torusGeometry args={[0.12, 0.026, 8, 20, Math.PI * (kind === "smirk" ? 0.6 : 1)]} />
      <meshBasicMaterial color="#3A0E14" />
    </mesh>
  );
};

/** Schweißtropfen (Comic). */
const Sweat: React.FC<{ readonly k: number; readonly frame: number }> = ({ k, frame }) => {
  if (k <= 0.02) return null;
  const y = 2.78 - ((frame * 0.012) % 0.35);
  return (
    <group position={[0.56, y, 0.25]} scale={k}>
      <mesh>
        <sphereGeometry args={[0.07, 12, 10]} />
        <meshStandardMaterial color="#9FD8FF" roughness={0.1} metalness={0.1} emissive="#5FB8FF" emissiveIntensity={0.4} />
      </mesh>
      <mesh position={[0, 0.08, 0]}>
        <coneGeometry args={[0.055, 0.12, 12]} />
        <meshStandardMaterial color="#9FD8FF" roughness={0.1} emissive="#5FB8FF" emissiveIntensity={0.4} />
      </mesh>
    </group>
  );
};

export const Crown: React.FC = () => (
  <group>
    <mesh>
      <cylinderGeometry args={[0.36, 0.33, 0.2, 10, 1, true]} />
      <meshStandardMaterial {...GOLD} side={DoubleSide} />
    </mesh>
    {Array.from({ length: 5 }, (_, i) => {
      const a = (i / 5) * Math.PI * 2;
      return (
        <mesh key={i} position={[Math.cos(a) * 0.33, 0.17, Math.sin(a) * 0.33]}>
          <coneGeometry args={[0.07, 0.18, 6]} />
          <meshStandardMaterial {...GOLD} />
        </mesh>
      );
    })}
    <mesh position={[0, 0.02, 0.35]}>
      <octahedronGeometry args={[0.06]} />
      <meshStandardMaterial color={M.red} emissive={M.red} emissiveIntensity={0.6} />
    </mesh>
  </group>
);

/**
 * YOU: Fußpunkt = position, Höhe ≈ 3,0. Kopfmitte y ≈ 2,45 (Augen 2,5, Mund 2,17), Schultern y 1,78, Gürtel y 0,95.
 * Hände: `holdR`/`holdL` sitzen im Handmittelpunkt (Bild rechts = `armR` bei Blick zur Kamera = Figur links).
 */
export const You: React.FC<YouProps> = (p) => {
  const {
    frame,
    position = [0, 0, 0],
    rotation = [0, 0, 0],
    scale = 1,
    eyes = "open",
    look = [0, 0],
    brows = 0,
    worry = 0,
    mouth = "smile",
    talk = 0,
    armL = {},
    armR = {},
    lean = 0,
    turnHead = 0,
    nod = 0,
    hop = 0,
    squash = 1,
    walk = 0,
    age = 0,
    skeleton = false,
    gold = false,
    sweat = 0,
    blinkSeed = 3,
    pop = 1,
    holdR,
    holdL,
    sit = 0,
    crown = false,
  } = p;
  const skin = gold ? GOLD.color : skeleton ? M.bone : M.skin;
  const hairC = mixHex(M.hair, "#E4E4E4", age);
  const blink = !skeleton && blinkAt(frame, blinkSeed) ? 1 : 0;
  const lid = Math.max(blink, 0);
  const stride = Math.sin(walk) * 0.5;
  const sq = squash;
  const mat = (c: string, rough = 0.7) => (gold ? <meshStandardMaterial {...GOLD} /> : <Std color={c} rough={rough} />);
  return (
    <group position={[position[0], position[1] + hop, position[2]]} rotation={rotation} scale={[scale / Math.sqrt(sq), scale * sq, scale / Math.sqrt(sq)]}>
      {/* Beine */}
      {[-1, 1].map((s) => (
        <group key={s} position={[s * 0.22, 0.95 - sit * 0.4, 0]} rotation={[sit * -1.4 + (s > 0 ? stride : -stride), 0, 0]}>
          <mesh position={[0, -0.43, 0]} castShadow>
            <boxGeometry args={[0.3, 0.86, 0.32]} />
            {mat(M.jeans, 0.85)}
          </mesh>
          <mesh position={[0, -0.86, 0.08]} castShadow>
            <boxGeometry args={[0.34, 0.17, 0.5]} />
            {mat("#F2F2F2", 0.5)}
          </mesh>
          <mesh position={[0, -0.93, 0.08]}>
            <boxGeometry args={[0.35, 0.05, 0.51]} />
            {mat(M.green, 0.4)}
          </mesh>
        </group>
      ))}
      <group rotation={[lean, 0, 0]} position={[0, 0, 0]}>
        {/* Rumpf (Hoodie) */}
        <RoundedBox args={[1.0, 0.98, 0.62]} radius={0.16} smoothness={3} position={[0, 1.43, 0]} castShadow>
          {mat(M.hoodie, 0.85)}
        </RoundedBox>
        <mesh position={[0, 1.22, 0.315]}>
          <planeGeometry args={[0.6, 0.26]} />
          {gold ? <meshStandardMaterial {...GOLD} /> : <meshStandardMaterial color={M.hoodieHi} roughness={0.9} />}
        </mesh>
        {!gold ? <TextLabel text="$" width={0.34} height={0.34} position={[0, 1.6, 0.318]} color={M.green} bg={null} stroke={null} size={1.0} /> : null}
        {/* Kapuze im Nacken */}
        <mesh position={[0, 1.92, -0.2]} rotation={[0.3, 0, 0]}>
          <torusGeometry args={[0.33, 0.1, 8, 18, Math.PI]} />
          {mat(M.hoodie, 0.85)}
        </mesh>
        <ArmRig side={-1} a={armL} sleeve={M.hoodie} hand={skin} bone={skeleton} gold={gold}>
          {holdL}
        </ArmRig>
        <ArmRig side={1} a={armR} sleeve={M.hoodie} hand={skin} bone={skeleton} gold={gold}>
          {holdR}
        </ArmRig>
        {/* Kopf */}
        <group position={[0, 1.95, 0]} rotation={[nod, turnHead, 0]}>
          <group position={[0, -1.95, 0]}>
            {skeleton ? (
              <>
                <RoundedBox args={[0.98, 0.92, 0.9]} radius={0.3} smoothness={4} position={[0, 2.52, 0]} castShadow>
                  <Std color={M.bone} rough={0.55} />
                </RoundedBox>
                <RoundedBox args={[0.7, 0.3, 0.7]} radius={0.1} smoothness={3} position={[0, 2.08 - talk * 0.08, 0.05]} castShadow>
                  <Std color={M.bone} rough={0.55} />
                </RoundedBox>
                {[-0.2, 0.2].map((x) => (
                  <mesh key={x} position={[x, 2.55, 0.451]} scale={[1, 1.15, 1]}>
                    <circleGeometry args={[0.14, 20]} />
                    <meshBasicMaterial color="#0D0D0D" />
                  </mesh>
                ))}
                <mesh position={[0, 2.36, 0.452]} rotation={[0, 0, Math.PI]}>
                  <circleGeometry args={[0.06, 3]} />
                  <meshBasicMaterial color="#0D0D0D" />
                </mesh>
                {Array.from({ length: 6 }, (_, i) => (
                  <mesh key={i} position={[-0.2 + i * 0.08, 2.2, 0.401]}>
                    <planeGeometry args={[0.06, 0.1]} />
                    <meshBasicMaterial color="#FFFFFF" />
                  </mesh>
                ))}
              </>
            ) : (
              <>
                <RoundedBox args={[1.06, 1.0, 0.94]} radius={0.28} smoothness={4} position={[0, 2.45, 0]} castShadow>
                  {mat(skin, 0.6)}
                </RoundedBox>
                {/* Ohren */}
                {[-1, 1].map((s) => (
                  <mesh key={s} position={[s * 0.55, 2.43, 0]} castShadow>
                    <sphereGeometry args={[0.11, 12, 10]} />
                    {mat(skin, 0.6)}
                  </mesh>
                ))}
                {/* Haare */}
                {!gold ? (
                  <>
                    <RoundedBox args={[1.12, 0.34, 1.0]} radius={0.14} smoothness={3} position={[0, 2.86, -0.02]} castShadow>
                      <Std color={hairC} rough={0.9} />
                    </RoundedBox>
                    <mesh position={[0.12, 3.0, 0.32]} rotation={[0.5, 0, -0.35]} castShadow>
                      <boxGeometry args={[0.5, 0.16, 0.34]} />
                      <Std color={hairC} rough={0.9} />
                    </mesh>
                  </>
                ) : null}
                {/* Nase */}
                <mesh position={[0, 2.34, 0.48]}>
                  <sphereGeometry args={[0.065, 10, 8]} />
                  {mat(mixHex(skin, "#C98B66", gold ? 0 : 0.5), 0.6)}
                </mesh>
                {!gold ? (
                  <>
                    <Eye x={-0.22} kind={eyes} lid={lid} look={look} pop={pop} skin={skin} />
                    <Eye x={0.22} kind={eyes} lid={lid} look={look} pop={pop} skin={skin} />
                    {/* Brauen */}
                    {[-1, 1].map((s) => (
                      <mesh key={s} position={[s * 0.22, 2.74 + brows * 0.07 + (eyes === "wide" ? 0.03 : 0), 0.485]} rotation={[0, 0, s * (-brows * 0.18 + worry * 0.3)]}>
                        <planeGeometry args={[0.24, 0.055]} />
                        <meshBasicMaterial color={mixHex("#1B120C", "#CFCFCF", age)} />
                      </mesh>
                    ))}
                    <Mouth kind={mouth} talk={talk} />
                  </>
                ) : null}
                {age > 0.05 ? (
                  <RoundedBox args={[0.92, 0.5 * age + 0.05, 0.36]} radius={0.12} smoothness={3} position={[0, 2.06 - age * 0.12, 0.36]} castShadow>
                    <Std color={hairC} rough={0.95} />
                  </RoundedBox>
                ) : null}
              </>
            )}
            {crown ? (
              <group position={[0, 3.12, 0]}>
                <Crown />
              </group>
            ) : null}
            <Sweat k={sweat} frame={frame} />
          </group>
        </group>
      </group>
    </group>
  );
};

/* ------------------------------------------------------------------ */
/* Geld                                                                */
/* ------------------------------------------------------------------ */
/** Ein Bündel (Hand-Requisit), Mitte = Ursprung. */
export const Bundle: React.FC<{ readonly position?: V3; readonly rotation?: V3; readonly scale?: number }> = ({ position = [0, 0, 0], rotation = [0, 0, 0], scale = 1 }) => {
  const mats = useMemo(() => bundleMats(), []);
  const geo = useMemo(() => new BoxGeometry(0.62, 0.12, 0.27), []);
  return <mesh geometry={geo} material={mats} position={position} rotation={rotation} scale={scale} castShadow />;
};

/** Geldhaufen aus Bündeln (Instanzen), Pyramide um `at`, Basisradius r, Höhe h. */
export const CashPile: React.FC<{ readonly at?: V3; readonly r?: number; readonly h?: number; readonly count?: number; readonly seed?: number; readonly grow?: number }> = ({
  at = [0, 0, 0],
  r = 2,
  h = 1.6,
  count = 220,
  seed = 7,
  grow = 1,
}) => {
  const mesh = useMemo(() => {
    const m = new InstancedMesh(new BoxGeometry(0.62, 0.12, 0.27), bundleMats(), count);
    m.castShadow = true;
    m.receiveShadow = true;
    return m;
  }, [count]);
  const base = useMemo(() => {
    const rnd = seeded(seed);
    return Array.from({ length: count }, () => [rnd(), rnd(), rnd(), rnd()]);
  }, [count, seed]);
  const o = useMemo(() => new Object3D(), []);
  const g = clamp01(grow);
  base.forEach((b, i) => {
    const rr = Math.sqrt(b[0]) * r;
    const a = b[1] * Math.PI * 2;
    const y = Math.max(0, (1 - rr / r) * h * g) * (0.55 + b[2] * 0.45);
    o.position.set(at[0] + Math.cos(a) * rr * (0.4 + 0.6 * g), at[1] + y + 0.06, at[2] + Math.sin(a) * rr * (0.4 + 0.6 * g));
    o.rotation.set((b[3] - 0.5) * 0.5, b[3] * 6, (b[2] - 0.5) * 0.4);
    o.scale.setScalar(i / count < g ? 1 : 0.0001);
    o.updateMatrix();
    mesh.setMatrixAt(i, o.matrix);
  });
  mesh.instanceMatrix.needsUpdate = true;
  return <primitive object={mesh} />;
};

/** Ordentliche Palette aus Bündeln (Quader nx × ny × nz), Ecke = at. */
export const Pallet: React.FC<{ readonly at: V3; readonly n?: readonly [number, number, number] }> = ({ at, n = [6, 8, 10] }) => {
  const count = n[0] * n[1] * n[2];
  const mesh = useMemo(() => {
    const m = new InstancedMesh(new BoxGeometry(0.62, 0.12, 0.27), bundleMats(), count);
    const o = new Object3D();
    let i = 0;
    for (let x = 0; x < n[0]; x++)
      for (let y = 0; y < n[1]; y++)
        for (let z = 0; z < n[2]; z++) {
          o.position.set(at[0] + x * 0.64, at[1] + 0.2 + y * 0.125, at[2] + z * 0.29);
          o.updateMatrix();
          m.setMatrixAt(i++, o.matrix);
        }
    m.instanceMatrix.needsUpdate = true;
    m.castShadow = true;
    return m;
  }, [count, at, n]);
  return (
    <group>
      <primitive object={mesh} />
      <mesh position={[at[0] + (n[0] * 0.64) / 2 - 0.32, at[1] + 0.08, at[2] + (n[2] * 0.29) / 2 - 0.14]}>
        <boxGeometry args={[n[0] * 0.64 + 0.1, 0.16, n[2] * 0.29 + 0.1]} />
        <Std color="#8A6A45" rough={0.9} />
      </mesh>
    </group>
  );
};

/**
 * Geldregen / Geldstrahl: Scheine (Instanzen). mode "rain" = fallen in einem Quader (center, size), "burst" = fliegen
 * von `center` in Richtung `dir` auseinander und fallen. t = lokale Zeit in Frames.
 */
export const Bills: React.FC<{
  readonly t: number;
  readonly center: V3;
  readonly size?: V3;
  readonly count?: number;
  readonly mode?: "rain" | "burst" | "stream";
  readonly dir?: V3;
  readonly speed?: number;
  readonly seed?: number;
  readonly scale?: number;
}> = ({ t, center, size = [10, 10, 6], count = 160, mode = "rain", dir = [0, 0.2, 1], speed = 1, seed = 11, scale = 1 }) => {
  const mesh = useMemo(() => {
    const mat = new MeshStandardMaterial({ map: billTex(), side: DoubleSide, roughness: 0.75 });
    const m = new InstancedMesh(new PlaneGeometry(0.62 * scale, 0.27 * scale), mat, count);
    return m;
  }, [count, scale]);
  const base = useMemo(() => {
    const r = seeded(seed);
    return Array.from({ length: count }, () => [r(), r(), r(), r(), r(), r()]);
  }, [count, seed]);
  const o = useMemo(() => new Object3D(), []);
  base.forEach((b, i) => {
    let x = 0;
    let y = 0;
    let z = 0;
    if (mode === "rain") {
      const fall = (t * 0.05 * speed * (0.6 + b[3] * 0.8) + b[1] * size[1]) % size[1];
      x = center[0] + (b[0] - 0.5) * size[0] + Math.sin(t * 0.06 + b[4] * 9) * 0.4;
      y = center[1] + size[1] / 2 - fall;
      z = center[2] + (b[2] - 0.5) * size[2];
    } else if (mode === "stream") {
      // senkrechter Strahl (Rohr): fällt von center nach unten, leicht aufgefächert
      const k = (t * 0.25 * speed + b[1] * size[1]) % size[1];
      x = center[0] + (b[0] - 0.5) * size[0] * (0.3 + k / size[1]);
      y = center[1] - k;
      z = center[2] + (b[2] - 0.5) * size[2] * (0.3 + k / size[1]);
    } else {
      const born = b[5] * 10;
      const k = Math.max(0, t - born);
      const v: V3 = [dir[0] + (b[0] - 0.5) * 1.3, dir[1] + (b[1] - 0.3) * 1.0, dir[2] + (b[2] - 0.5) * 0.8];
      const dist = (1 - Math.pow(0.95, k)) / 0.05;
      x = center[0] + v[0] * dist * 0.18 * speed;
      y = center[1] + v[1] * dist * 0.18 * speed - 0.0025 * k * k;
      z = center[2] + v[2] * dist * 0.18 * speed;
      if (t < born) y = -99;
    }
    o.position.set(x, y, z);
    o.rotation.set(t * 0.09 * (b[3] - 0.5) * 2 + b[4] * 6, t * 0.05 + b[5] * 6, Math.sin(t * 0.07 + b[0] * 7) * 0.8);
    o.updateMatrix();
    mesh.setMatrixAt(i, o.matrix);
  });
  mesh.instanceMatrix.needsUpdate = true;
  return <primitive object={mesh} />;
};

/* ------------------------------------------------------------------ */
/* Handy                                                               */
/* ------------------------------------------------------------------ */
/** Großes Handy, Mitte unten = Ursprung, Bildschirm nach +z. Bildschirm: Kontostand + Benachrichtigung. */
export const Phone: React.FC<{ readonly frame: number; readonly balance: string; readonly note?: number; readonly glow?: number; readonly red?: boolean }> = ({ frame, balance, note = 1, glow = 1, red = false }) => {
  const acc = red ? M.red : M.green;
  const n = ease(note);
  return (
    <group>
      <RoundedBox args={[2.6, 5.2, 0.26]} radius={0.3} smoothness={4} position={[0, 2.6, 0]} castShadow>
        <Std color="#0B0D12" rough={0.25} metal={0.6} />
      </RoundedBox>
      <mesh position={[0, 2.6, 0.135]}>
        <planeGeometry args={[2.36, 4.92]} />
        <meshBasicMaterial color={red ? "#16050A" : "#06130D"} toneMapped={false} />
      </mesh>
      {/* Kopfzeile + Balance */}
      <TextLabel text="BALANCE" width={1.6} height={0.24} position={[0, 4.35, 0.14]} color="#8FA3B8" bg={null} stroke={null} size={0.8} />
      <TextLabel text={balance} width={2.2} height={0.42} position={[0, 3.95, 0.14]} color="#FFFFFF" bg={null} stroke={null} size={0.85} />
      {/* Benachrichtigung (fährt von oben ein) */}
      <group position={[0, 3.2 + (1 - n) * 1.2, 0.15]} scale={[0.9 + n * 0.1, 0.9 + n * 0.1, 1]}>
        <RoundedBox args={[2.2, 0.9, 0.04]} radius={0.12} smoothness={3}>
          <meshBasicMaterial color={acc} toneMapped={false} transparent opacity={n} />
        </RoundedBox>
        <TextLabel text="DEPOSIT" width={1.4} height={0.2} position={[0, 0.2, 0.03]} color="#04140B" bg={null} stroke={null} size={0.85} opacity={n} />
        <TextLabel text="+$1,000,000,000,000" width={2.05} height={0.36} position={[0, -0.12, 0.03]} color="#04140B" bg={null} stroke={null} size={0.9} opacity={n} />
      </group>
      {/* Diagramm-Balken auf dem Bildschirm */}
      {Array.from({ length: 7 }, (_, i) => {
        const hgt = 0.25 + ((i * 37) % 11) / 11 + (i === 6 ? 1.2 * n : 0);
        return (
          <mesh key={i} position={[-0.9 + i * 0.3, 0.75 + hgt / 2, 0.14]}>
            <planeGeometry args={[0.2, hgt]} />
            <meshBasicMaterial color={i === 6 ? acc : "#24384A"} toneMapped={false} />
          </mesh>
        );
      })}
      <pointLight position={[0, 2.8, 1.6]} color={acc} intensity={6 * glow * (0.85 + 0.15 * Math.sin(frame * 0.3))} distance={9} />
      <Glow at={[0, 2.6, -0.3]} size={9} color={acc} opacity={0.35 * glow} />
    </group>
  );
};

/* ------------------------------------------------------------------ */
/* Autos                                                               */
/* ------------------------------------------------------------------ */
const Wheel: React.FC<{ readonly p: V3; readonly spin?: number }> = ({ p, spin = 0 }) => (
  <group position={p} rotation={[spin, 0, Math.PI / 2]}>
    <mesh castShadow>
      <cylinderGeometry args={[0.42, 0.42, 0.32, 24]} />
      <Std color="#0E0E10" rough={0.8} />
    </mesh>
    <mesh position={[0, 0.16, 0]}>
      <cylinderGeometry args={[0.25, 0.25, 0.02, 12]} />
      <Std color="#B8BEC8" rough={0.25} metal={0.9} />
    </mesh>
    <mesh position={[0, -0.16, 0]}>
      <cylinderGeometry args={[0.25, 0.25, 0.02, 12]} />
      <Std color="#B8BEC8" rough={0.25} metal={0.9} />
    </mesh>
  </group>
);

/** Flacher Supersportwagen ohne Logo. Mitte am Boden = Ursprung, Front zeigt nach +z. */
export const Supercar: React.FC<{ readonly color?: string; readonly spin?: number; readonly glow?: string | null; readonly gold?: boolean }> = ({ color = "#E9EDF2", spin = 0, glow = M.green, gold = false }) => {
  const body = gold ? <meshStandardMaterial {...GOLD} /> : <meshPhysicalMaterial color={color} roughness={0.22} metalness={0.55} clearcoat={1} clearcoatRoughness={0.08} />;
  const wedge = useMemo(() => {
    const s = new Shape();
    s.moveTo(-2.3, 0.35);
    s.lineTo(2.35, 0.35);
    s.lineTo(2.3, 0.62);
    s.lineTo(0.7, 0.92);
    s.lineTo(-0.2, 1.28);
    s.lineTo(-1.4, 1.22);
    s.lineTo(-2.2, 1.0);
    s.lineTo(-2.35, 0.7);
    s.lineTo(-2.3, 0.35);
    const g = new ExtrudeGeometry(s, { depth: 1.9, bevelEnabled: true, bevelThickness: 0.08, bevelSize: 0.08, bevelSegments: 3 });
    g.translate(0, 0, -0.95);
    g.rotateY(-Math.PI / 2);
    return g;
  }, []);
  const cabin = useMemo(() => {
    const s = new Shape();
    s.moveTo(-1.55, 1.0);
    s.lineTo(0.65, 0.98);
    s.lineTo(-0.15, 1.42);
    s.lineTo(-1.1, 1.4);
    s.lineTo(-1.55, 1.0);
    const g = new ExtrudeGeometry(s, { depth: 1.45, bevelEnabled: true, bevelThickness: 0.06, bevelSize: 0.06, bevelSegments: 2 });
    g.translate(0, 0, -0.725);
    g.rotateY(-Math.PI / 2);
    return g;
  }, []);
  return (
    <group>
      <mesh geometry={wedge} castShadow receiveShadow>
        {body}
      </mesh>
      {/* Kabine (Glas, schmaler als der Körper) */}
      <mesh geometry={cabin} castShadow>
        <meshPhysicalMaterial color="#070B12" roughness={0.04} metalness={0.5} clearcoat={1} clearcoatRoughness={0.02} />
      </mesh>
      {/* Heckflügel */}
      <mesh position={[0, 1.42, -2.05]} castShadow>
        <boxGeometry args={[2.0, 0.07, 0.42]} />
        {gold ? <meshStandardMaterial {...GOLD} /> : <meshStandardMaterial color="#0B0D12" roughness={0.3} metalness={0.6} />}
      </mesh>
      {[-0.6, 0.6].map((x) => (
        <mesh key={x} position={[x, 1.22, -2.0]}>
          <boxGeometry args={[0.07, 0.36, 0.12]} />
          <meshStandardMaterial color="#0B0D12" roughness={0.3} metalness={0.6} />
        </mesh>
      ))}
      {/* Seitenstreifen */}
      {[-1, 1].map((sd) => (
        <mesh key={`st${sd}`} position={[sd * 1.04, 0.72, 0.2]}>
          <boxGeometry args={[0.02, 0.06, 3.6]} />
          <meshBasicMaterial color="#0B0D12" />
        </mesh>
      ))}
      {/* Lichter */}
      {[-0.65, 0.65].map((x) => (
        <mesh key={`h${x}`} position={[x, 0.6, 2.38]}>
          <boxGeometry args={[0.5, 0.06, 0.04]} />
          <meshBasicMaterial color="#EAF6FF" toneMapped={false} />
        </mesh>
      ))}
      <mesh position={[0, 0.82, -2.4]}>
        <boxGeometry args={[1.7, 0.06, 0.04]} />
        <meshBasicMaterial color="#FF2D3F" toneMapped={false} />
      </mesh>
      {/* Lufteinlass */}
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * 1.0, 0.62, -0.5]} rotation={[0, s * 0.1, 0]}>
          <boxGeometry args={[0.04, 0.3, 0.9]} />
          <Std color="#08090C" rough={0.6} />
        </mesh>
      ))}
      <Wheel p={[-0.98, 0.4, 1.45]} spin={spin} />
      <Wheel p={[0.98, 0.4, 1.45]} spin={spin} />
      <Wheel p={[-0.98, 0.4, -1.45]} spin={spin} />
      <Wheel p={[0.98, 0.4, -1.45]} spin={spin} />
      {glow ? (
        <>
          <mesh position={[0, 0.03, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[3.2, 5.6]} />
            <meshBasicMaterial map={softDot()} color={glow} transparent opacity={0.85} blending={AdditiveBlending} depthWrite={false} toneMapped={false} />
          </mesh>
          <pointLight position={[0, 0.25, 0]} color={glow} intensity={4} distance={5} />
        </>
      ) : null}
    </group>
  );
};

/** Parkplatz mit `n` Autos (Instanzen: Karosserie + Kabine), Raster ab Mitte. */
export const CarLot: React.FC<{ readonly n?: number; readonly cols?: number; readonly gap?: readonly [number, number] }> = ({ n = 1000, cols = 40, gap = [3.0, 6.2] }) => {
  const meshes = useMemo(() => {
    const body = new InstancedMesh(new BoxGeometry(2.0, 0.7, 4.6), new MeshStandardMaterial({ roughness: 0.3, metalness: 0.5 }), n);
    const cab = new InstancedMesh(new BoxGeometry(1.6, 0.42, 2.0), new MeshStandardMaterial({ color: "#0A0F18", roughness: 0.1, metalness: 0.4 }), n);
    const o = new Object3D();
    const cols2 = ["#14C96F", "#1A1D24", "#E9EDF2", "#C8102E", "#2A6BFF", "#1A1D24", "#FFC23A", "#14C96F"];
    const r = seeded(17);
    const rows = Math.ceil(n / cols);
    for (let i = 0; i < n; i++) {
      const cx = (i % cols) - (cols - 1) / 2;
      const cz = Math.floor(i / cols) - (rows - 1) / 2;
      o.position.set(cx * gap[0], 0.55, cz * gap[1]);
      o.rotation.set(0, 0, 0);
      o.updateMatrix();
      body.setMatrixAt(i, o.matrix);
      body.setColorAt(i, new Color(cols2[Math.floor(r() * cols2.length)]));
      o.position.set(cx * gap[0], 1.1, cz * gap[1] - 0.3);
      o.updateMatrix();
      cab.setMatrixAt(i, o.matrix);
    }
    body.instanceMatrix.needsUpdate = true;
    cab.instanceMatrix.needsUpdate = true;
    if (body.instanceColor) body.instanceColor.needsUpdate = true;
    return [body, cab];
  }, [n, cols, gap]);
  const lines = canvasTex(
    "lotLines",
    256,
    256,
    (c) => {
      c.fillStyle = "#15181F";
      c.fillRect(0, 0, 256, 256);
      c.fillStyle = "#E8E8E8";
      c.fillRect(0, 0, 8, 256);
      c.fillRect(0, 0, 256, 6);
    },
    [60, 30],
  );
  return (
    <group>
      <primitive object={meshes[0]} />
      <primitive object={meshes[1]} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[-1.5, 0.005, -3.1]} receiveShadow>
        <planeGeometry args={[180, 186]} />
        <meshStandardMaterial map={lines} roughness={0.85} />
      </mesh>
    </group>
  );
};

/* ------------------------------------------------------------------ */
/* Orte                                                                */
/* ------------------------------------------------------------------ */
/** Glänzender dunkler Boden. */
export const Floor: React.FC<{ readonly color?: string; readonly size?: number; readonly rough?: number; readonly y?: number }> = ({ color = "#0A0F1E", size = 200, rough = 0.35, y = 0 }) => (
  <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, y, 0]} receiveShadow>
    <planeGeometry args={[size, size]} />
    <meshStandardMaterial color={color} roughness={rough} metalness={0.4} />
  </mesh>
);

/** Ring aus Licht auf dem Boden (Drehbühne). */
export const NeonRing: React.FC<{ readonly r: number; readonly color?: string; readonly y?: number }> = ({ r, color = M.green, y = 0.02 }) => (
  <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, y, 0]}>
    <ringGeometry args={[r - 0.08, r, 64]} />
    <meshBasicMaterial color={color} toneMapped={false} />
  </mesh>
);

/** Lichtkegel von oben (additiv). */
export const Spot: React.FC<{ readonly at: V3; readonly h?: number; readonly r?: number; readonly color?: string; readonly opacity?: number }> = ({ at, h = 9, r = 2.2, color = "#DDE8FF", opacity = 0.12 }) => (
  <mesh position={[at[0], at[1] + h / 2, at[2]]}>
    <coneGeometry args={[r, h, 32, 1, true]} />
    <meshBasicMaterial color={color} transparent opacity={opacity} blending={AdditiveBlending} depthWrite={false} side={DoubleSide} toneMapped={false} />
  </mesh>
);

/** Palme. */
export const Palm: React.FC<{ readonly at: V3; readonly h?: number; readonly lean?: number; readonly dark?: boolean }> = ({ at, h = 5, lean = 0.15, dark = false }) => (
  <group position={at} rotation={[0, 0, lean]}>
    <mesh position={[0, h / 2, 0]} castShadow>
      <cylinderGeometry args={[0.12, 0.2, h, 8]} />
      <Std color={dark ? "#1A1410" : "#6B4A2E"} rough={0.9} />
    </mesh>
    {Array.from({ length: 7 }, (_, i) => {
      const a = (i / 7) * Math.PI * 2;
      return (
        <mesh key={i} position={[Math.cos(a) * 0.9, h - 0.1, Math.sin(a) * 0.9]} rotation={[Math.sin(a) * 0.6, -a, Math.cos(a) * -0.6 + 0.3]} castShadow>
          <boxGeometry args={[1.9, 0.05, 0.42]} />
          <Std color={dark ? "#0F2A1A" : "#1F8A44"} rough={0.8} />
        </mesh>
      );
    })}
  </group>
);

/** Moderne Villa (Nacht), hochkant gedacht: drei Etagen, warme Fensterraster, Balkon, Pool davor, Palmen.
 *  Ursprung = Mitte Pool-Kante vorn; Haus steht bei z ≈ −5, Balkon (Absprung) bei y ≈ 6,1, z ≈ −2,2. */
export const Villa: React.FC<{ readonly frame: number }> = ({ frame }) => {
  const win = (w: number, h: number, nx: number, at: V3, warm = "#FFC877") => (
    <group position={at}>
      <mesh>
        <boxGeometry args={[w, h, 0.12]} />
        <meshStandardMaterial color="#FFE3B3" emissive={warm} emissiveIntensity={1.15} roughness={0.15} />
      </mesh>
      {Array.from({ length: nx - 1 }, (_, i) => (
        <mesh key={i} position={[-w / 2 + ((i + 1) * w) / nx, 0, 0.07]}>
          <boxGeometry args={[0.1, h, 0.05]} />
          <meshStandardMaterial color="#1C1C1C" />
        </mesh>
      ))}
    </group>
  );
  return (
    <group>
      {/* Hügel + Terrasse */}
      <mesh position={[0, -6.4, -6]} scale={[30, 6.5, 20]}>
        <sphereGeometry args={[1, 32, 16]} />
        <Std color="#0B1814" rough={0.95} />
      </mesh>
      <mesh position={[0, 0.0, -1.5]} receiveShadow>
        <boxGeometry args={[18, 0.4, 11]} />
        <Std color="#5E5A55" rough={0.7} />
      </mesh>
      {/* Pool (leuchtet), Unterwasserlichter */}
      <mesh position={[0, 0.215, 0.6]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[9, 3.6]} />
        <meshStandardMaterial color="#1FE3F0" emissive="#0EB5D0" emissiveIntensity={1.4 + 0.2 * Math.sin(frame * 0.2)} roughness={0.05} metalness={0.2} />
      </mesh>
      <pointLight position={[0, 1.2, 0.8]} color="#2BE3FF" intensity={14} distance={9} />
      {/* Erdgeschoss: Glasfront */}
      <mesh position={[0, 1.85, -5.2]} castShadow>
        <boxGeometry args={[11, 3.3, 5.5]} />
        <Std color="#E9E5DC" rough={0.6} />
      </mesh>
      {win(10, 2.6, 6, [0, 1.75, -2.42])}
      {/* 1. OG: weiß, auskragend, mit Balkon */}
      <mesh position={[0.8, 4.55, -4.6]} castShadow>
        <boxGeometry args={[13, 2.1, 6.2]} />
        <Std color="#F4F1EA" rough={0.55} />
      </mesh>
      {win(11.4, 1.3, 7, [0.8, 4.6, -1.47], "#FFB85C")}
      <mesh position={[0.8, 3.52, -1.35]}>
        <boxGeometry args={[13.2, 0.14, 1.6]} />
        <Std color="#F4F1EA" rough={0.55} />
      </mesh>
      <mesh position={[0.8, 4.0, -0.58]}>
        <boxGeometry args={[13.2, 0.9, 0.06]} />
        <meshPhysicalMaterial color="#AFC8D8" transparent opacity={0.35} roughness={0.05} />
      </mesh>
      {/* 2. OG: Penthouse-Glas */}
      <mesh position={[-1.2, 6.75, -5.2]} castShadow>
        <boxGeometry args={[7.6, 2.2, 4.6]} />
        <Std color="#E9E5DC" rough={0.6} />
      </mesh>
      {win(7.0, 1.7, 5, [-1.2, 6.75, -2.86], "#FFD08A")}
      {[3.62, 5.62, 7.92].map((y, k) => (
        <mesh key={y} position={[k === 2 ? -1.2 : k === 1 ? 0.8 : 0, y, -4.6]}>
          <boxGeometry args={[k === 2 ? 8.2 : k === 1 ? 13.6 : 11.6, 0.22, k === 2 ? 5.2 : 6.8]} />
          <Std color="#2A2A2A" rough={0.6} />
        </mesh>
      ))}
      <Palm at={[-7.6, 0.2, -1.0]} h={8.2} lean={0.1} dark />
      <Palm at={[7.8, 0.2, -1.4]} h={7.2} lean={-0.12} dark />
      <Palm at={[-5.6, 0.2, 0.6]} h={5.4} lean={-0.08} dark />
      <pointLight position={[0, 5, 3]} color="#FFC877" intensity={10} distance={16} />
    </group>
  );
};

/** Superyacht (Nacht), Bug zeigt nach +x. Ursprung = Wasserlinie Mitte. */
export const Yacht: React.FC<{ readonly frame: number }> = ({ frame }) => {
  const hull = useMemo(() => {
    const s = new Shape();
    s.moveTo(-9, 2.2);
    s.lineTo(8.5, 2.6);
    s.lineTo(11, 3.6);
    s.lineTo(9.0, 0.4);
    s.lineTo(-8.4, -0.4);
    s.lineTo(-9, 2.2);
    const g = new ExtrudeGeometry(s, { depth: 4.2, bevelEnabled: true, bevelThickness: 0.3, bevelSize: 0.3, bevelSegments: 2 });
    g.translate(0, 0, -2.1);
    return g;
  }, []);
  const bob = Math.sin(frame * 0.05) * 0.12;
  return (
    <group position={[0, bob, 0]} rotation={[Math.sin(frame * 0.04) * 0.012, 0, 0]}>
      <mesh geometry={hull} castShadow>
        <meshPhysicalMaterial color="#121A2C" roughness={0.2} metalness={0.4} clearcoat={1} />
      </mesh>
      {/* Wasserlinie: blaues Unterwasserlicht */}
      <mesh position={[0, 0.06, 2.42]}>
        <boxGeometry args={[18, 0.08, 0.02]} />
        <meshBasicMaterial color="#3FA9FF" toneMapped={false} />
      </mesh>
      <pointLight position={[0, -0.2, 3.5]} color="#3FA9FF" intensity={8} distance={8} />
      <mesh position={[0, 1.4, 0]}>
        <boxGeometry args={[17.4, 0.25, 4.75]} />
        <meshBasicMaterial color="#0B1020" toneMapped={false} />
      </mesh>
      {[0, 1, 2].map((k) => (
        <group key={k} position={[-1.2 - k * 0.8, 3.4 + k * 1.3, 0]}>
          <mesh castShadow>
            <boxGeometry args={[12 - k * 3.2, 1.25, 3.6 - k * 0.5]} />
            <meshPhysicalMaterial color="#F7F8FA" roughness={0.3} clearcoat={0.8} />
          </mesh>
          <mesh position={[0, 0.05, 0]}>
            <boxGeometry args={[12.05 - k * 3.2, 0.5, 3.65 - k * 0.5]} />
            <meshStandardMaterial color="#0A1426" emissive="#6FB6FF" emissiveIntensity={0.25 + 0.06 * Math.sin(frame * 0.1 + k)} roughness={0.05} />
          </mesh>
        </group>
      ))}
      {/* Deckslichter */}
      {Array.from({ length: 9 }, (_, i) => (
        <mesh key={i} position={[-7 + i * 1.8, 2.75, 2.2]}>
          <sphereGeometry args={[0.08, 8, 6]} />
          <meshBasicMaterial color="#FFF2C9" toneMapped={false} />
        </mesh>
      ))}
      <mesh position={[-2.6, 8.4, 0]}>
        <cylinderGeometry args={[0.08, 0.1, 2.8, 8]} />
        <Std color="#DADDE2" metal={0.6} rough={0.3} />
      </mesh>
      <pointLight position={[0, 5, 4]} color="#9FD0FF" intensity={10} distance={18} />
    </group>
  );
};

/** Nächtliches Meer mit Mondspiegelung. */
export const Sea: React.FC<{ readonly frame: number; readonly moon?: V3; readonly tint?: string }> = ({ frame, moon = [-30, 26, -90], tint = "#0A1A33" }) => {
  const tex = canvasTex(
    "waves",
    256,
    256,
    (c) => {
      c.fillStyle = "#0B1A30";
      c.fillRect(0, 0, 256, 256);
      const r = seeded(5);
      for (let i = 0; i < 500; i++) {
        c.fillStyle = `rgba(140,180,230,${0.05 + r() * 0.12})`;
        c.fillRect(r() * 256, r() * 256, 10 + r() * 30, 2);
      }
    },
    [20, 20],
  );
  tex.offset.set(frame * 0.0006, frame * 0.001);
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
        <planeGeometry args={[400, 400]} />
        <meshStandardMaterial map={tex} color={tint} roughness={0.25} metalness={0.6} />
      </mesh>
      <mesh position={moon}>
        <circleGeometry args={[4, 32]} />
        <meshBasicMaterial color="#F2F4FF" toneMapped={false} fog={false} />
      </mesh>
      <Glow at={[moon[0], moon[1], moon[2] - 1]} size={30} color="#AFC8FF" opacity={0.45} />
      <mesh position={[moon[0] * 0.55, 0.02, -30]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[3, 110]} />
        <meshBasicMaterial map={softDot()} color="#BFD4FF" transparent opacity={0.35} blending={AdditiveBlending} depthWrite={false} toneMapped={false} />
      </mesh>
    </group>
  );
};

/** Kassenbon: hängt von oben (top) bis zum Boden und rollt sich dort ein. Breite w. */
export const Receipt: React.FC<{ readonly top?: number; readonly w?: number; readonly unroll?: number }> = ({ top = 26, w = 2.4, unroll = 1 }) => {
  const tex = canvasTex(
    "receipt",
    256,
    512,
    (c) => {
      c.fillStyle = "#F6F3EA";
      c.fillRect(0, 0, 256, 512);
      c.fillStyle = "#3B3B3B";
      for (let y = 20; y < 512; y += 36) {
        c.fillRect(22, y, 110 + ((y * 7) % 60), 9);
        c.fillRect(190, y, 44, 9);
      }
    },
    [1, 14],
  );
  const len = top * unroll;
  return (
    <group>
      <mesh position={[0, top - len / 2, 0]}>
        <planeGeometry args={[w, len]} />
        <meshStandardMaterial map={tex} roughness={0.9} side={DoubleSide} />
      </mesh>
      {unroll > 0.95
        ? Array.from({ length: 10 }, (_, i) => {
            const a = (i / 10) * Math.PI * 1.6;
            return (
              <mesh key={i} position={[0, 0.5 + Math.sin(a) * 0.5, Math.cos(a) * 0.5 + 0.5]} rotation={[-a - Math.PI / 2, 0, 0]}>
                <planeGeometry args={[w, 0.33]} />
                <meshStandardMaterial map={tex} roughness={0.9} side={DoubleSide} />
              </mesh>
            );
          })
        : null}
    </group>
  );
};

/** Einkaufstüte (Luxus, ohne Marke). */
export const Bag: React.FC<{ readonly color?: string; readonly position?: V3; readonly rotation?: V3; readonly scale?: number }> = ({ color = "#111111", position = [0, 0, 0], rotation = [0, 0, 0], scale = 1 }) => (
  <group position={position} rotation={rotation} scale={scale}>
    <mesh position={[0, 0.4, 0]} castShadow>
      <boxGeometry args={[0.6, 0.8, 0.28]} />
      <Std color={color} rough={0.6} />
    </mesh>
    <mesh position={[0, 0.86, 0]}>
      <torusGeometry args={[0.16, 0.025, 6, 16, Math.PI]} />
      <Std color={M.gold} rough={0.3} metal={0.8} />
    </mesh>
  </group>
);

/** Ofen aus Ziegeln mit offener Glut. Ursprung = Boden Mitte, Öffnung nach +z. */
export const Furnace: React.FC<{ readonly frame: number; readonly heat?: number; readonly web?: number }> = ({ frame, heat = 1, web = 0 }) => {
  const bricks = canvasTex(
    "bricks",
    256,
    256,
    (c) => {
      c.fillStyle = "#2A1712";
      c.fillRect(0, 0, 256, 256);
      for (let row = 0; row < 8; row++)
        for (let col = 0; col < 5; col++) {
          const off = row % 2 ? 26 : 0;
          c.fillStyle = ["#7A3424", "#6A2C1F", "#8A3B28"][(row + col) % 3];
          c.fillRect(col * 52 + off + 2, row * 32 + 2, 48, 28);
        }
    },
    [3, 3],
  );
  const fl = 0.8 + 0.2 * Math.sin(frame * 0.9) * Math.sin(frame * 0.37 + 1);
  return (
    <group>
      <mesh position={[0, 2.2, -0.6]} castShadow receiveShadow>
        <boxGeometry args={[4.4, 4.4, 2.6]} />
        <meshStandardMaterial map={bricks} roughness={0.95} />
      </mesh>
      <mesh position={[0, 5.2, -1.0]}>
        <cylinderGeometry args={[0.7, 0.9, 2.2, 12]} />
        <meshStandardMaterial map={bricks} roughness={0.95} />
      </mesh>
      {/* Öffnung */}
      <mesh position={[0, 1.7, 0.71]}>
        <circleGeometry args={[1.25, 32, 0, Math.PI]} />
        <meshBasicMaterial color="#FFB347" toneMapped={false} />
      </mesh>
      <mesh position={[0, 1.7, 0.71]} rotation={[0, 0, Math.PI]}>
        <planeGeometry args={[2.5, 1.2]} />
        <meshBasicMaterial color="#FF8A1A" toneMapped={false} />
      </mesh>
      {/* Flammen */}
      {Array.from({ length: 7 }, (_, i) => {
        const h = (0.9 + 0.5 * Math.abs(Math.sin(frame * 0.5 + i * 1.7))) * heat;
        return (
          <mesh key={i} position={[-0.9 + i * 0.3, 1.2 + h / 2, 0.74]}>
            <coneGeometry args={[0.22, h, 8]} />
            <meshBasicMaterial color={i % 2 ? "#FFE066" : "#FF6A00"} toneMapped={false} transparent opacity={0.9} />
          </mesh>
        );
      })}
      <pointLight position={[0, 2, 2.2]} color="#FF7A1A" intensity={22 * fl * heat} distance={14} />
      <Glow at={[0, 1.9, 0.9]} size={6} color="#FF8A2A" opacity={0.6 * heat} />
      {web > 0 ? (
        <group position={[1.9, 4.2, 0.72]} scale={web}>
          {Array.from({ length: 6 }, (_, i) => (
            <mesh key={i} rotation={[0, 0, (i / 6) * Math.PI * 0.5 + Math.PI]}>
              <planeGeometry args={[1.8, 0.012]} />
              <meshBasicMaterial color="#D8D8D8" transparent opacity={0.6} />
            </mesh>
          ))}
          {[0.4, 0.8, 1.2].map((r) => (
            <mesh key={r} rotation={[0, 0, Math.PI]}>
              <ringGeometry args={[r, r + 0.012, 24, 1, 0, Math.PI / 2]} />
              <meshBasicMaterial color="#D8D8D8" transparent opacity={0.5} side={DoubleSide} />
            </mesh>
          ))}
        </group>
      ) : null}
    </group>
  );
};

/** Schaufel (Hand-Requisit, Stiel entlang −y aus der Hand). */
export const Shovel: React.FC<{ readonly load?: boolean }> = ({ load = true }) => (
  <group rotation={[Math.PI / 2, 0, 0]}>
    <mesh position={[0, 0.6, 0]}>
      <cylinderGeometry args={[0.04, 0.04, 1.6, 8]} />
      <Std color="#6B4A2E" rough={0.8} />
    </mesh>
    <mesh position={[0, 1.5, 0]} rotation={[0.3, 0, 0]}>
      <boxGeometry args={[0.5, 0.5, 0.05]} />
      <Std color="#9AA0A8" metal={0.8} rough={0.4} />
    </mesh>
    {load ? <Bundle position={[0, 1.55, 0.12]} rotation={[0.3, 0, 0]} scale={0.7} /> : null}
  </group>
);

/** Runde Tresortür (offen), Ursprung = Mitte Boden, Gang nach −z. */
export const Vault: React.FC<{ readonly frame: number; readonly red?: number }> = ({ frame, red = 0 }) => (
  <group>
    <mesh position={[0, 4, -12]}>
      <boxGeometry args={[30, 14, 0.5]} />
      <Std color={mixHex("#2A3240", "#3A0E14", red)} rough={0.8} />
    </mesh>
    {[-1, 1].map((s) => (
      <mesh key={s} position={[s * 9, 4, -4]}>
        <boxGeometry args={[0.5, 14, 16]} />
        <Std color={mixHex("#252C38", "#330C12", red)} rough={0.8} />
      </mesh>
    ))}
    {/* Regale mit Paletten */}
    <Pallet at={[-5.6, 0, -11]} n={[4, 9, 6]} />
    <Pallet at={[2.6, 0, -11]} n={[4, 9, 6]} />
    {/* Tür (offen, rechts) */}
    <group position={[5.2, 4, -5.5]} rotation={[0, -1.0, 0]}>
      <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
        <cylinderGeometry args={[3.6, 3.6, 0.9, 48]} />
        <Std color="#8C939E" metal={0.9} rough={0.3} />
      </mesh>
      {Array.from({ length: 12 }, (_, i) => {
        const a = (i / 12) * Math.PI * 2;
        return (
          <mesh key={i} position={[Math.cos(a) * 3.1, Math.sin(a) * 3.1, 0.5]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.16, 0.16, 0.3, 12]} />
            <Std color="#C9CED6" metal={0.95} rough={0.2} />
          </mesh>
        );
      })}
      <mesh position={[0, 0, 0.55]}>
        <torusGeometry args={[0.9, 0.12, 8, 24]} />
        <Std color="#C9CED6" metal={0.95} rough={0.2} />
      </mesh>
    </group>
    {/* Alarmlicht */}
    <pointLight position={[0, 9, -2]} color={red > 0.5 ? M.red : "#9FC2FF"} intensity={(red > 0.5 ? 18 * (0.6 + 0.4 * Math.abs(Math.sin(frame * 0.25))) : 12)} distance={30} />
  </group>
);

/** Riesiges Rohr von der Decke, Mündung bei `at`. */
export const Pipe: React.FC<{ readonly at: V3 }> = ({ at }) => (
  <group position={at}>
    <mesh position={[0, 8, 0]} castShadow>
      <cylinderGeometry args={[1.2, 1.2, 16, 24]} />
      <Std color="#5B636F" metal={0.85} rough={0.35} />
    </mesh>
    <mesh position={[0, 0.2, 0]}>
      <cylinderGeometry args={[1.45, 1.45, 0.5, 24]} />
      <Std color="#7A828E" metal={0.9} rough={0.3} />
    </mesh>
  </group>
);

/** Grabstein mit Dollarzeichen. */
export const Grave: React.FC<{ readonly position: V3; readonly rotation?: V3; readonly scale?: number; readonly main?: boolean }> = ({ position, rotation = [0, 0, 0], scale = 1, main = false }) => (
  <group position={position} rotation={rotation} scale={scale}>
    <RoundedBox args={[1.6, 2.2, 0.45]} radius={0.3} smoothness={4} position={[0, 1.1, 0]} castShadow receiveShadow>
      <Std color={main ? "#8D939C" : "#5D636C"} rough={0.9} />
    </RoundedBox>
    {main ? (
      <>
        <TextLabel text="R.I.P." width={1.2} height={0.34} position={[0, 1.75, 0.235]} color="#2A2E35" bg={null} stroke={null} size={0.9} />
        <TextLabel text="$" width={0.9} height={0.9} position={[0, 1.05, 0.235]} color="#2A2E35" bg={null} stroke={null} size={1.0} />
      </>
    ) : null}
  </group>
);

/** Kahler Baum (Friedhof). */
export const DeadTree: React.FC<{ readonly at: V3; readonly s?: number }> = ({ at, s = 1 }) => (
  <group position={at} scale={s}>
    <mesh position={[0, 2, 0]}>
      <cylinderGeometry args={[0.12, 0.3, 4, 6]} />
      <Std color="#120C10" rough={1} />
    </mesh>
    {[
      [0.6, 3.2, 0.7],
      [-0.7, 3.6, -0.8],
      [0.3, 4.1, 0.3],
    ].map(([x, y, r], i) => (
      <mesh key={i} position={[x, y, 0]} rotation={[0, 0, r]}>
        <cylinderGeometry args={[0.04, 0.09, 1.8, 5]} />
        <Std color="#120C10" rough={1} />
      </mesh>
    ))}
  </group>
);

/** Zelle: Gitterstäbe aus Goldbarren vor der Figur (x-Spanne), Ursprung = Boden Mitte der Gitterlinie. */
export const GoldBars: React.FC<{ readonly n?: number; readonly gap?: number; readonly h?: number }> = ({ n = 7, gap = 0.75, h = 5 }) => (
  <group>
    {Array.from({ length: n }, (_, i) => (
      <mesh key={i} position={[(i - (n - 1) / 2) * gap, h / 2, 0]} castShadow>
        <boxGeometry args={[0.2, h, 0.24]} />
        <meshStandardMaterial {...GOLD} />
      </mesh>
    ))}
    {[0.25, h - 0.25].map((y) => (
      <mesh key={y} position={[0, y, 0]}>
        <boxGeometry args={[n * gap + 0.4, 0.3, 0.3]} />
        <meshStandardMaterial {...GOLD} />
      </mesh>
    ))}
  </group>
);

/* ------------------------------------------------------------------ */
/* Montage-Requisiten                                                  */
/* ------------------------------------------------------------------ */
export const Jet: React.FC = () => (
  <group>
    <mesh rotation={[0, 0, Math.PI / 2]} castShadow>
      <capsuleGeometry args={[1.0, 9, 8, 20]} />
      <meshPhysicalMaterial color="#F4F6F8" roughness={0.25} clearcoat={1} />
    </mesh>
    <mesh position={[0.5, -0.3, 0]} castShadow>
      <boxGeometry args={[2.6, 0.18, 12]} />
      <Std color="#E2E6EA" rough={0.3} metal={0.3} />
    </mesh>
    <mesh position={[-5.2, 1.4, 0]} rotation={[0, 0, -0.5]}>
      <boxGeometry args={[1.8, 2.4, 0.2]} />
      <Std color={M.gold} rough={0.3} metal={0.8} />
    </mesh>
    {Array.from({ length: 6 }, (_, i) => (
      <mesh key={i} position={[3 - i * 1.2, 0.3, 0.98]}>
        <circleGeometry args={[0.22, 16]} />
        <meshBasicMaterial color="#1B2A44" />
      </mesh>
    ))}
    <mesh position={[0, -0.4, 0.95]}>
      <boxGeometry args={[11, 0.12, 0.02]} />
      <meshBasicMaterial color={M.gold} toneMapped={false} />
    </mesh>
  </group>
);

export const GoldToilet: React.FC = () => (
  <group>
    <mesh position={[0, 0.5, 0]} castShadow>
      <cylinderGeometry args={[0.55, 0.42, 1.0, 24]} />
      <meshStandardMaterial {...GOLD} />
    </mesh>
    <mesh position={[0, 1.02, 0.08]} rotation={[-Math.PI / 2, 0, 0]}>
      <torusGeometry args={[0.5, 0.09, 10, 28]} />
      <meshStandardMaterial {...GOLD} />
    </mesh>
    <mesh position={[0, 1.5, -0.55]} castShadow>
      <boxGeometry args={[1.1, 1.0, 0.4]} />
      <meshStandardMaterial {...GOLD} />
    </mesh>
  </group>
);

export const Diamond: React.FC<{ readonly frame: number }> = ({ frame }) => (
  <group rotation={[0, frame * 0.08, 0]}>
    <mesh scale={[1, 1.25, 1]} castShadow>
      <octahedronGeometry args={[1.4, 0]} />
      <meshPhysicalMaterial color="#DFF6FF" roughness={0.02} metalness={0.1} transmission={0.6} thickness={1} clearcoat={1} emissive="#7FD8FF" emissiveIntensity={0.25} />
    </mesh>
    <Glow at={[0.5, 0.6, 1.2]} size={1.2} color="#FFFFFF" opacity={0.9} />
  </group>
);

export const RocketShip: React.FC<{ readonly frame: number }> = ({ frame }) => (
  <group>
    <mesh position={[0, 3, 0]} castShadow>
      <cylinderGeometry args={[0.9, 0.9, 5, 24]} />
      <meshPhysicalMaterial color="#F4F6F8" roughness={0.3} clearcoat={1} />
    </mesh>
    <mesh position={[0, 6.2, 0]} castShadow>
      <coneGeometry args={[0.9, 1.6, 24]} />
      <meshStandardMaterial {...GOLD} />
    </mesh>
    {[0, 1, 2].map((i) => (
      <mesh key={i} position={[Math.cos((i / 3) * Math.PI * 2) * 0.95, 0.9, Math.sin((i / 3) * Math.PI * 2) * 0.95]} rotation={[0, -(i / 3) * Math.PI * 2, 0]}>
        <boxGeometry args={[0.15, 1.6, 1.0]} />
        <meshStandardMaterial {...GOLD} />
      </mesh>
    ))}
    <mesh position={[0, 4.2, 0.91]}>
      <circleGeometry args={[0.35, 20]} />
      <meshBasicMaterial color="#1B2A44" />
    </mesh>
    {Array.from({ length: 5 }, (_, i) => (
      <mesh key={i} position={[(i - 2) * 0.2, -0.4 - Math.abs(Math.sin(frame * 0.8 + i)) * 0.5, 0]}>
        <coneGeometry args={[0.25, 1.6 + Math.abs(Math.sin(frame * 0.6 + i)) * 0.8, 8]} />
        <meshBasicMaterial color={i % 2 ? "#FFE066" : "#FF7A1A"} toneMapped={false} transparent opacity={0.9} />
      </mesh>
    ))}
  </group>
);

export const Island: React.FC = () => (
  <group>
    <mesh position={[0, -1.6, 0]} scale={[6, 2, 6]}>
      <sphereGeometry args={[1, 32, 16]} />
      <Std color="#F2D49A" rough={0.95} />
    </mesh>
    <Palm at={[0.5, 0.2, 0]} h={4.5} lean={-0.2} />
    <Palm at={[-1.8, 0.0, 1.2]} h={3.6} lean={0.25} />
  </group>
);

export const Tub: React.FC = () => (
  <group>
    <mesh position={[0, 0.7, 0]} scale={[1.6, 0.7, 0.9]} castShadow>
      <sphereGeometry args={[1, 24, 12, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2]} />
      <meshStandardMaterial {...GOLD} side={DoubleSide} />
    </mesh>
    {[-1.2, 1.2].map((x) => (
      <mesh key={x} position={[x, 0.15, 0]}>
        <sphereGeometry args={[0.15, 10, 8]} />
        <meshStandardMaterial {...GOLD} />
      </mesh>
    ))}
  </group>
);

export const Throne: React.FC = () => (
  <group>
    <mesh position={[0, 0.5, 0]} castShadow>
      <boxGeometry args={[1.6, 1.0, 1.4]} />
      <meshStandardMaterial color="#8E0E1C" roughness={0.7} />
    </mesh>
    <mesh position={[0, 1.9, -0.6]} castShadow>
      <boxGeometry args={[1.8, 2.8, 0.3]} />
      <meshStandardMaterial {...GOLD} />
    </mesh>
    {[-0.85, 0.85].map((x) => (
      <mesh key={x} position={[x, 1.2, 0]}>
        <boxGeometry args={[0.2, 0.4, 1.4]} />
        <meshStandardMaterial {...GOLD} />
      </mesh>
    ))}
  </group>
);

/** Goldener Montage-Hintergrund (Kuppel + Strahlen). */
export const GoldStage: React.FC<{ readonly frame: number; readonly id: string; readonly hue?: number }> = ({ frame, id, hue = 0 }) => (
  <>
    <Dome id={`gold-${id}`} top={hue ? "#5A1E00" : "#4A2A00"} mid={hue ? "#FF7A1A" : "#FFB21F"} low={hue ? "#FFC23A" : "#FFD566"} />
    <group rotation={[0, 0, frame * 0.01]} position={[0, 3, -30]}>
      {Array.from({ length: 12 }, (_, i) => (
        <mesh key={i} rotation={[0, 0, (i / 12) * Math.PI * 2]}>
          <planeGeometry args={[2.2, 80]} />
          <meshBasicMaterial color="#FFF0B0" transparent opacity={0.12} blending={AdditiveBlending} depthWrite={false} toneMapped={false} />
        </mesh>
      ))}
    </group>
    <Floor color="#B8860B" rough={0.25} />
    <ambientLight intensity={0.6} />
    <directionalLight position={[4, 8, 8]} color="#FFF4DA" intensity={2.4} castShadow />
    <directionalLight position={[0, 3, 12]} color="#FFE2A8" intensity={1.2} />
  </>
);


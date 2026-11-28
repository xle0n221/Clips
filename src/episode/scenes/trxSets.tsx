/**
 * „TRX vs Raptor R“ (28.11.2026) – 3D-Cartoon-Bausteine: stilisierte Pickups (ohne Hersteller-Logos, nur Schriftzug),
 * zwei erfundene Figuren A (Raptor-Typ) und B (TRX-Typ) in Klotz-Bauweise, fünf Orte (Feldweg, Schlamm, Strand,
 * Stadt in der Dämmerung, Showroom-Drehteller) und Partikel (Staub, Schlamm, Sand, Funken).
 * Figuren respektvoll stilisiert: gleiche Gesichts-Bauweise wie alle Klotzfiguren, keine überzeichneten Merkmale.
 */
import { RoundedBox } from "@react-three/drei";
import React, { useContext, useMemo } from "react";
import { AdditiveBlending, BufferAttribute, BufferGeometry, CanvasTexture, NormalBlending, RepeatWrapping, SRGBColorSpace } from "three";
import { V3 } from "../kit/camera";
import { blinkAt, talkFromCaptions } from "../kit/motion";
import { seeded } from "../kit/toon";
import { Kit2DContext } from "../kit2d";
import { useScene } from "../types";
import { Atmos, softDot, TextLabel } from "./zeitweltSets";

export const T = {
  orange: "#FF7417",
  orangeDeep: "#D9500A",
  matte: "#1C1D20",
  matteHi: "#2B2D31",
  chrome: "#C9CED6",
  rubber: "#151515",
  glass: "#10161E",
  skinA: "#7A4D33",
  skinB: "#6A432D",
  dreadA: "#21160F",
  dreadB: "#2A1B12",
  puffer: "#141518",
  hoodie: "#8A8F97",
  jeans: "#16171B",
  white: "#F4F2EE",
  gold: "#F2C14E",
  silver: "#D8DDE3",
  ink: "#141414",
  dust: "#D9A36A",
  mud: "#4A3020",
  sand: "#EDC690",
} as const;

export const FPS = 30;

/* ------------------------------------------------------------------ */
/* Helfer                                                              */
/* ------------------------------------------------------------------ */

/** Lokaler Frame des n-ten Vorkommens eines Worts in der aktuellen Szene (aus captions.json), sonst Anteil der Dauer. */
export const useWords = () => {
  const s = useScene();
  const { captions, fps, start } = useContext(Kit2DContext);
  const norm = (t: string) => t.toLowerCase().replace(/[^a-z0-9]/g, "");
  const W = (word: string, frac: number, nth = 1) => {
    const t0 = (start / fps) * 1000;
    const t1 = ((start + s.duration) / fps) * 1000;
    const hits = captions.filter((c) => c.startMs >= t0 - 60 && c.startMs < t1 && norm(c.text) === norm(word));
    const c = hits[nth - 1];
    return c ? Math.max(0, Math.round((c.startMs / 1000) * fps) - start) : Math.round(frac * s.duration);
  };
  /** Mundöffnung des Sprechers dieser Szene (0..1) */
  const talk = (local: number) => talkFromCaptions(captions, ((start + local) / fps) * 1000);
  return { ...s, W, talk };
};

/** Einstellungen: Schnitt-Frames → aktive Einstellung, lokaler Frame, Länge. */
export const shots = (frame: number, cuts: number[], duration: number) => {
  const cs = cuts.filter((c, i) => c > 0 && c < duration && (i === 0 || c > cuts[i - 1]));
  let i = 0;
  for (const c of cs) if (frame >= c) i++;
  const from = i === 0 ? 0 : cs[i - 1];
  const to = i < cs.length ? cs[i] : duration;
  return { i, f: frame - from, len: Math.max(1, to - from) };
};

const Plastic: React.FC<{ readonly color: string; readonly rough?: number; readonly metal?: number }> = ({ color, rough = 0.45, metal = 0 }) => (
  <meshStandardMaterial color={color} roughness={rough} metalness={metal} />
);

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
  if (repeat) {
    t.wrapS = RepeatWrapping;
    t.wrapT = RepeatWrapping;
    t.repeat.set(repeat[0], repeat[1]);
  }
  texCache.set(key, t);
  return t;
};

/** Boden-Textur mit Flecken/Körnung (deterministisch). */
const groundTex = (key: string, base: string, dots: string[], n = 1400, rep: [number, number] = [8, 8]) =>
  canvasTex(
    key,
    512,
    512,
    (c) => {
      c.fillStyle = base;
      c.fillRect(0, 0, 512, 512);
      const r = seeded(key.length * 13 + 7);
      for (let i = 0; i < n; i++) {
        c.fillStyle = dots[i % dots.length];
        c.globalAlpha = 0.25 + r() * 0.4;
        const s = 2 + r() * 9;
        c.beginPath();
        c.ellipse(r() * 512, r() * 512, s, s * (0.4 + r() * 0.6), r() * 3, 0, Math.PI * 2);
        c.fill();
      }
      c.globalAlpha = 1;
    },
    rep,
  );

/* ------------------------------------------------------------------ */
/* Truck                                                               */
/* ------------------------------------------------------------------ */

export type TruckProps = {
  readonly kind: "raptor" | "trx";
  readonly frame: number;
  readonly position?: V3;
  /** Gierwinkel (rad); 0 = Front zeigt nach +x */
  readonly yaw?: number;
  /** Raddrehung (rad) – z. B. Strecke / Radius */
  readonly spin?: number;
  /** Nicken der Karosserie (rad, + = Front hoch) */
  readonly pitch?: number;
  readonly roll?: number;
  /** Federweg der Karosserie (Einheiten) */
  readonly bounce?: number;
  /** Auspuff-Glühen/Flamme 0..1 */
  readonly flame?: number;
  /** Heckklappe offen 0..1 */
  readonly gate?: number;
  readonly lights?: number;
  readonly scale?: number;
  readonly dirt?: number;
};

const L = 8.6; // Länge
const WB = 2.95; // halber Radstand
const TW = 1.62; // halbe Spur
const R = 0.95; // Radradius (37-Zoll-Reifen, groß)

const Wheel: React.FC<{ readonly x: number; readonly z: number; readonly spin: number; readonly rim: string }> = ({ x, z, spin, rim }) => (
  <group position={[x, R, z]} rotation={[Math.PI / 2, 0, 0]}>
    <group rotation={[0, spin, 0]}>
      <mesh castShadow>
        <cylinderGeometry args={[R, R, 0.78, 28]} />
        <Plastic color={T.rubber} rough={0.92} />
      </mesh>
      {/* Profilblöcke */}
      {Array.from({ length: 14 }, (_, i) => {
        const a = (i / 14) * Math.PI * 2;
        return (
          <mesh key={i} position={[Math.cos(a) * R, 0, Math.sin(a) * R]} rotation={[0, -a, 0]}>
            <boxGeometry args={[0.12, 0.8, 0.26]} />
            <Plastic color="#0E0E0E" rough={0.95} />
          </mesh>
        );
      })}
      {[-1, 1].map((sd) => (
        <group key={sd} position={[0, sd * 0.4, 0]}>
          <mesh>
            <cylinderGeometry args={[R * 0.56, R * 0.56, 0.04, 24]} />
            <Plastic color={rim} rough={0.35} metal={0.6} />
          </mesh>
          {Array.from({ length: 6 }, (_, i) => (
            <mesh key={i} position={[0, sd * 0.03, 0]} rotation={[0, (i / 6) * Math.PI * 2, 0]}>
              <boxGeometry args={[R * 1.0, 0.04, 0.12]} />
              <Plastic color="#2A2A2A" rough={0.4} metal={0.5} />
            </mesh>
          ))}
          <mesh position={[0, sd * 0.05, 0]}>
            <cylinderGeometry args={[0.16, 0.16, 0.04, 16]} />
            <Plastic color={T.chrome} rough={0.25} metal={0.8} />
          </mesh>
        </group>
      ))}
    </group>
  </group>
);

export const Truck: React.FC<TruckProps> = ({
  kind,
  frame,
  position = [0, 0, 0],
  yaw = 0,
  spin = 0,
  pitch = 0,
  roll = 0,
  bounce = 0,
  flame = 0,
  gate = 0,
  lights = 1,
  scale = 1,
  dirt = 0,
}) => {
  const raptor = kind === "raptor";
  const paint = raptor ? T.orange : T.matte;
  const rough = raptor ? 0.28 : 0.86;
  const metal = raptor ? 0.25 : 0.05;
  const trim = raptor ? "#202124" : "#0E0F11";
  const rim = raptor ? "#3A3B3F" : "#111214";
  const idle = Math.sin(frame * 0.9) * 0.008; // Motor im Leerlauf: leichtes Zittern
  const label = raptor ? "RAPTOR R" : "TRX";
  const bodyMat = (c: string = paint) =>
    raptor ? <meshPhysicalMaterial color={c} roughness={rough} metalness={metal} clearcoat={0.8} clearcoatRoughness={0.2} /> : <Plastic color={c} rough={rough} metal={metal} />;
  return (
    <group position={position} rotation={[0, yaw, 0]} scale={scale}>
      {/* Räder (bleiben am Boden) */}
      {[-1, 1].map((sx) => [-1, 1].map((sz) => <Wheel key={`${sx}${sz}`} x={sx * WB} z={sz * TW} spin={spin} rim={rim} />))}
      {/* Fahrwerk sichtbar zwischen Rädern */}
      <mesh position={[0, 0.95, 0]}>
        <boxGeometry args={[6.6, 0.25, 1.6]} />
        <Plastic color="#1A1A1A" rough={0.8} />
      </mesh>
      <group position={[0, 0.35 + bounce + idle, 0]} rotation={[roll, 0, pitch]}>
        {/* Unterbau / Türen + Kotflügel */}
        <RoundedBox args={[L, 1.25, 3.05]} radius={0.22} smoothness={3} position={[0, 1.85, 0]} castShadow receiveShadow>
          {bodyMat()}
        </RoundedBox>
        {/* Kotflügel-Verbreiterungen (dunkel) */}
        {[-1, 1].map((sx) =>
          [-1, 1].map((sz) => (
            <RoundedBox key={`f${sx}${sz}`} args={[2.6, 0.42, 0.34]} radius={0.12} position={[sx * WB, 2.12, sz * 1.62]} castShadow>
              <Plastic color={trim} rough={0.7} />
            </RoundedBox>
          )),
        )}
        {/* Radkästen (dunkle Halbkreise vor der Karosserie) */}
        {[-1, 1].map((sx) =>
          [-1, 1].map((sz) => (
            <mesh key={`w${sx}${sz}`} position={[sx * WB, 1.0, sz * 1.535]} rotation={[0, 0, 0]}>
              <circleGeometry args={[1.18, 24, 0, Math.PI]} />
              <meshBasicMaterial color="#060606" side={2} />
            </mesh>
          )),
        )}
        {/* Motorhaube */}
        <RoundedBox args={[2.5, 0.5, 2.95]} radius={0.18} position={[2.95, 2.62, 0]} castShadow>
          {bodyMat()}
        </RoundedBox>
        {/* Hutze: TRX groß (Power-Dome), Raptor flache Lüftungsschlitze */}
        {raptor ? (
          [-0.5, 0.5].map((z) => (
            <mesh key={z} position={[3.0, 2.89, z]}>
              <boxGeometry args={[1.3, 0.05, 0.42]} />
              <Plastic color="#151515" rough={0.6} />
            </mesh>
          ))
        ) : (
          <RoundedBox args={[1.7, 0.36, 1.3]} radius={0.12} position={[3.0, 2.95, 0]} castShadow>
            <Plastic color={T.matteHi} rough={0.85} />
          </RoundedBox>
        )}
        {/* Kabine */}
        <RoundedBox args={[3.1, 1.45, 2.85]} radius={0.24} position={[0.25, 3.25, 0]} castShadow>
          {bodyMat()}
        </RoundedBox>
        {/* Fenster */}
        <mesh position={[1.82, 3.3, 0]} rotation={[0, Math.PI / 2, 0]}>
          <planeGeometry args={[2.5, 1.0]} />
          <meshPhysicalMaterial color={T.glass} roughness={0.08} metalness={0.4} />
        </mesh>
        {[-1, 1].map((sz) => (
          <group key={sz}>
            <mesh position={[0.95, 3.32, sz * 1.432]} rotation={[0, sz > 0 ? 0 : Math.PI, 0]}>
              <planeGeometry args={[1.25, 0.95]} />
              <meshPhysicalMaterial color={T.glass} roughness={0.08} metalness={0.4} />
            </mesh>
            <mesh position={[-0.45, 3.32, sz * 1.432]} rotation={[0, sz > 0 ? 0 : Math.PI, 0]}>
              <planeGeometry args={[1.25, 0.95]} />
              <meshPhysicalMaterial color={T.glass} roughness={0.08} metalness={0.4} />
            </mesh>
            {/* Schriftzug an der Ladefläche (kein Logo) */}
            <TextLabel
              text={label}
              width={2.2}
              height={0.5}
              position={[-2.6, 2.0, sz * 1.54]}
              rotation={[0, sz > 0 ? 0 : Math.PI, 0]}
              color={raptor ? "#141414" : "#C9CED6"}
              bg={null}
              stroke={null}
              size={0.8}
            />
            {/* Spiegel */}
            <RoundedBox args={[0.28, 0.32, 0.36]} radius={0.06} position={[1.55, 3.1, sz * 1.65]}>
              <Plastic color={trim} rough={0.6} />
            </RoundedBox>
          </group>
        ))}
        {/* Ladefläche (offen, Wände) */}
        {[-1, 1].map((sz) => (
          <RoundedBox key={sz} args={[3.6, 0.6, 0.2]} radius={0.06} position={[-2.55, 2.75, sz * 1.42]} castShadow>
            {bodyMat()}
          </RoundedBox>
        ))}
        <mesh position={[-2.55, 2.5, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[3.5, 2.7]} />
          <Plastic color="#17181A" rough={0.9} />
        </mesh>
        {/* Heckklappe (klappt nach unten) */}
        <group position={[-4.32, 2.45, 0]} rotation={[0, 0, -gate * 1.45]}>
          <RoundedBox args={[0.18, 0.82, 2.95]} radius={0.06} position={[0, 0.41, 0]} castShadow>
            {bodyMat()}
          </RoundedBox>
        </group>
        {/* Front: Grill + Schriftzug (schlicht, kein Hersteller-Emblem) */}
        <mesh position={[4.31, 1.95, 0]} rotation={[0, Math.PI / 2, 0]}>
          <planeGeometry args={[2.6, 0.95]} />
          <Plastic color="#0A0A0A" rough={0.5} metal={0.3} />
        </mesh>
        {Array.from({ length: 5 }, (_, i) => (
          <mesh key={i} position={[4.32, 1.6 + i * 0.17, 0]} rotation={[0, Math.PI / 2, 0]}>
            <planeGeometry args={[2.5, 0.03]} />
            <meshBasicMaterial color="#2C2C2C" />
          </mesh>
        ))}
        <TextLabel text={label} width={2.4} height={0.42} position={[4.34, 1.98, 0]} rotation={[0, Math.PI / 2, 0]} color={raptor ? T.orange : "#E6E8EB"} bg={null} stroke={null} size={0.6} />
        {/* Scheinwerfer-Leisten */}
        {[-1, 1].map((sz) => (
          <mesh key={sz} position={[4.32, 2.32, sz * 1.15]} rotation={[0, Math.PI / 2, 0]}>
            <planeGeometry args={[0.7, 0.16]} />
            <meshStandardMaterial color="#FFFFFF" emissive="#EAF4FF" emissiveIntensity={2.4 * lights} toneMapped={false} />
          </mesh>
        ))}
        {raptor
          ? [-0.4, 0, 0.4].map((z) => (
              <mesh key={z} position={[4.33, 2.32, z]}>
                <sphereGeometry args={[0.06, 10, 8]} />
                <meshStandardMaterial color="#FFB347" emissive="#FF9A1F" emissiveIntensity={3 * lights} toneMapped={false} />
              </mesh>
            ))
          : null}
        {/* Stoßstange */}
        <RoundedBox args={[0.4, 0.42, 3.1]} radius={0.1} position={[4.4, 1.32, 0]} castShadow>
          <Plastic color={trim} rough={0.6} />
        </RoundedBox>
        <RoundedBox args={[0.36, 0.4, 3.0]} radius={0.1} position={[-4.42, 1.38, 0]} castShadow>
          <Plastic color={trim} rough={0.6} />
        </RoundedBox>
        {/* Rückleuchten */}
        {[-1, 1].map((sz) => (
          <mesh key={sz} position={[-4.43, 2.6, sz * 1.3]} rotation={[0, -Math.PI / 2, 0]}>
            <planeGeometry args={[0.24, 0.6]} />
            <meshStandardMaterial color="#FF2A2A" emissive="#FF1010" emissiveIntensity={1.6 * lights} toneMapped={false} />
          </mesh>
        ))}
        {/* Auspuff (zwei Endrohre) + Flamme */}
        {[-0.9, 0.9].map((z) => (
          <group key={z} position={[-4.5, 1.15, z]}>
            <mesh rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[0.14, 0.14, 0.4, 14]} />
              <Plastic color={T.chrome} rough={0.25} metal={0.9} />
            </mesh>
            {flame > 0.02 ? (
              <mesh position={[-0.45 - flame * 0.35, 0, 0]} rotation={[0, 0, Math.PI / 2]} scale={[1, 0.6 + flame * (0.9 + 0.3 * Math.sin(frame * 2.1 + z)), 1]}>
                <coneGeometry args={[0.16, 1.0, 12, 1, true]} />
                <meshBasicMaterial color="#FF8A2A" transparent opacity={0.85 * flame} blending={AdditiveBlending} depthWrite={false} toneMapped={false} />
              </mesh>
            ) : null}
          </group>
        ))}
        {/* Dreck auf der Karosserie (Schlamm/Staub) */}
        {dirt > 0
          ? [-1, 1].map((sz) => (
              <mesh key={sz} position={[0, 1.55, sz * 1.535]} rotation={[0, sz > 0 ? 0 : Math.PI, 0]}>
                <planeGeometry args={[8.2, 0.9]} />
                <meshStandardMaterial map={mudSplatTex()} transparent opacity={dirt} roughness={0.9} depthWrite={false} />
              </mesh>
            ))
          : null}
      </group>
    </group>
  );
};

const mudSplatTex = () =>
  canvasTex("mudSplat", 512, 64, (c) => {
    const r = seeded(91);
    for (let i = 0; i < 160; i++) {
      c.fillStyle = i % 3 ? "rgba(70,46,30,0.85)" : "rgba(110,76,48,0.8)";
      const x = r() * 512;
      const y = 64 - Math.pow(r(), 1.6) * 64;
      c.beginPath();
      c.ellipse(x, y, 3 + r() * 10, 2 + r() * 6, r() * 3, 0, Math.PI * 2);
      c.fill();
    }
  });

/** Kompressor-Riemen-Makro: Riemenscheiben + umlaufender Riemen mit Glanz (Kalt-Start / Montage). */
export const Supercharger: React.FC<{ readonly frame: number; readonly speed?: number; readonly color?: string; readonly label?: string }> = ({
  frame,
  speed = 0.5,
  color = T.orange,
  label,
}) => {
  const a = frame * speed;
  const pulleys: [number, number, number][] = [
    [-1.2, -0.6, 0.75],
    [1.1, 0.75, 0.45],
    [1.2, -1.0, 0.5],
  ];
  return (
    <group>
      {/* Kompressor-Gehäuse */}
      <RoundedBox args={[4.4, 1.6, 1.6]} radius={0.3} position={[0.2, 1.9, -0.6]} castShadow>
        <meshPhysicalMaterial color={color} roughness={0.3} metalness={0.6} clearcoat={0.6} />
      </RoundedBox>
      {Array.from({ length: 9 }, (_, i) => (
        <mesh key={i} position={[-1.6 + i * 0.42, 2.72, -0.6]}>
          <boxGeometry args={[0.12, 0.08, 1.5]} />
          <Plastic color="#2A2A2A" metal={0.6} rough={0.4} />
        </mesh>
      ))}
      {label ? <TextLabel text={label} width={2.4} height={0.5} position={[0.2, 1.9, 0.21]} color="#141414" bg={null} stroke={null} size={0.8} /> : null}
      {pulleys.map(([x, y, r], i) => (
        <group key={i} position={[x, y, 0.4]} rotation={[0, 0, a * (i === 0 ? 1 : 1 / (r / 0.75))]}>
          <mesh rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[r, r, 0.3, 32]} />
            <Plastic color={T.chrome} rough={0.2} metal={0.9} />
          </mesh>
          {Array.from({ length: 5 }, (_, k) => (
            <mesh key={k} position={[0, 0, 0.16]} rotation={[0, 0, (k / 5) * Math.PI * 2]}>
              <boxGeometry args={[r * 1.6, 0.08, 0.02]} />
              <meshBasicMaterial color="#3A3A3A" />
            </mesh>
          ))}
        </group>
      ))}
      {/* Riemen: Segmente zwischen den Scheiben + bewegte Glanzmarken */}
      {pulleys.map(([x, y], i) => {
        const [x2, y2] = pulleys[(i + 1) % 3];
        const len = Math.hypot(x2 - x, y2 - y);
        const ang = Math.atan2(y2 - y, x2 - x);
        return (
          <group key={i} position={[(x + x2) / 2, (y + y2) / 2, 0.42]} rotation={[0, 0, ang]}>
            <mesh>
              <boxGeometry args={[len, 0.1, 0.26]} />
              <Plastic color="#0D0D0D" rough={0.7} />
            </mesh>
            {Array.from({ length: 4 }, (_, k) => (
              <mesh key={k} position={[(((k / 4 + frame * 0.07) % 1) - 0.5) * len, 0.055, 0]}>
                <boxGeometry args={[0.18, 0.01, 0.2]} />
                <meshBasicMaterial color="#9CA3AD" />
              </mesh>
            ))}
          </group>
        );
      })}
    </group>
  );
};

/** Drehzahlmesser (Montage): Nadel schnellt hoch. */
export const Tacho: React.FC<{ readonly t: number }> = ({ t }) => {
  const ang = 2.2 - Math.min(1, t) * 3.9;
  return (
    <group>
      <mesh>
        <circleGeometry args={[1.6, 48]} />
        <meshStandardMaterial color="#0B0C10" roughness={0.4} />
      </mesh>
      <mesh position={[0, 0, 0.01]}>
        <ringGeometry args={[1.45, 1.55, 48, 1, -1.7, 3.9]} />
        <meshBasicMaterial color="#E9EDF2" />
      </mesh>
      <mesh position={[0, 0, 0.015]}>
        <ringGeometry args={[1.3, 1.55, 48, 1, -1.7, 0.8]} />
        <meshBasicMaterial color="#FF3B2E" toneMapped={false} />
      </mesh>
      {Array.from({ length: 9 }, (_, i) => {
        const a = 2.2 - (i / 8) * 3.9;
        return (
          <mesh key={i} position={[Math.cos(a) * 1.25, Math.sin(a) * 1.25, 0.02]} rotation={[0, 0, a]}>
            <planeGeometry args={[0.22, 0.05]} />
            <meshBasicMaterial color="#E9EDF2" />
          </mesh>
        );
      })}
      <group rotation={[0, 0, ang]} position={[0, 0, 0.03]}>
        <mesh position={[0.6, 0, 0]}>
          <planeGeometry args={[1.25, 0.07]} />
          <meshBasicMaterial color="#FF6A13" toneMapped={false} />
        </mesh>
      </group>
      <mesh position={[0, 0, 0.04]}>
        <circleGeometry args={[0.14, 20]} />
        <meshBasicMaterial color="#222" />
      </mesh>
    </group>
  );
};

/* ------------------------------------------------------------------ */
/* Figuren A und B (Klotz-Bauweise, erfunden)                          */
/* ------------------------------------------------------------------ */

export type DudeProps = {
  readonly who: "a" | "b";
  readonly frame: number;
  readonly position?: V3;
  readonly rotation?: V3;
  readonly talk?: number;
  readonly eyes?: "lid" | "dot" | "wide" | "happy" | "closed";
  readonly mouth?: "flat" | "smile" | "grin" | "o" | "smirk";
  /** Arme nach vorn (rad) [links im Bild, rechts im Bild] */
  readonly reach?: readonly [number, number];
  readonly spread?: readonly [number, number];
  /** Ellbogen-Beugung (rad) */
  readonly bend?: readonly [number, number];
  readonly look?: number;
  readonly nod?: number;
  readonly lean?: number;
  readonly hop?: number;
  readonly sway?: number;
  readonly squash?: number;
  readonly crouch?: number;
  readonly scale?: number;
  readonly seed?: number;
};

const Dread: React.FC<{ readonly p: V3; readonly len: number; readonly rot: V3; readonly color: string; readonly r?: number }> = ({ p, len, rot, color, r = 0.075 }) => (
  <group position={p} rotation={rot}>
    <mesh position={[0, -len / 2, 0]} castShadow>
      <capsuleGeometry args={[r, len, 4, 8]} />
      <Plastic color={color} rough={0.85} />
    </mesh>
  </group>
);

/** Funkeln (additive Sternchen, flackern je Frame) – für Iced-out-Schmuck. */
const Twinkle: React.FC<{ readonly frame: number; readonly pts: readonly V3[]; readonly size?: number; readonly seed?: number }> = ({ frame, pts, size = 0.09, seed = 1 }) => (
  <>
    {pts.map((pt, i) => {
      const k = Math.max(0, Math.sin(frame * 0.45 + i * 2.3 + seed * 1.7));
      const on = Math.pow(k, 6);
      if (on < 0.05) return null;
      return (
        <group key={i} position={pt}>
          {[0, Math.PI / 2].map((r) => (
            <mesh key={r} rotation={[0, 0, r + Math.PI / 4]}>
              <planeGeometry args={[size * 2.2 * on, size * 0.18]} />
              <meshBasicMaterial color="#FFFFFF" transparent opacity={0.95 * on} blending={AdditiveBlending} depthWrite={false} toneMapped={false} />
            </mesh>
          ))}
        </group>
      );
    })}
  </>
);

const ICE = <meshStandardMaterial color="#F4FAFF" emissive="#BFE6FF" emissiveIntensity={1.1} metalness={0.6} roughness={0.08} toneMapped={false} />;

/** Iced-out-Kette (Glieder als Steine im Bogen) mit großem Anhänger; `metal` = Fassung, `stone` = Mittelstein. */
const IcedChain: React.FC<{ readonly frame: number; readonly y: number; readonly w: number; readonly drop: number; readonly z: number; readonly metal: string; readonly stone: string; readonly n?: number; readonly swing?: number; readonly seed?: number; readonly big?: number }> = ({
  frame,
  y,
  w,
  drop,
  z,
  metal,
  stone,
  n = 17,
  swing = 0,
  seed = 1,
  big = 1,
}) => {
  const pts: V3[] = [];
  for (let k = 0; k < n; k++) {
    const u = k / (n - 1);
    const a = Math.PI * (1 + u);
    pts.push([Math.cos(a) * w + swing * Math.sin(u * Math.PI), y + Math.sin(a) * drop, z + Math.sin(u * Math.PI) * 0.06]);
  }
  const pend: V3 = [swing, y - drop - 0.2 * big, z + 0.09];
  return (
    <group>
      {pts.map((pt, k) => (
        <group key={k} position={pt}>
          <mesh>
            <sphereGeometry args={[0.045, 8, 6]} />
            <meshStandardMaterial color={metal} metalness={0.95} roughness={0.15} />
          </mesh>
          <mesh position={[0, 0, 0.035]}>
            <octahedronGeometry args={[0.03]} />
            {ICE}
          </mesh>
        </group>
      ))}
      {/* Anhänger: Medaillon mit Steinkranz und farbigem Mittelstein */}
      <group position={pend} scale={big} visible={big > 0}>
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.2, 0.2, 0.05, 28]} />
          <meshStandardMaterial color={metal} metalness={0.95} roughness={0.15} />
        </mesh>
        {Array.from({ length: 14 }, (_, k) => {
          const a = (k / 14) * Math.PI * 2;
          return (
            <mesh key={k} position={[Math.cos(a) * 0.16, Math.sin(a) * 0.16, 0.035]}>
              <octahedronGeometry args={[0.03]} />
              {ICE}
            </mesh>
          );
        })}
        <mesh position={[0, 0, 0.04]}>
          <octahedronGeometry args={[0.1]} />
          <meshStandardMaterial color={stone} emissive={stone} emissiveIntensity={0.6} metalness={0.4} roughness={0.05} toneMapped={false} />
        </mesh>
      </group>
      <Twinkle frame={frame} seed={seed} pts={big > 0 ? [pts[3], pts[8], pts[13 % n], [pend[0] + 0.12, pend[1] + 0.08, pend[2] + 0.06], [pend[0] - 0.1, pend[1] - 0.06, pend[2] + 0.06]] : [pts[5], pts[10]]} />
    </group>
  );
};

/** Grillz: Zahnreihe aus Metall mit Steinen (sichtbar bei offenem Mund/Grinsen). */
const Grillz: React.FC<{ readonly metal: string; readonly w: number; readonly y?: number; readonly frame: number }> = ({ metal, w, y = 0, frame }) => (
  <group position={[0, y, 0.004]}>
    {Array.from({ length: 6 }, (_, k) => (
      <group key={k} position={[(k - 2.5) * (w / 6), 0, 0]}>
        <mesh>
          <planeGeometry args={[w / 6 - 0.006, 0.05]} />
          <meshStandardMaterial color={metal} emissive={metal} emissiveIntensity={0.35} metalness={0.95} roughness={0.15} />
        </mesh>
        {k % 2 === 0 ? (
          <mesh position={[0, 0, 0.002]}>
            <circleGeometry args={[0.009, 6]} />
            <meshBasicMaterial color="#FFFFFF" toneMapped={false} />
          </mesh>
        ) : null}
      </group>
    ))}
    <Twinkle frame={frame} seed={7} size={0.05} pts={[[w * 0.3, 0.02, 0.01]]} />
  </group>
);

export const Dude: React.FC<DudeProps> = (p) => {
  const {
    who,
    frame,
    position = [0, 0, 0],
    rotation = [0, 0, 0],
    talk = 0,
    reach = [0.12, 0.12],
    spread = [0.1, 0.1],
    bend = [0.25, 0.25],
    look = 0,
    nod = 0,
    lean = 0,
    hop = 0,
    sway = 0,
    squash = 1,
    crouch = 0,
    scale = 1,
    seed = 1,
  } = p;
  const A = who === "a";
  const eyes = p.eyes ?? (A ? "lid" : "dot");
  const mouth = p.mouth ?? (A ? "flat" : "grin");
  const skin = A ? T.skinA : T.skinB;
  // A schlank und groß, B klein und stämmig
  const sx = A ? 0.92 : 1.16;
  const sy = A ? 1.06 : 0.86;
  const blink = blinkAt(frame, seed);
  const breathe = Math.sin(frame * 0.07 + seed) * 0.015;
  const w = 1 / Math.sqrt(squash);
  const mouthOpen = talk > 0.08 || mouth === "o";
  const z = 0.476;
  const eye = (x: number) => {
    if (eyes === "closed" || blink)
      return (
        <mesh position={[x, 0.06, z]}>
          <planeGeometry args={[0.17, 0.032]} />
          <meshBasicMaterial color={T.ink} />
        </mesh>
      );
    if (eyes === "happy")
      return (
        <mesh position={[x, 0.03, z]}>
          <torusGeometry args={[0.075, 0.022, 8, 16, Math.PI]} />
          <meshBasicMaterial color={T.ink} />
        </mesh>
      );
    const wide = eyes === "wide" ? 1.25 : 1;
    return (
      <group position={[x, 0.06, z]} scale={[wide, wide, 1]}>
        <mesh position={[0, 0, -0.002]}>
          <circleGeometry args={[0.11, 24]} />
          <meshBasicMaterial color="#FFFFFF" />
        </mesh>
        <mesh position={[look * 0.03, -0.01, 0]}>
          <circleGeometry args={[0.065, 24]} />
          <meshBasicMaterial color={T.ink} />
        </mesh>
        <mesh position={[0.022 + look * 0.03, 0.015, 0.002]}>
          <circleGeometry args={[0.02, 12]} />
          <meshBasicMaterial color="#FFFFFF" />
        </mesh>
        {eyes === "lid" ? (
          // halb geschlossenes Lid (gelangweilt)
          <group position={[0, 0.045, 0.004]}>
            <mesh>
              <planeGeometry args={[0.24, 0.12]} />
              <meshStandardMaterial color={skin} roughness={0.55} />
            </mesh>
            <mesh position={[0, -0.06, 0.001]}>
              <planeGeometry args={[0.24, 0.022]} />
              <meshBasicMaterial color={T.ink} />
            </mesh>
          </group>
        ) : null}
      </group>
    );
  };
  const head = (
    <group position={[0, 2.42, 0]} rotation={[nod, look * 0.5, 0]}>
      <RoundedBox args={[1.18, 1.0, 0.95]} radius={0.22} smoothness={3} castShadow>
        <Plastic color={skin} rough={0.55} />
      </RoundedBox>
      {eye(-0.25)}
      {eye(0.25)}
      {/* Brauen: A tief/gerade, B hochgezogen */}
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * 0.25, A ? 0.2 : 0.27, 0.478]} rotation={[0, 0, A ? s * 0.08 : -s * 0.2]}>
          <planeGeometry args={[0.2, 0.045]} />
          <meshBasicMaterial color="#1A120C" />
        </mesh>
      ))}
      {/* Mund */}
      {mouthOpen ? (
        <group position={[0, -0.24, z]}>
          <mesh scale={[1.15, mouth === "o" ? 1 : 0.45 + talk * 0.75, 1]}>
            <circleGeometry args={[0.085, 20]} />
            <meshBasicMaterial color="#2A1416" />
          </mesh>
          {/* Grillz: A Weißgold mit Steinen, B Gold */}
          <Grillz metal={A ? "#E3E8EE" : T.gold} w={0.17} y={0.028} frame={frame} />
        </group>
      ) : mouth === "flat" ? (
        <mesh position={[0, -0.23, z]}>
          <planeGeometry args={[0.2, 0.035]} />
          <meshBasicMaterial color="#2A1416" />
        </mesh>
      ) : mouth === "smirk" ? (
        <group>
          <mesh position={[0.03, -0.21, z]} rotation={[0, 0, Math.PI + 0.25]}>
            <torusGeometry args={[0.09, 0.02, 8, 16, Math.PI * 0.7]} />
            <meshBasicMaterial color="#2A1416" />
          </mesh>
          <group position={[0.06, -0.255, z]} rotation={[0, 0, 0.2]}>
            <Grillz metal={A ? "#E3E8EE" : T.gold} w={0.1} frame={frame} />
          </group>
        </group>
      ) : (
        <group position={[0, -0.2, z]}>
          <mesh rotation={[0, 0, Math.PI]} scale={[mouth === "grin" ? 1.4 : 1, 1, 1]}>
            <circleGeometry args={[0.11, 20, 0, Math.PI]} />
            <meshBasicMaterial color="#2A1416" />
          </mesh>
          <Grillz metal={A ? "#E3E8EE" : T.gold} w={0.26} y={-0.028} frame={frame} />
        </group>
      )}
      {A ? (
        <>
          {/* zwei kleine Gesichts-Tattoos unter dem linken Auge (Bild rechts) */}
          {[0, 1].map((k) => (
            <mesh key={k} position={[0.27 + k * 0.07, -0.08 - k * 0.04, 0.478]}>
              <circleGeometry args={[0.018, 10]} />
              <meshBasicMaterial color="#1B1010" />
            </mesh>
          ))}
          {/* Dreads: halb hochgebunden (Dutt oben), Rest fällt bis über die Schultern */}
          <RoundedBox args={[1.26, 0.28, 1.02]} radius={0.12} position={[0, 0.46, -0.02]}>
            <Plastic color={T.dreadA} rough={0.85} />
          </RoundedBox>
          <mesh position={[0, 0.78, -0.12]} castShadow>
            <sphereGeometry args={[0.28, 14, 12]} />
            <Plastic color={T.dreadA} rough={0.85} />
          </mesh>
          {Array.from({ length: 14 }, (_, i) => {
            const a = -Math.PI * 0.95 + (i / 13) * Math.PI * 0.9; // hinten + Seiten
            const x = Math.cos(a) * 0.6;
            const zz = Math.sin(a) * 0.48 - 0.05;
            const sw = Math.sin(frame * 0.08 + i) * 0.04 + sway * 0.3;
            return <Dread key={i} p={[x, 0.42, zz]} len={0.95 + (i % 3) * 0.12} rot={[zz < 0 ? 0.12 : 0, 0, x * 0.18 + sw]} color={T.dreadA} />;
          })}
        </>
      ) : (
        <>
          {/* kurze Dreads (Twists) rundum oben */}
          <RoundedBox args={[1.24, 0.22, 1.0]} radius={0.1} position={[0, 0.45, -0.02]}>
            <Plastic color={T.dreadB} rough={0.85} />
          </RoundedBox>
          {Array.from({ length: 20 }, (_, i) => {
            // kurze Twists gleichmäßig auf der Kopfoberseite (5 × 4 Raster), leicht nach außen geneigt
            const x = ((i % 5) - 2) * 0.24;
            const zz = (Math.floor(i / 5) - 1.5) * 0.24;
            const len = 0.16 + ((i * 7) % 5) * 0.025;
            return <Dread key={i} p={[x, 0.56, zz]} len={len} rot={[Math.PI - zz * 0.7, 0, -x * 0.7]} color={T.dreadB} r={0.075} />;
          })}
          {/* Diamant-Ohrstecker */}
          {[-1, 1].map((s) => (
            <mesh key={s} position={[s * 0.6, -0.05, 0.05]}>
              <octahedronGeometry args={[0.055]} />
              <meshStandardMaterial color="#FFFFFF" emissive="#CFEFFF" emissiveIntensity={1.4} metalness={0.3} roughness={0.05} toneMapped={false} />
            </mesh>
          ))}
        </>
      )}
    </group>
  );
  const arm = (s: -1 | 1, i: 0 | 1) => (
    <group key={s} position={[s * (A ? 0.72 : 0.68), 1.85, 0]} rotation={[-(reach[i] + Math.sin(frame * 0.05 + seed + i) * 0.02), 0, s * spread[i]]}>
      <RoundedBox args={[A ? 0.42 : 0.32, 0.5, A ? 0.44 : 0.34]} radius={0.14} position={[0, -0.22, 0]} castShadow>
        <Plastic color={A ? T.puffer : skin} rough={A ? 0.55 : 0.55} />
      </RoundedBox>
      <group position={[0, -0.45, 0]} rotation={[-bend[i], 0, 0]}>
        <RoundedBox args={[A ? 0.38 : 0.3, 0.46, A ? 0.4 : 0.32]} radius={0.13} position={[0, -0.2, 0]} castShadow>
          <Plastic color={A ? T.puffer : skin} rough={0.55} />
        </RoundedBox>
        <mesh position={[0, -0.48, 0]} castShadow>
          <sphereGeometry args={[0.17, 14, 10]} />
          <Plastic color={skin} rough={0.55} />
        </mesh>
        {i === 1 ? (
          <group position={[0, -0.38, 0]}>
            <mesh rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[A ? 0.2 : 0.16, 0.045, 8, 20]} />
              <meshStandardMaterial color={A ? "#E3E8EE" : T.gold} metalness={0.95} roughness={0.12} />
            </mesh>
            <mesh position={[0, 0, A ? 0.22 : 0.18]}>
              <boxGeometry args={[0.14, 0.14, 0.04]} />
              {ICE}
            </mesh>
            <Twinkle frame={frame} seed={9} size={0.07} pts={[[0.05, 0.05, A ? 0.25 : 0.21]]} />
          </group>
        ) : null}
      </group>
    </group>
  );
  const legLen = 0.72;
  const leg = (s: -1 | 1) => (
    <group key={s} position={[s * 0.26, 0.8, 0]} rotation={[-crouch * 1.1, 0, 0]}>
      <RoundedBox args={[0.36, legLen, 0.4]} radius={0.12} position={[0, -0.36, 0]} castShadow>
        <Plastic color={T.jeans} rough={0.8} />
      </RoundedBox>
      <group position={[0, -0.72, 0]} rotation={[crouch * 2.0, 0, 0]}>
        <RoundedBox args={[0.42, 0.2, 0.58]} radius={0.07} position={[0, 0, 0.06]} castShadow>
          <Plastic color={A ? "#E8E4DC" : "#C8102E"} rough={0.5} />
        </RoundedBox>
        <mesh position={[0, -0.09, 0.06]}>
          <boxGeometry args={[0.43, 0.04, 0.6]} />
          <Plastic color="#F5F5F5" rough={0.6} />
        </mesh>
      </group>
    </group>
  );
  const drop = crouch * 0.55;
  return (
    <group
      position={[position[0], position[1] + hop + breathe * 0.4 - drop, position[2]]}
      rotation={rotation}
      scale={[scale * sx * w, scale * sy * squash, scale * sx * w]}
    >
      <group rotation={[lean, 0, sway * 0.12]}>
        {A ? (
          <>
            {/* Pufferjacke: drei Wülste übereinander, grauer Hoodie-Kragen + Kapuze */}
            {[0, 1, 2].map((k) => (
              <RoundedBox key={k} args={[1.18, 0.42, 0.78]} radius={0.18} position={[0, 1.08 + k * 0.36, 0]} castShadow receiveShadow>
                <Plastic color={T.puffer} rough={0.38} />
              </RoundedBox>
            ))}
            <RoundedBox args={[0.9, 0.24, 0.7]} radius={0.1} position={[0, 1.95, -0.02]}>
              <Plastic color={T.hoodie} rough={0.9} />
            </RoundedBox>
            <RoundedBox args={[0.95, 0.5, 0.25]} radius={0.12} position={[0, 2.0, -0.42]}>
              <Plastic color={T.hoodie} rough={0.9} />
            </RoundedBox>
            <mesh position={[0, 1.42, 0.396]}>
              <planeGeometry args={[0.03, 1.0]} />
              <meshBasicMaterial color="#3A3D44" />
            </mesh>
            {/* Iced-out: kurze Tennis-Kette + lange Kette mit orangem Mittelstein */}
            <IcedChain frame={frame} y={1.95} w={0.34} drop={0.3} z={0.4} metal="#E3E8EE" stone="#FF7417" n={15} seed={2} big={0} />
            <IcedChain frame={frame} y={1.95} w={0.4} drop={0.6} z={0.42} metal="#E3E8EE" stone="#FF7417" n={19} seed={3} big={1.15} swing={Math.sin(frame * 0.07) * 0.02} />
          </>
        ) : (
          <>
            {/* weißes Tanktop über kräftigem Oberkörper */}
            <RoundedBox args={[1.12, 1.12, 0.74]} radius={0.2} position={[0, 1.45, 0]} castShadow receiveShadow>
              <Plastic color={T.white} rough={0.85} />
            </RoundedBox>
            {[-1, 1].map((s) => (
              <RoundedBox key={s} args={[0.26, 0.3, 0.6]} radius={0.1} position={[s * 0.48, 1.95, 0]}>
                <Plastic color={skin} rough={0.55} />
              </RoundedBox>
            ))}
            <mesh position={[0, 1.93, 0.3]} rotation={[-0.3, 0, 0]}>
              <circleGeometry args={[0.24, 20, Math.PI, Math.PI]} />
              <Plastic color={skin} rough={0.55} />
            </mesh>
            {/* Iced-out: dicke Gold-Kette mit Steinen + großes Medaillon mit schwarzem Mittelstein, schwingt beim Hüpfen */}
            <IcedChain frame={frame} y={1.98} w={0.36} drop={0.36} z={0.39} metal={T.gold} stone="#1B1B1F" n={15} seed={4} big={0} swing={Math.sin(frame * 0.2) * 0.03 * (1 + Math.abs(sway))} />
            <IcedChain frame={frame} y={1.98} w={0.42} drop={0.62} z={0.41} metal={T.gold} stone="#1B1B1F" n={19} seed={5} big={1.3} swing={Math.sin(frame * 0.2 + 0.5) * 0.05 * (1 + Math.abs(sway))} />
          </>
        )}
        {/* Gürtel/Jeansbund */}
        <mesh position={[0, 0.88, 0]}>
          <boxGeometry args={[A ? 1.0 : 1.1, 0.14, 0.66]} />
          <Plastic color={T.jeans} rough={0.8} />
        </mesh>
        {head}
        {arm(-1, 0)}
        {arm(1, 1)}
      </group>
      {leg(-1)}
      {leg(1)}
    </group>
  );
};

/* ------------------------------------------------------------------ */
/* Partikel                                                            */
/* ------------------------------------------------------------------ */

/** Wolke/Fontäne aus weichen Punkten: Start bei `origin`, fliegt in `dir` (+Streuung), Schwerkraft `g`. `t` = Frames seit Start. */
export const Spray: React.FC<{
  readonly t: number;
  readonly origin: V3;
  readonly dir: V3;
  readonly spread?: number;
  readonly count?: number;
  readonly color?: string;
  readonly size?: number;
  readonly g?: number;
  readonly life?: number;
  readonly seed?: number;
  readonly additive?: boolean;
  readonly opacity?: number;
  readonly drag?: number;
}> = ({ t, origin, dir, spread = 0.5, count = 160, color = T.dust, size = 0.35, g = 0.012, life = 50, seed = 5, additive = false, opacity = 0.7, drag = 0.97 }) => {
  const base = useMemo(() => {
    const r = seeded(seed);
    return Array.from({ length: count }, () => [r() - 0.5, r() - 0.5, r() - 0.5, r(), r()]);
  }, [count, seed]);
  const geo = useMemo(() => {
    const gg = new BufferGeometry();
    gg.setAttribute("position", new BufferAttribute(new Float32Array(count * 3), 3));
    return gg;
  }, [count]);
  const arr = (geo.getAttribute("position") as BufferAttribute).array as Float32Array;
  base.forEach((b, i) => {
    const born = b[3] * life * 0.5;
    const k = Math.max(0, t - born);
    const dist = (1 - Math.pow(drag, k)) / (1 - drag);
    const v: V3 = [dir[0] + b[0] * spread, dir[1] + b[1] * spread, dir[2] + b[2] * spread];
    arr[i * 3] = origin[0] + v[0] * dist * (0.6 + b[4] * 0.8);
    arr[i * 3 + 1] = Math.max(0.02, origin[1] + v[1] * dist * (0.6 + b[4] * 0.8) - g * k * k);
    arr[i * 3 + 2] = origin[2] + v[2] * dist * (0.6 + b[4] * 0.8);
    if (t < born) arr[i * 3 + 1] = -50;
  });
  (geo.getAttribute("position") as BufferAttribute).needsUpdate = true;
  const fade = Math.max(0, 1 - Math.max(0, t - life) / 40);
  if (t < 0 || fade <= 0) return null;
  return (
    <points geometry={geo}>
      <pointsMaterial
        map={softDot()}
        color={color}
        size={size}
        sizeAttenuation
        transparent
        opacity={opacity * fade}
        blending={additive ? AdditiveBlending : NormalBlending}
        depthWrite={false}
        toneMapped={false}
      />
    </points>
  );
};

/** Schwebender Staub/Sand/Glitzer (Hintergrund-Leben). */
export const Drift: React.FC<{ readonly frame: number; readonly center: V3; readonly size: V3; readonly color: string; readonly count?: number; readonly dot?: number; readonly opacity?: number; readonly speed?: V3; readonly seed?: number }> = ({
  frame,
  center,
  size,
  color,
  count = 140,
  dot = 0.12,
  opacity = 0.5,
  speed = [0.01, 0.002, 0],
  seed = 2,
}) => {
  const base = useMemo(() => {
    const r = seeded(seed);
    return Array.from({ length: count }, () => [r(), r(), r(), r()]);
  }, [count, seed]);
  const geo = useMemo(() => {
    const gg = new BufferGeometry();
    gg.setAttribute("position", new BufferAttribute(new Float32Array(count * 3), 3));
    return gg;
  }, [count]);
  const arr = (geo.getAttribute("position") as BufferAttribute).array as Float32Array;
  const wrap = (v: number) => v - Math.floor(v);
  base.forEach((b, i) => {
    arr[i * 3] = center[0] + (wrap(b[0] + (frame * speed[0] * (0.5 + b[3])) / size[0]) - 0.5) * size[0];
    arr[i * 3 + 1] = center[1] + (wrap(b[1] + (frame * speed[1]) / size[1] + Math.sin(frame * 0.03 + b[3] * 9) * 0.01) - 0.5) * size[1];
    arr[i * 3 + 2] = center[2] + (wrap(b[2] + (frame * speed[2]) / size[2]) - 0.5) * size[2];
  });
  (geo.getAttribute("position") as BufferAttribute).needsUpdate = true;
  return (
    <points geometry={geo}>
      <pointsMaterial map={softDot()} color={color} size={dot} sizeAttenuation transparent opacity={opacity} depthWrite={false} toneMapped={false} />
    </points>
  );
};

/* ------------------------------------------------------------------ */
/* Orte                                                                */
/* ------------------------------------------------------------------ */

/** Fülllicht von vorn (Kamera-Seite): Gesichter und Lack sichtbar trotz Gegenlicht (Kontaktabzug 1: Silhouetten). */
export const Fill: React.FC<{ readonly color?: string; readonly intensity?: number; readonly amb?: number }> = ({ color = "#FFE9D6", intensity = 1.7, amb = 0.35 }) => (
  <>
    <directionalLight position={[6, 9, 20]} color={color} intensity={intensity} />
    <ambientLight intensity={amb} />
  </>
);

/** Sonnenscheibe/Halo weit hinten (Gegenlicht, Car-Edit-Look). */
const SunDisc: React.FC<{ readonly at: V3; readonly r: number; readonly color: string; readonly glow?: string }> = ({ at, r, color, glow = color }) => (
  <group position={at}>
    <mesh>
      <circleGeometry args={[r, 40]} />
      <meshBasicMaterial color={color} toneMapped={false} fog={false} />
    </mesh>
    <mesh position={[0, 0, -0.1]}>
      <circleGeometry args={[r * 3.2, 40]} />
      <meshBasicMaterial map={softDot()} color={glow} transparent opacity={0.6} blending={AdditiveBlending} depthWrite={false} toneMapped={false} fog={false} />
    </mesh>
  </group>
);

/** Himmel als große Kuppel mit vertikalem Verlauf. */
const SkyDome: React.FC<{ readonly top: string; readonly mid: string; readonly low: string; readonly id: string }> = ({ top, mid, low, id }) => {
  const tex = canvasTex(`sky-${id}`, 4, 256, (c) => {
    const g = c.createLinearGradient(0, 0, 0, 256);
    g.addColorStop(0, top);
    g.addColorStop(0.55, mid);
    g.addColorStop(0.75, low);
    g.addColorStop(1, low);
    c.fillStyle = g;
    c.fillRect(0, 0, 4, 256);
  });
  return (
    <mesh>
      <sphereGeometry args={[160, 32, 16]} />
      <meshBasicMaterial map={tex} side={1} fog={false} depthWrite={false} toneMapped={false} />
    </mesh>
  );
};

/** Staubiger Feldweg bei tiefer Sonne: Fahrspuren, Zaunpfähle, ferne Hügel, Staub in der Luft. */
export const DirtSet: React.FC<{ readonly frame: number; readonly sunX?: number; readonly gold?: number }> = ({ frame, sunX = -30, gold = 1 }) => (
  <>
    <Fill />
    <Atmos bg="#E8A564" fog={[30, 140]} sky="#FFD3A0" ground="#6B4A2E" hemi={0.75} keyLight={{ pos: [-30, 18, -20], color: "#FFC27A", intensity: 2.4 * gold }} rim={{ pos: [-20, 8, -30], color: "#FFB060", intensity: 2.8 }} />
    <SkyDome id="dirt" top="#5C7FA8" mid="#F2B27A" low="#F7C58E" />
    <SunDisc at={[sunX, 10, -120]} r={6} color="#FFF1D0" glow="#FFB45C" />
    <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
      <planeGeometry args={[400, 400]} />
      <meshStandardMaterial map={groundTex("dirt", "#B98A58", ["#8E6640", "#D2A877", "#7A5634"], 1600, [30, 30])} roughness={0.95} />
    </mesh>
    {/* Fahrspuren */}
    {[-1.6, 1.6].map((z) => (
      <mesh key={z} position={[0, 0.01, z]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[400, 0.9]} />
        <meshStandardMaterial color="#8C6440" roughness={1} transparent opacity={0.6} />
      </mesh>
    ))}
    {/* Zaun */}
    {Array.from({ length: 24 }, (_, i) => (
      <mesh key={i} position={[-60 + i * 5, 0.8, -9]} castShadow>
        <boxGeometry args={[0.18, 1.6, 0.18]} />
        <Plastic color="#5A3E28" rough={0.9} />
      </mesh>
    ))}
    {[0.6, 1.2].map((y) => (
      <mesh key={y} position={[0, y, -9]}>
        <boxGeometry args={[120, 0.04, 0.04]} />
        <meshBasicMaterial color="#3A2A1C" />
      </mesh>
    ))}
    {/* Hügel */}
    {[
      [-40, -70, 22],
      [10, -85, 30],
      [55, -75, 20],
      [-80, -90, 28],
    ].map(([x, zz, r], i) => (
      <mesh key={i} position={[x, -r * 0.62, zz]} scale={[1.8, 1, 1]}>
        <sphereGeometry args={[r, 24, 12]} />
        <Plastic color={i % 2 ? "#B57A4E" : "#A86C44"} rough={1} />
      </mesh>
    ))}
    <Drift frame={frame} center={[0, 2, 0]} size={[30, 5, 16]} color="#FFD8A8" count={150} dot={0.1} opacity={0.45} speed={[0.02, 0.003, 0]} />
  </>
);

/** Schlammdurchfahrt unter grauem Himmel: nasser Boden, glänzende Pfützen, Schilf. */
export const MudSet: React.FC<{ readonly frame: number }> = ({ frame }) => (
  <>
    <Fill color="#EEF4F8" intensity={1.4} />
    <Atmos bg="#6F7F86" fog={[25, 110]} sky="#C6D3D8" ground="#3A2A1E" hemi={0.9} keyLight={{ pos: [15, 22, 12], color: "#E8F0F4", intensity: 1.9 }} rim={{ pos: [-12, 6, -18], color: "#9FD0E8", intensity: 2.2 }} />
    <SkyDome id="mud" top="#4E6470" mid="#9DB0B8" low="#B9C6CB" />
    <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
      <planeGeometry args={[400, 400]} />
      <meshStandardMaterial map={groundTex("mud", "#4B3222", ["#2E1E14", "#6A4830", "#3A281C"], 1800, [30, 30])} roughness={0.55} metalness={0.15} />
    </mesh>
    {[
      [-6, 2, 4],
      [4, -1.5, 3],
      [12, 1.5, 5],
      [-16, -2, 4],
    ].map(([x, zz, r], i) => (
      <mesh key={i} position={[x, 0.02, zz]} rotation={[-Math.PI / 2, 0, 0]} scale={[1.6, 1, 1]}>
        <circleGeometry args={[r, 28]} />
        <meshStandardMaterial color="#2C1D12" roughness={0.05} metalness={0.6} />
      </mesh>
    ))}
    {Array.from({ length: 40 }, (_, i) => {
      const r = seeded(i + 300);
      return (
        <mesh key={i} position={[-30 + r() * 60, 0.7, -8 - r() * 6]} rotation={[0, 0, (r() - 0.5) * 0.3 + Math.sin(frame * 0.05 + i) * 0.04]}>
          <boxGeometry args={[0.06, 1.4 + r(), 0.06]} />
          <Plastic color="#5E6B3A" rough={0.9} />
        </mesh>
      );
    })}
    {[-40, 0, 40].map((x, i) => (
      <mesh key={i} position={[x, 6, -60]} scale={[2.2, 1, 1]}>
        <sphereGeometry args={[12, 16, 10]} />
        <Plastic color="#2F3D33" rough={1} />
      </mesh>
    ))}
  </>
);

/** Strand mit Dünen im Abendlicht, Meer hinten, Sonne im Gegenlicht. */
export const BeachSet: React.FC<{ readonly frame: number; readonly jumpDune?: boolean }> = ({ frame, jumpDune = true }) => (
  <>
    <Fill color="#FFE4CC" />
    <Atmos bg="#F4A27A" fog={[35, 150]} sky="#FFE0C0" ground="#C9935E" hemi={0.85} keyLight={{ pos: [-25, 14, -30], color: "#FFD2A0", intensity: 2.6 }} rim={{ pos: [-15, 6, -40], color: "#FF9E6A", intensity: 3 }} />
    <SkyDome id="beach" top="#3F6FA8" mid="#F59A7A" low="#FFC79A" />
    <SunDisc at={[-25, 7, -130]} r={7} color="#FFF4DC" glow="#FF9A5A" />
    <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
      <planeGeometry args={[400, 400]} />
      <meshStandardMaterial map={groundTex("sand", "#E9C08A", ["#D8A86E", "#F6D9A8", "#C99A60"], 1500, [40, 40])} roughness={0.95} />
    </mesh>
    {/* Dünen */}
    {[
      ...(jumpDune ? [[0, 0, 0, 3.2, 9]] : []),
      [-14, 0, -6, 4.5, 12],
      [16, 0, -10, 5, 14],
      [-30, 0, -18, 6, 16],
    ].map(([x, , zz, h, r], i) => (
      <mesh key={i} position={[x, -r + h, zz]} scale={[1.6, 1, 1]} receiveShadow castShadow>
        <sphereGeometry args={[r, 32, 16]} />
        <meshStandardMaterial map={groundTex("sand", "#E9C08A", ["#D8A86E", "#F6D9A8", "#C99A60"], 1500, [40, 40])} roughness={0.95} />
      </mesh>
    ))}
    {/* Meer */}
    <mesh position={[0, 0.05, -70]} rotation={[-Math.PI / 2, 0, 0]}>
      <planeGeometry args={[400, 70]} />
      <meshStandardMaterial color="#2E8FA8" roughness={0.12} metalness={0.5} />
    </mesh>
    {Array.from({ length: 6 }, (_, i) => (
      <mesh key={i} position={[((i * 37 + frame * 0.2) % 120) - 60, 0.07, -40 - i * 4]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[14, 0.25]} />
        <meshBasicMaterial color="#FFF4E8" transparent opacity={0.6} />
      </mesh>
    ))}
    <Drift frame={frame} center={[0, 1.5, 0]} size={[30, 3, 16]} color="#FFE6C0" count={120} dot={0.08} opacity={0.5} speed={[0.03, 0, 0.004]} />
  </>
);

const windowTex = (key: string, warm: boolean) =>
  canvasTex(key, 128, 256, (c) => {
    c.fillStyle = "#11131C";
    c.fillRect(0, 0, 128, 256);
    const r = seeded(key.length * 7 + (warm ? 3 : 9));
    for (let y = 8; y < 256; y += 22)
      for (let x = 8; x < 128; x += 20) {
        const on = r() < 0.55;
        c.fillStyle = on ? (r() < 0.7 ? (warm ? "#FFC777" : "#9FD8FF") : "#FF9CDA") : "#1C2030";
        c.fillRect(x, y, 12, 14);
      }
  });

/** Stadt in der Dämmerung: nasse Straße, Hochhäuser mit Fenstern, Neon, Ampel. */
export const CitySet: React.FC<{ readonly frame: number; readonly signal?: "red" | "green" }> = ({ frame, signal = "red" }) => {
  const blds = useMemo(() => {
    const r = seeded(77);
    return Array.from({ length: 18 }, (_, i) => ({ x: -46 + i * 5.6 + r() * 1.5, zz: -14 - r() * 18, w: 4 + r() * 2.5, h: 10 + r() * 26, warm: r() < 0.5 }));
  }, []);
  return (
    <>
      <Fill color="#C9D6FF" intensity={1.3} amb={0.3} />
    <Atmos bg="#1B2140" fog={[28, 120]} sky="#5A5FA8" ground="#121420" hemi={0.55} keyLight={{ pos: [20, 14, 20], color: "#9AB6FF", intensity: 0.9 }} rim={{ pos: [-10, 5, -20], color: "#FF5FA8", intensity: 2.4 }} />
      <SkyDome id="city" top="#121735" mid="#3B3A78" low="#FF8C5A" />
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[400, 400]} />
        <meshStandardMaterial color="#1A1C24" roughness={0.18} metalness={0.55} />
      </mesh>
      {/* Fahrbahnmarkierung */}
      {Array.from({ length: 30 }, (_, i) => (
        <mesh key={i} position={[-60 + i * 4, 0.01, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[2, 0.14]} />
          <meshBasicMaterial color="#E8D27A" />
        </mesh>
      ))}
      {/* Gehweg */}
      <mesh position={[0, 0.12, -7]}>
        <boxGeometry args={[400, 0.24, 4]} />
        <Plastic color="#3A3D48" rough={0.8} />
      </mesh>
      {blds.map((b, i) => (
        <mesh key={i} position={[b.x, b.h / 2, b.zz]} castShadow>
          <boxGeometry args={[b.w, b.h, 4]} />
          <meshStandardMaterial map={windowTex(`win${i % 4}`, b.warm)} emissiveMap={windowTex(`win${i % 4}`, b.warm)} emissive="#FFFFFF" emissiveIntensity={0.9} roughness={0.6} />
        </mesh>
      ))}
      {/* Neon-Schilder (eigene Fantasie-Schriften) */}
      {[
        { t: "OPEN 24/7", x: -9, y: 5.5, c: "#FF4FA8" },
        { t: "TACOS", x: 7, y: 6.5, c: "#40E0FF" },
        { t: "CAR WASH", x: 19, y: 5, c: "#FFB13B" },
      ].map((n, i) => (
        <group key={i} position={[n.x, n.y, -9.7]}>
          <TextLabel text={n.t} width={4.2} height={1.0} color={n.c} bg={null} stroke={null} size={0.8} opacity={0.75 + 0.25 * Math.sin(frame * 0.3 + i * 2) ** 2} />
          <pointLight color={n.c} intensity={6} distance={9} decay={2} position={[0, 0, 1]} />
        </group>
      ))}
      {/* Ampel */}
      <group position={[6, 0, -4.6]}>
        <mesh position={[0, 2.6, 0]}>
          <cylinderGeometry args={[0.1, 0.1, 5.2, 10]} />
          <Plastic color="#22252D" />
        </mesh>
        <RoundedBox args={[0.7, 1.8, 0.5]} radius={0.1} position={[0, 5.6, 0.2]}>
          <Plastic color="#17191F" />
        </RoundedBox>
        {(["red", "amber", "green"] as const).map((c, k) => (
          <mesh key={c} position={[0, 6.1 - k * 0.52, 0.46]}>
            <circleGeometry args={[0.18, 16]} />
            <meshBasicMaterial color={c === signal ? (c === "red" ? "#FF2A2A" : "#2AFF7A") : "#2A2A2A"} toneMapped={false} />
          </mesh>
        ))}
      </group>
      {[-18, -2, 14, 30].map((x) => (
        <group key={x} position={[x, 0, -5.4]}>
          <mesh position={[0, 3, 0]}>
            <cylinderGeometry args={[0.08, 0.1, 6, 8]} />
            <Plastic color="#2A2D36" />
          </mesh>
          <mesh position={[0, 6.05, 0.3]}>
            <sphereGeometry args={[0.25, 12, 8]} />
            <meshBasicMaterial color="#FFD9A0" toneMapped={false} />
          </mesh>
          <pointLight color="#FFC27A" intensity={8} distance={11} decay={2} position={[0, 5.8, 0.6]} />
        </group>
      ))}
    </>
  );
};

/** Showroom: schwarzer Hochglanzboden, Drehteller, Spots, LED-Streifen. */
export const ShowroomSet: React.FC<{ readonly frame: number; readonly turn?: number; readonly children?: React.ReactNode; readonly tint?: string }> = ({
  frame,
  turn,
  children,
  tint = "#FF6A13",
}) => (
  <>
    <Fill color="#F2F5FF" intensity={1.5} amb={0.3} />
    <Atmos bg="#07080B" fog={[18, 60]} sky="#3A3F4A" ground="#05060A" hemi={0.35} keyLight={{ pos: [6, 14, 8], color: "#F2F5FF", intensity: 2.2 }} rim={{ pos: [-8, 6, -10], color: tint, intensity: 3.2 }} />
    <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
      <planeGeometry args={[200, 200]} />
      <meshStandardMaterial color="#0B0C10" roughness={0.12} metalness={0.7} />
    </mesh>
    {/* Drehteller */}
    <group rotation={[0, turn ?? frame * 0.006, 0]}>
      <mesh position={[0, 0.08, 0]} receiveShadow>
        <cylinderGeometry args={[6.4, 6.6, 0.16, 64]} />
        <meshStandardMaterial color="#1A1C22" roughness={0.25} metalness={0.6} />
      </mesh>
      <mesh position={[0, 0.17, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[6.2, 6.4, 64]} />
        <meshBasicMaterial color={tint} toneMapped={false} />
      </mesh>
      <group position={[0, 0.16, 0]}>{children}</group>
    </group>
    {/* Rückwand mit LED-Streifen */}
    <mesh position={[0, 6, -14]}>
      <planeGeometry args={[60, 14]} />
      <meshStandardMaterial color="#0E1015" roughness={0.7} />
    </mesh>
    {[2, 4.2, 6.4].map((y, i) => (
      <mesh key={y} position={[0, y, -13.9]}>
        <planeGeometry args={[60, 0.08]} />
        <meshBasicMaterial color={i === 1 ? tint : "#DDE6F5"} toneMapped={false} />
      </mesh>
    ))}
    {/* Spot-Kegel von oben */}
    {[-4, 4].map((x) => (
      <mesh key={x} position={[x, 7, 0]} rotation={[0, 0, x > 0 ? 0.25 : -0.25]}>
        <coneGeometry args={[3.6, 13, 32, 1, true]} />
        <meshBasicMaterial color="#DCE6FF" transparent opacity={0.06} blending={AdditiveBlending} depthWrite={false} side={2} />
      </mesh>
    ))}
    <Drift frame={frame} center={[0, 4, 0]} size={[16, 8, 12]} color="#DDE6FF" count={90} dot={0.05} opacity={0.5} speed={[0.004, 0.002, 0]} />
  </>
);

/** Bilderrahmen (Gag „frame it“): goldener Rahmen + Museums-Schild. */
export const PictureFrame: React.FC<{ readonly w: number; readonly h: number; readonly s?: number }> = ({ w, h, s = 1 }) => (
  <group scale={s}>
    {[
      [0, h / 2, w + 0.5, 0.5],
      [0, -h / 2, w + 0.5, 0.5],
      [-w / 2, 0, 0.5, h],
      [w / 2, 0, 0.5, h],
    ].map(([x, y, ww, hh], i) => (
      <RoundedBox key={i} args={[ww, hh, 0.35]} radius={0.08} position={[x, y, 0]} castShadow>
        <meshStandardMaterial color="#C9A044" metalness={0.85} roughness={0.25} />
      </RoundedBox>
    ))}
  </group>
);

/** Absperrkordel (Museum). */
export const Stanchion: React.FC<{ readonly x: number; readonly zz: number }> = ({ x, zz }) => (
  <group position={[x, 0, zz]}>
    <mesh position={[0, 0.55, 0]}>
      <cylinderGeometry args={[0.06, 0.06, 1.1, 10]} />
      <meshStandardMaterial color="#C9A044" metalness={0.9} roughness={0.2} />
    </mesh>
    <mesh position={[0, 0.03, 0]}>
      <cylinderGeometry args={[0.3, 0.3, 0.06, 16]} />
      <meshStandardMaterial color="#C9A044" metalness={0.9} roughness={0.2} />
    </mesh>
  </group>
);

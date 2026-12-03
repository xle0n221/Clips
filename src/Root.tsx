import { Composition, staticFile } from "remotion";
import { Kit2DTest, KIT2D_TEST_FRAMES } from "./Kit2DTest";
import {
  Animated3DVideo,
  animated3DSchema,
  calculateAnimated3DMetadata,
  FPS,
} from "./animated-3d/Animated3DVideo";
import {
  calculateEpisodeMetadata,
  Episode,
  episodeSchema,
  FPS as EPISODE_FPS,
} from "./episode/Episode";
import {
  OVERLAY_DEMO_FRAMES,
  OVERLAY_EDGE_FRAMES,
  OverlayDemo,
  OverlayEdgeCases,
} from "./episode/overlays/OverlayDemo";
import { getMediaMetadata } from "./phone-demo/helpers/get-media-metadata";
import { myCompSchema, Scene } from "./phone-demo/Scene";
import { ROME_TEST_FRAMES, RomeKitTest } from "./RomeKitTest";
import { CommonKitTest, COMMON_TEST_FRAMES } from "./CommonKitTest";
import { MotionKitTest, MOTION_TEST_FRAMES } from "./MotionKitTest";

// Jede <Composition> erscheint als Eintrag in der Seitenleiste von Remotion Studio.
// Docs: https://remotion.dev/docs  ·  https://remotion.dev/docs/three
export const RemotionRoot: React.FC = () => {
  return (
    <>
      {/* Erklärvideo-Episode: Daten aus public/episodes/<id>/ (erzeugt mit make_episode.py) */}
      <Composition
        id="SolarSystem"
        component={Episode}
        width={1080}
        height={1920}
        fps={EPISODE_FPS}
        durationInFrames={EPISODE_FPS * 90}
        schema={episodeSchema}
        defaultProps={{ episode: "solar-system" }}
        calculateMetadata={calculateEpisodeMetadata}
      />

      {/* Rom-Video „WORST JOB IN ROME“: gleiche Episode-Maschine, eigene Szenen (scenes/rome*.tsx) */}
      <Composition
        id="RomanEmpire"
        component={Episode}
        width={1080}
        height={1920}
        fps={EPISODE_FPS}
        durationInFrames={EPISODE_FPS * 90}
        schema={episodeSchema}
        defaultProps={{ episode: "roman-empire" }}
        calculateMetadata={calculateEpisodeMetadata}
      />

      {/* „Earth Without Humans“: 2D-Stil (kit2d), gleiche Episode-Maschine (scenes/earth*.tsx) */}
      <Composition
        id="EarthWithoutHumans"
        component={Episode}
        width={1080}
        height={1920}
        fps={EPISODE_FPS}
        durationInFrames={EPISODE_FPS * 90}
        schema={episodeSchema}
        defaultProps={{ episode: "earth-without-humans" }}
        calculateMetadata={calculateEpisodeMetadata}
      />

      {/* „Mike Tyson – hard life or his own fault?“: 2D-Paper-Cut (kit2d/boxing.tsx, scenes/tyson*.tsx) */}
      <Composition
        id="MikeTyson"
        component={Episode}
        width={1080}
        height={1920}
        fps={EPISODE_FPS}
        durationInFrames={EPISODE_FPS * 90}
        schema={episodeSchema}
        defaultProps={{ episode: "mike-tyson" }}
        calculateMetadata={calculateEpisodeMetadata}
      />

      {/* „The rise of the UFC“: 2D Fight-Poster/Paper-Cut (kit2d/fight.tsx, scenes/ufc*.tsx) */}
      <Composition
        id="Ufc"
        component={Episode}
        width={1080}
        height={1920}
        fps={EPISODE_FPS}
        durationInFrames={EPISODE_FPS * 90}
        schema={episodeSchema}
        defaultProps={{ episode: "ufc" }}
        calculateMetadata={calculateEpisodeMetadata}
      />

      {/* „How to become a Rolls-Royce driver in 1 minute“: 2D-Sticker/Paper-Cut (kit2d/luxury.tsx, scenes/rolls*.tsx) */}
      <Composition
        id="RollsRoyce"
        component={Episode}
        width={1080}
        height={1920}
        fps={EPISODE_FPS}
        durationInFrames={EPISODE_FPS * 90}
        schema={episodeSchema}
        defaultProps={{ episode: "rolls-royce" }}
        calculateMetadata={calculateEpisodeMetadata}
      />

      {/* „What Jensen Huang's affairs mean for NVIDIA“: 2D-Paper-Cut-Satire (scenes/huang*.tsx) */}
      <Composition
        id="JensenHuang"
        component={Episode}
        width={1080}
        height={1920}
        fps={EPISODE_FPS}
        durationInFrames={EPISODE_FPS * 90}
        schema={episodeSchema}
        defaultProps={{ episode: "jensen-huang" }}
        calculateMetadata={calculateEpisodeMetadata}
      />

      {/* „Who is Lucia from GTA 6?“: 2D-Comic/Paper-Cut als Akte (scenes/lucia*.tsx) */}
      <Composition
        id="LuciaGTA6"
        component={Episode}
        width={1080}
        height={1920}
        fps={EPISODE_FPS}
        durationInFrames={EPISODE_FPS * 90}
        schema={episodeSchema}
        defaultProps={{ episode: "lucia-gta6" }}
        calculateMetadata={calculateEpisodeMetadata}
      />

      {/* „Who is Jason from GTA 6?“: 2D-Akte an der Pinnwand mit echten Fotos (scenes/jason*.tsx) */}
      <Composition
        id="JasonGTA6"
        component={Episode}
        width={1080}
        height={1920}
        fps={EPISODE_FPS}
        durationInFrames={EPISODE_FPS * 90}
        schema={episodeSchema}
        defaultProps={{ episode: "jason-gta6" }}
        calculateMetadata={calculateEpisodeMetadata}
      />

      {/* „TRX vs Raptor R“ (KnowToon, 28.11.2026): 3D-Cartoon-Dialog, stilisierte Pickups ohne Logos (scenes/trx*.tsx) */}
      <Composition
        id="TrxRaptor"
        component={Episode}
        width={1080}
        height={1920}
        fps={EPISODE_FPS}
        durationInFrames={EPISODE_FPS * 70}
        schema={episodeSchema}
        defaultProps={{ episode: "trx-raptor" }}
        calculateMetadata={calculateEpisodeMetadata}
      />

      {/* „Could You Spend a Trillion Dollars?“ (KnowToon, 03.12.2026): 3D + HUD-Balken „SPENT“ (scenes/trillion*.tsx) */}
      <Composition
        id="Trillion"
        component={Episode}
        width={1080}
        height={1920}
        fps={EPISODE_FPS}
        durationInFrames={EPISODE_FPS * 70}
        schema={episodeSchema}
        defaultProps={{ episode: "trillion" }}
        calculateMetadata={calculateEpisodeMetadata}
      />

      {/* „In This City, You Pay With Time“ (KnowToon): Cinematic 3D, eigene Klotzfiguren (scenes/zeitwelt*.tsx) */}
      <Composition
        id="ZeitWelt"
        component={Episode}
        width={1080}
        height={1920}
        fps={EPISODE_FPS}
        durationInFrames={EPISODE_FPS * 90}
        schema={episodeSchema}
        defaultProps={{ episode: "zeit-welt" }}
        calculateMetadata={calculateEpisodeMetadata}
      />

      <Composition
        id="Bauarbeiter"
        component={Episode}
        width={1080}
        height={1920}
        fps={EPISODE_FPS}
        durationInFrames={EPISODE_FPS * 90}
        schema={episodeSchema}
        defaultProps={{ episode: "bauarbeiter" }}
        calculateMetadata={calculateEpisodeMetadata}
      />

      <Composition
        id="SonneVerschwindet"
        component={Episode}
        width={1080}
        height={1920}
        fps={EPISODE_FPS}
        durationInFrames={EPISODE_FPS * 110}
        schema={episodeSchema}
        defaultProps={{ episode: "sonne-verschwindet" }}
        calculateMetadata={calculateEpisodeMetadata}
      />

      {/* „In This City, Gravity Pulls Toward Marta“ (KnowToon): Cinematic 3D, Schüssel-Stadt (scenes/schwerkraft*.tsx) */}
      <Composition
        id="SchwerkraftStadt"
        component={Episode}
        width={1080}
        height={1920}
        fps={EPISODE_FPS}
        durationInFrames={EPISODE_FPS * 70}
        schema={episodeSchema}
        defaultProps={{ episode: "schwerkraft-stadt" }}
        calculateMetadata={calculateEpisodeMetadata}
      />

      {/* „In This City, the Gate Needs 1,000 Yeses“ (KnowToon): Cinematic 3D, Stadt Yesbury (scenes/tor*.tsx) */}
      <Composition
        id="TorStadt"
        component={Episode}
        width={1080}
        height={1920}
        fps={EPISODE_FPS}
        durationInFrames={EPISODE_FPS * 70}
        schema={episodeSchema}
        defaultProps={{ episode: "tor-stadt" }}
        calculateMetadata={calculateEpisodeMetadata}
      />

      {/* „In This City, One Yawn Puts Everyone to Sleep“ (KnowToon): 2D-Cartoon (scenes/gaehn*.tsx) */}
      <Composition
        id="GaehnStadt"
        component={Episode}
        width={1080}
        height={1920}
        fps={EPISODE_FPS}
        durationInFrames={EPISODE_FPS * 70}
        schema={episodeSchema}
        defaultProps={{ episode: "gaehn-stadt" }}
        calculateMetadata={calculateEpisodeMetadata}
      />

      {/* „In This City, Every Lie Makes You Shorter“ (KnowToon): 2D-Cartoon (scenes/luegen.tsx) */}
      <Composition
        id="LuegenStadt"
        component={Episode}
        width={1080}
        height={1920}
        fps={EPISODE_FPS}
        durationInFrames={EPISODE_FPS * 70}
        schema={episodeSchema}
        defaultProps={{ episode: "luegen-stadt" }}
        calculateMetadata={calculateEpisodeMetadata}
      />

      {/* „In This City, Your Last Search Is Read at Your Funeral“ (KnowToon, schwarzer Humor): 2D (scenes/suche.tsx) */}
      <Composition
        id="SucheStadt"
        component={Episode}
        width={1080}
        height={1920}
        fps={EPISODE_FPS}
        durationInFrames={EPISODE_FPS * 70}
        schema={episodeSchema}
        defaultProps={{ episode: "suche-stadt" }}
        calculateMetadata={calculateEpisodeMetadata}
      />

      {/* „What a Ghost Pepper Does Inside Your Body“ (KnowToon, Innenwelt-Cartoon 30 s): 2D (scenes/ghost.tsx) */}
      <Composition
        id="GhostPepper"
        component={Episode}
        width={1080}
        height={1920}
        fps={EPISODE_FPS}
        durationInFrames={EPISODE_FPS * 30}
        schema={episodeSchema}
        defaultProps={{ episode: "ghost-pepper" }}
        calculateMetadata={calculateEpisodeMetadata}
      />

      {/* „In This City, When Your Phone Dies, You Die“ (KnowToon, schwarzer Humor): 2D (scenes/akku.tsx) */}
      <Composition
        id="AkkuStadt"
        component={Episode}
        width={1080}
        height={1920}
        fps={EPISODE_FPS}
        durationInFrames={EPISODE_FPS * 70}
        schema={episodeSchema}
        defaultProps={{ episode: "akku-stadt" }}
        calculateMetadata={calculateEpisodeMetadata}
      />

      {/* „Apple Was Almost Dead. Its Enemy Paid the Rent.“ (KnowToon, wahre Geschichte, Roast-Humor): 2D (scenes/apple.tsx) */}
      <Composition
        id="AppleIpod"
        component={Episode}
        width={1080}
        height={1920}
        fps={EPISODE_FPS}
        durationInFrames={EPISODE_FPS * 70}
        schema={episodeSchema}
        defaultProps={{ episode: "apple-ipod" }}
        calculateMetadata={calculateEpisodeMetadata}
      />

      {/* „In This City, Every Time You Swear, Your Mom Appears“ (KnowToon, schwarzer Humor): 2D (scenes/fluch.tsx) */}
      <Composition
        id="FluchStadt"
        component={Episode}
        width={1080}
        height={1920}
        fps={EPISODE_FPS}
        durationInFrames={EPISODE_FPS * 70}
        schema={episodeSchema}
        defaultProps={{ episode: "fluch-stadt" }}
        calculateMetadata={calculateEpisodeMetadata}
      />

      {/* „In This City, 'We Should Hang Out Sometime' Is Legally Binding“ (KnowToon, schwarzer Humor): 2D (scenes/hangout.tsx) */}
      <Composition
        id="HangoutStadt"
        component={Episode}
        width={1080}
        height={1920}
        fps={EPISODE_FPS}
        durationInFrames={EPISODE_FPS * 70}
        schema={episodeSchema}
        defaultProps={{ episode: "hangout-stadt" }}
        calculateMetadata={calculateEpisodeMetadata}
      />

      {/* „In This City, on Black Friday, You Can Trade In Your Family“ (KnowToon, schwarzer Humor): 2D (scenes/tausch.tsx) */}
      <Composition
        id="TauschStadt"
        component={Episode}
        width={1080}
        height={1920}
        fps={EPISODE_FPS}
        durationInFrames={EPISODE_FPS * 70}
        schema={episodeSchema}
        defaultProps={{ episode: "tausch-stadt" }}
        calculateMetadata={calculateEpisodeMetadata}
      />

      {/* „In This City, If You Text "On My Way" From Bed, You Turn Into a Snail“ (KnowToon, schwarzer Humor): 2D (scenes/schnecke.tsx) */}
      <Composition
        id="SchneckenStadt"
        component={Episode}
        width={1080}
        height={1920}
        fps={EPISODE_FPS}
        durationInFrames={EPISODE_FPS * 70}
        schema={episodeSchema}
        defaultProps={{ episode: "schnecken-stadt" }}
        calculateMetadata={calculateEpisodeMetadata}
      />

      {/* „In This City, Every Minute You Doomscroll, You Shrink One Inch“ (KnowToon, schwarzer Humor): 2D (scenes/scroll.tsx) */}
      <Composition
        id="ScrollStadt"
        component={Episode}
        width={1080}
        height={1920}
        fps={EPISODE_FPS}
        durationInFrames={EPISODE_FPS * 70}
        schema={episodeSchema}
        defaultProps={{ episode: "scroll-stadt" }}
        calculateMetadata={calculateEpisodeMetadata}
      />

      {/* „In This City, If You Ghost Someone, You Turn Invisible“ (KnowToon, schwarzer Humor): 2D (scenes/ghosting.tsx) */}
      <Composition
        id="GhostStadt"
        component={Episode}
        width={1080}
        height={1920}
        fps={EPISODE_FPS}
        durationInFrames={EPISODE_FPS * 70}
        schema={episodeSchema}
        defaultProps={{ episode: "ghost-stadt" }}
        calculateMetadata={calculateEpisodeMetadata}
      />

      {/* „In This City, Every Time You Complain, You Age One Year“ (KnowToon, schwarzer Humor): 2D (scenes/meckern.tsx) */}
      <Composition
        id="MeckernStadt"
        component={Episode}
        width={1080}
        height={1920}
        fps={EPISODE_FPS}
        durationInFrames={EPISODE_FPS * 70}
        schema={episodeSchema}
        defaultProps={{ episode: "meckern-stadt" }}
        calculateMetadata={calculateEpisodeMetadata}
      />

      {/* „In This City, You Die When Your To-Do List Is Done“ (KnowToon, schwarzer Humor): 2D (scenes/todo.tsx) */}
      <Composition
        id="TodoStadt"
        component={Episode}
        width={1080}
        height={1920}
        fps={EPISODE_FPS}
        durationInFrames={EPISODE_FPS * 70}
        schema={episodeSchema}
        defaultProps={{ episode: "todo-stadt" }}
        calculateMetadata={calculateEpisodeMetadata}
      />

      {/* Prüf-Komposition des 2D-Bau-Kits (src/episode/kit2d/) */}
      <Composition
        id="Kit2DTest"
        component={Kit2DTest}
        width={1080}
        height={1920}
        fps={30}
        durationInFrames={KIT2D_TEST_FRAMES}
      />

      {/* Prüf-Komposition des Rom-Bau-Kits (src/episode/kit/rome.tsx) */}
      <Composition
        id="RomeKitTest"
        component={RomeKitTest}
        width={1080}
        height={1920}
        fps={30}
        durationInFrames={ROME_TEST_FRAMES}
      />

      {/* Prüf-Komposition der themenunabhängigen Bausteine (src/episode/kit/common.tsx) */}
      <Composition
        id="CommonKitTest"
        component={CommonKitTest}
        width={1080}
        height={1920}
        fps={30}
        durationInFrames={COMMON_TEST_FRAMES}
      />

      {/* Prüf-Komposition der Bewegungs-Bausteine (kit/motion.tsx, kit/transitions.tsx) */}
      <Composition
        id="MotionKitTest"
        component={MotionKitTest}
        width={1080}
        height={1920}
        fps={30}
        durationInFrames={MOTION_TEST_FRAMES}
      />

      {/* Overlays (HUD, Auswahlkarten, Pills, Akzentwörter) – Vorführung ohne Ton */}
      <Composition
        id="OverlayDemo"
        component={OverlayDemo}
        width={1080}
        height={1920}
        fps={30}
        durationInFrames={OVERLAY_DEMO_FRAMES}
      />
      {/* Randfälle der Overlays (lange Texte, 4 Karten, Pills am Rand, Balken 0/1) */}
      <Composition
        id="OverlayEdgeCases"
        component={OverlayEdgeCases}
        width={1080}
        height={1920}
        fps={30}
        durationInFrames={OVERLAY_EDGE_FRAMES}
      />

      {/* Eigene 3D-Szene im Hochformat (TikTok/Reels/Shorts) mit Audio + Captions */}
      <Composition
        id="Animated3D"
        component={Animated3DVideo}
        width={1080}
        height={1920}
        fps={FPS}
        durationInFrames={FPS * 10}
        schema={animated3DSchema}
        calculateMetadata={calculateAnimated3DMetadata}
        defaultProps={{
          title: "Clips 3D",
          accentColor: "#39E508",
          audioFile: "",
          captionsFile: "captions/demo.json",
        }}
      />

      {/* Original-Beispiel aus dem offiziellen Remotion-Three-Template:
          Video als Textur auf einem rotierenden 3D-Smartphone. */}
      <Composition
        id="PhoneDemo"
        component={Scene}
        fps={30}
        durationInFrames={300}
        width={1280}
        height={720}
        schema={myCompSchema}
        defaultProps={{
          deviceType: "phone",
          phoneColor: "rgb(110, 152, 191)" as const,
          baseScale: 1,
          mediaMetadata: null,
          videoSrc: null,
        }}
        calculateMetadata={async ({ props }) => {
          const videoSrc =
            props.deviceType === "phone"
              ? staticFile("phone.mp4")
              : staticFile("tablet.mp4");
          const mediaMetadata = await getMediaMetadata(videoSrc);
          return { props: { ...props, mediaMetadata, videoSrc } };
        }}
      />
    </>
  );
};

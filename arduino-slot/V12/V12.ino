// ==================================================
// VICE CITY SLOTS - V12
// Arduino Mega 2560 + 2x ST7735 (160x128, INITR_BLACKTAB)
//
// Neu in V12:
//  - SYMBOLE AUS DEM FLASH: Alle Symbole sind fertige Bilder in sprites.h
//    (erzeugt von werkzeuge/sprite_generator.cpp). Der Arduino kopiert sie
//    nur noch (memcpy_P) statt sie jedes Mal neu zu berechnen.
//  - KACHEL-RENDERER: Alles, was sich aendert, wird zuerst in einem
//    48x37-Puffer im RAM zusammengesetzt und dann in einem Stueck gesendet.
//    Dadurch flackert weder der Walzen- noch der Info-Bildschirm.
//  - ZEITBASIERTE WALZEN: Geschwindigkeit in Pixel pro Sekunde -> gleich
//    schnell und gleichmaessig, egal wie viele Walzen sich noch drehen.
//  - NEUES DASHBOARD im Vice-City-Look: Sonnenuntergangs-Kopfzeile,
//    Neon-Karten (Credits / Einsatz / Gewinn), Gewinntabelle mit
//    Mini-Symbolen, Auszahlung und Chance je Linie.
//  - REALISTISCHERE EFFEKTE:
//      WASTED : Bild verliert schrittweise die Farbe, dunkles Band,
//               grosse rote Schrift mit Kontur blendet ein.
//      JACKPOT: goldene Metall-Schrift mit wanderndem Glanz, Lauflichter
//               am Rand, Guthaben zaehlt hoch, Zeile in der Tabelle leuchtet.
// ==================================================

#include <Arduino.h>
#include <SPI.h>
#include <Adafruit_GFX.h>
#include <Adafruit_ST7735.h>
#include <Fonts/FreeSansBold9pt7b.h>
#include <Fonts/FreeSansBold12pt7b.h>
#include <Fonts/FreeSansBold18pt7b.h>
#include "sprites.h"

// RGB888 -> RGB565 zur Compile-Zeit
// Als Makro statt Funktion, damit die automatische Prototyp-Erzeugung
// der Arduino IDE nicht stoert.
#define rgb(r, g, b) ((uint16_t)(((((uint16_t)(r)) & 0xF8) << 8) | ((((uint16_t)(g)) & 0xFC) << 3) | (((uint16_t)(b)) >> 3)))

// ==================================================
// 1. HARDWARE
// ==================================================

namespace Hardware {
  constexpr uint8_t TFT1_CS = 10;
  constexpr uint8_t TFT1_RST = 8;
  constexpr uint8_t TFT2_CS = 7;
  constexpr uint8_t TFT2_RST = 6;
  constexpr uint8_t TFT_DC = 9;

  constexpr uint8_t BUTTON_PIN = 2;
  constexpr uint8_t MUENZ_SENSOR_PIN = 3;

  constexpr uint8_t SPI_PIN = 53;
  constexpr uint8_t RANDOM_PIN = A0;

  constexpr int16_t BREITE = 160;
  constexpr int16_t HOEHE = 128;

  constexpr uint8_t ROTATION = 1;
  constexpr uint32_t SERIAL_BAUD = 9600;

  constexpr uint8_t PRESSED = LOW;
}

// ==================================================
// 2. SPIELEINSTELLUNGEN
// ==================================================

namespace Spiel {
  constexpr long START_GUTHABEN = 100;
  constexpr int EINSATZ = 1;

  constexpr uint8_t ANZAHL_SYMBOLE = 5;
  constexpr uint8_t ANZAHL_WALZEN = 3;
  constexpr uint8_t SYMBOLE_PRO_WALZE = 3;

  constexpr uint8_t MAX_GEWINNLINIEN = 5;
  constexpr uint8_t ANZAHL_GEWINNLINIEN = 5;

  constexpr uint16_t ENTPRELLZEIT = 40;

  constexpr int BIG_WIN_AB = 50;
}

namespace Muenzsystem {
  constexpr int CREDIT_PRO_MUENZE = 1;
  constexpr unsigned long IMPULS_SPERRZEIT_US = 80000;
}

// ==================================================
// 3. ANIMATION (Zeiten in ms, Geschwindigkeiten in Pixel/Sekunde)
// ==================================================

namespace Animation {
  constexpr uint16_t TEMPO_SCHNELL = 600;
  constexpr uint16_t TEMPO_BREMSEN = 260;
  constexpr uint16_t BREMS_ZEIT = 250;
  constexpr uint16_t STOPP_ERSTE_WALZE = 650;
  constexpr uint16_t STOPP_ABSTAND = 300;
  constexpr uint8_t UEBERSCHWUNG = 6;
  constexpr uint16_t EINRAST_ZEIT = 50;
  constexpr uint16_t MAX_FRAME_ZEIT = 60;

  constexpr uint8_t GEWINN_BLINKS = 6;
  constexpr uint16_t GEWINN_TAKT = 110;
  constexpr uint8_t FUNKEN = 6;
  constexpr uint8_t BANNER_FRAMES = 24;
  constexpr uint16_t BANNER_TAKT = 40;

  constexpr uint8_t GRAU_STUFEN = 4;
  constexpr uint16_t GRAU_TAKT = 70;
  constexpr uint16_t WASTED_HALTEN = 900;
}

// ==================================================
// 4. FARBEN
// ==================================================

namespace Farben {
  constexpr uint16_t SCHWARZ = 0x0000;
  constexpr uint16_t WEISS = 0xFFFF;
  constexpr uint16_t ROSA = 0xF81F;
  constexpr uint16_t ORANGE = 0xFD20;
  constexpr uint16_t ROT = 0xF800;
  constexpr uint16_t GELB = 0xFFE0;
  constexpr uint16_t GRUEN = 0x07E0;

  constexpr uint16_t SYMBOL_RAHMEN = ROSA;
  constexpr uint16_t GEWINNLINIE = ROT;
  constexpr uint16_t GOLD_HELL = rgb(255, 215, 0);
  constexpr uint16_t GOLD_DUNKEL = rgb(90, 50, 0);
  constexpr uint16_t KONTUR = rgb(12, 0, 12);

  // Dashboard
  constexpr uint16_t DASH_HG = rgb(10, 6, 24);
  constexpr uint16_t KARTE_HG = rgb(24, 12, 46);
  constexpr uint16_t ZEILE_A = rgb(18, 10, 36);
  constexpr uint16_t ZEILE_B = rgb(28, 16, 54);
  constexpr uint16_t NEON_PINK = rgb(255, 40, 170);
  constexpr uint16_t NEON_CYAN = rgb(0, 230, 255);
  constexpr uint16_t NEON_GRUEN = rgb(80, 255, 120);
  constexpr uint16_t TEXT_GRAU = rgb(150, 140, 185);
  constexpr uint16_t SCHATTEN = rgb(40, 0, 40);
}

// ==================================================
// 5. SYMBOLE (Reihenfolge = Wertigkeit, 0 = niedrigster Wert)
// ==================================================

namespace Symbole {
  constexpr uint8_t PISTOLE = 0;
  constexpr uint8_t AUTO = 1;
  constexpr uint8_t STERN = 2;
  constexpr uint8_t DOLLAR = 3;
  constexpr uint8_t VI = 4;

  const char* const NAMEN[Spiel::ANZAHL_SYMBOLE] = {
    "PISTOLE", "AUTO", "STERN", "DOLLAR", "VI"
  };

  const uint16_t TEXTFARBEN[Spiel::ANZAHL_SYMBOLE] = {
    rgb(200, 200, 210), rgb(255, 70, 70), Farben::GELB, Farben::NEON_GRUEN, Farben::NEON_PINK
  };

  // Haeufigkeit in Prozent (Summe = 100)
  const uint8_t GEWICHTE[Spiel::ANZAHL_SYMBOLE] = {40, 30, 15, 10, 5};
}

// ==================================================
// 6. PRESETS (Auszahlung je Linie als Vielfaches des Einsatzes)
// RTP: Konservativ 91,475 % | Ausgewogen 95,35 % | Grosszuegig 99,00 %
// ==================================================

namespace PresetConfig {
  constexpr uint8_t ANZAHL = 3;
  constexpr uint8_t AKTIV = 2;

  struct Preset {
    const char* name;
    int auszahlung[Spiel::ANZAHL_SYMBOLE];
  };

  const Preset PRESETS[ANZAHL] = {
    {"Konservativ", {8, 11, 18, 36, 72}},
    {"Ausgewogen",  {8, 12, 20, 40, 80}},
    {"Grosszuegig", {8, 12, 24, 62, 88}}
  };
}

// ==================================================
// 7. LAYOUT
// ==================================================

namespace WalzenLayout {
  constexpr int X[3] = {28, 80, 132};
  constexpr int BOX_OFFSET_X = -24;
  constexpr int BOX_START_Y = 5;
  constexpr int BOX_BREITE = SPRITE_BREITE;
  constexpr int BOX_HOEHE = SPRITE_HOEHE;
  constexpr int BOX_RADIUS = 4;
  constexpr int ABSTAND_Y = 39;
}

// Banner liegt genau auf der mittleren Reihe
namespace Banner {
  constexpr int Y = WalzenLayout::BOX_START_Y + WalzenLayout::ABSTAND_Y;
  constexpr int HOEHE = WalzenLayout::BOX_HOEHE;
}

namespace Dash {
  constexpr int KOPF_HOEHE = 17;
  constexpr int KARTE_Y = 20;
  constexpr int KARTE_HOEHE = 26;

  constexpr int CREDITS_X = 2,  CREDITS_B = 54;
  constexpr int EINSATZ_X = 58, EINSATZ_B = 50;
  constexpr int GEWINN_X = 110, GEWINN_B = 48;

  constexpr int TABELLE_Y = 48;
  constexpr int ZEILE_HOEHE = 16;
  constexpr int ICON_X = 3;
  constexpr int NAME_X = 28;
  constexpr int WERT_RECHTS = 140;
  constexpr int CR_X = 143;
}

namespace GewinnlinienConfig {
  const uint8_t LINIEN[Spiel::MAX_GEWINNLINIEN][3] = {
    {1, 1, 1}, {0, 0, 0}, {2, 2, 2}, {0, 1, 2}, {2, 1, 0}
  };
  constexpr int X_LINKS = 4;
  constexpr int X_MITTE = 80;
  constexpr int X_RECHTS = 156;
  constexpr int SYMBOL_MITTEL_Y = 23;
  constexpr int SYMBOL_ABSTAND_Y = 39;
}

namespace Befehle {
  constexpr char START = 'S';
  constexpr char GUTHABEN = 'G';
  constexpr char HILFE = 'H';
  constexpr char NEUES_SPIEL = 'N';
}

// ==================================================
// 8. KACHEL: 48x37-Puffer mit verschiebbarem Ursprung.
// Man zeichnet in Bildschirm-Koordinaten; alles ausserhalb der Kachel
// wird automatisch abgeschnitten.
// ==================================================

class Kachel : public GFXcanvas16 {
public:
  // Die logische Breite/Hoehe wird sehr gross gesetzt, damit die
  // Adafruit-Textfunktionen Zeichen rechts von x = 48 nicht verwerfen.
  // Abgeschnitten wird stattdessen hier an der echten Puffergroesse.
  Kachel(uint16_t b, uint16_t h) : GFXcanvas16(b, h) {
    _width = 32000;
    _height = 32000;
    setTextWrap(false);
  }

  int16_t ox = 0;
  int16_t oy = 0;

  void ursprung(int16_t x, int16_t y) { ox = x; oy = y; }

  bool sichtbar(int16_t x, int16_t y, int16_t b, int16_t h) const {
    return x < ox + (int16_t)WIDTH && x + b > ox && y < oy + (int16_t)HEIGHT && y + h > oy;
  }

  void drawPixel(int16_t x, int16_t y, uint16_t c) override {
    x -= ox; y -= oy;
    if (x < 0 || y < 0 || x >= (int16_t)WIDTH || y >= (int16_t)HEIGHT) return;
    buffer[x + y * WIDTH] = c;
  }

  void drawFastHLine(int16_t x, int16_t y, int16_t b, uint16_t c) override {
    x -= ox; y -= oy;
    if (y < 0 || y >= (int16_t)HEIGHT) return;
    if (x < 0) { b += x; x = 0; }
    if (x + b > (int16_t)WIDTH) b = WIDTH - x;
    if (b > 0) drawFastRawHLine(x, y, b, c);
  }

  void drawFastVLine(int16_t x, int16_t y, int16_t h, uint16_t c) override {
    x -= ox; y -= oy;
    if (x < 0 || x >= (int16_t)WIDTH) return;
    if (y < 0) { h += y; y = 0; }
    if (y + h > (int16_t)HEIGHT) h = HEIGHT - y;
    if (h > 0) drawFastRawVLine(x, y, h, c);
  }
};

// ==================================================
// 9. GLOBALE VARIABLEN
// ==================================================

Adafruit_ST7735 tft(Hardware::TFT1_CS, Hardware::TFT_DC, Hardware::TFT1_RST);
Adafruit_ST7735 tftInfo(Hardware::TFT2_CS, Hardware::TFT_DC, Hardware::TFT2_RST);

// Einmalig beim Start angelegt: 3552 + 740 Byte
Kachel kachel(WalzenLayout::BOX_BREITE, WalzenLayout::BOX_HOEHE);
GFXcanvas1 maske(Hardware::BREITE, Banner::HOEHE);

long guthaben = Spiel::START_GUTHABEN;
long anzeigeGuthaben = Spiel::START_GUTHABEN;
int letzterGewinn = 0;

int auszahlung[Spiel::ANZAHL_SYMBOLE];
float aktuelleRTP = 0;

uint8_t walzen[Spiel::ANZAHL_WALZEN][Spiel::SYMBOLE_PRO_WALZE];

// Rollende Walze: Band [0] unsichtbar oben, [1..3] sichtbar
uint8_t band[Spiel::ANZAHL_WALZEN][Spiel::SYMBOLE_PRO_WALZE + 1];
bool walzeRollt[Spiel::ANZAHL_WALZEN] = {};
int8_t walzeVersatz[Spiel::ANZAHL_WALZEN] = {};

bool gewinnLinie[Spiel::MAX_GEWINNLINIEN] = {};
bool gewinnFeld[Spiel::ANZAHL_WALZEN][Spiel::SYMBOLE_PRO_WALZE] = {};
bool gewinnSymbol[Spiel::ANZAHL_SYMBOLE] = {};
int gesamtGewinn = 0;

// Zustand der Walzen-Szene (wird von feldRendern() ausgewertet)
enum TextStil : uint8_t { GOLD_STIL, ROT_STIL };

struct Szene {
  uint8_t grau = 0;                 // 0 = farbig ... 255 = grau
  bool linien = false;
  uint16_t gewinnRahmen = Farben::SYMBOL_RAHMEN;
  bool funken = false;
  uint8_t funkenSaat = 0;
  bool band = false;                // dunkles Band ueber der mittleren Reihe
  bool text = false;                // Text aus der Maske zeigen
  TextStil stil = GOLD_STIL;
  uint8_t helligkeit = 255;         // zum Einblenden
  int8_t glanz = -100;              // Maskenzeile des Glanzstreifens
  uint8_t titelOben = 0;            // Maskenzeilen des Titels
  uint8_t titelUnten = 0;
} szene;

bool spielLaeuft = false;
bool letzteTasterLesung = HIGH;
bool stabilerTasterZustand = HIGH;
unsigned long letzteEntprellZeit = 0;

volatile uint16_t muenzImpulse = 0;
volatile unsigned long letzterMuenzImpuls = 0;

char rtpText[12];

// ==================================================
// 10. HILFSFUNKTIONEN
// ==================================================

int feldX(uint8_t walze) { return WalzenLayout::X[walze] + WalzenLayout::BOX_OFFSET_X; }
int feldY(uint8_t reihe) { return WalzenLayout::BOX_START_Y + reihe * WalzenLayout::ABSTAND_Y; }

uint16_t mischFarbe(uint8_t r1, uint8_t g1, uint8_t b1,
                    uint8_t r2, uint8_t g2, uint8_t b2, uint8_t t) {
  uint8_t r = r1 + ((int32_t)(r2 - r1) * t) / 255;
  uint8_t g = g1 + ((int32_t)(g2 - g1) * t) / 255;
  uint8_t b = b1 + ((int32_t)(b2 - b1) * t) / 255;
  return rgb(r, g, b);
}

// Sonnenuntergang: Orange -> Pink -> Violett (t = 0..255)
uint16_t sonnenuntergang(uint8_t t) {
  if (t < 128) return mischFarbe(255, 150, 0, 255, 40, 150, t * 2);
  return mischFarbe(255, 40, 150, 110, 0, 190, (t - 128) * 2);
}

uint16_t dimmen(uint16_t c, uint8_t h) {
  uint8_t r = ((c >> 11) << 3), g = (((c >> 5) & 0x3F) << 2), b = ((c & 0x1F) << 3);
  return rgb((r * (uint16_t)h) >> 8, (g * (uint16_t)h) >> 8, (b * (uint16_t)h) >> 8);
}

// Kleiner Pseudo-Zufall mit fester Saat: gleiche Funken in allen Kacheln
uint8_t prng(uint16_t &zustand) {
  zustand = zustand * 109 + 89;
  return (uint8_t)(zustand >> 8);
}

void textBreite(Adafruit_GFX &g, const char* text, int16_t &x1, int16_t &y1, uint16_t &b, uint16_t &h) {
  g.getTextBounds(text, 0, 0, &x1, &y1, &b, &h);
}

// Text rechtsbuendig (Grundlinie y) im aktuellen Font
void textRechts(Adafruit_GFX &g, const char* text, int rechts, int y) {
  int16_t x1, y1; uint16_t b, h;
  textBreite(g, text, x1, y1, b, h);
  g.setCursor(rechts - (int)b - x1, y);
  g.print(text);
}

// ==================================================
// 11. KACHEL-FILTER (direkt im Puffer)
// ==================================================

// Richtung Graustufen mischen und leicht abdunkeln (a = 0..255)
void filterGrau(uint16_t* p, uint16_t n, uint8_t a) {
  uint8_t a7 = a >> 1;
  uint16_t dunkel = 256 - (a >> 2);

  for (uint16_t i = 0; i < n; i++) {
    uint16_t c = p[i];
    if (c == 0) continue;

    int16_t r = (c >> 11) << 3;
    int16_t g = ((c >> 5) & 0x3F) << 2;
    int16_t b = (c & 0x1F) << 3;
    int16_t l = (int16_t)(((uint16_t)r * 77u + (uint16_t)g * 150u + (uint16_t)b * 29u) >> 8);

    r += ((l - r) * a7) >> 7;
    g += ((l - g) * a7) >> 7;
    b += ((l - b) * a7) >> 7;

    p[i] = rgb(((uint16_t)r * dunkel) >> 8, ((uint16_t)g * dunkel) >> 8, ((uint16_t)b * dunkel) >> 8);
  }
}

// Zeilen im Bannerbereich auf ca. 25 % abdunkeln (mit leichtem Violett)
void filterBand(uint16_t* p, int kachelY) {
  for (int zeile = 0; zeile < WalzenLayout::BOX_HOEHE; zeile++) {
    int y = kachelY + zeile;
    if (y < Banner::Y || y >= Banner::Y + Banner::HOEHE) continue;

    uint16_t* z = p + zeile * WalzenLayout::BOX_BREITE;
    for (uint8_t x = 0; x < WalzenLayout::BOX_BREITE; x++) {
      uint16_t c = z[x];
      uint8_t r = (c >> 11) << 3, g = ((c >> 5) & 0x3F) << 2, b = (c & 0x1F) << 3;
      z[x] = rgb((r >> 2) + 6, g >> 2, (b >> 2) + 14);
    }
  }
}

// ==================================================
// 12. TEXTMASKE (Banner-Schrift mit Kontur, Verlauf und Glanz)
// ==================================================

void maskeBauen(const GFXfont* font1, const char* text1, const GFXfont* font2, const char* text2) {
  maske.fillScreen(0);
  maske.setTextWrap(false);

  int16_t x1, y1, x2 = 0, y2 = 0;
  uint16_t b1, h1, b2 = 0, h2 = 0;

  maske.setFont(font1);
  textBreite(maske, text1, x1, y1, b1, h1);
  if (text2) {
    maske.setFont(font2);
    textBreite(maske, text2, x2, y2, b2, h2);
  }

  const int abstand = text2 ? 3 : 0;
  int oben = (Banner::HOEHE - (int)h1 - (int)h2 - abstand) / 2;

  maske.setFont(font1);
  maske.setTextColor(1);
  maske.setCursor((Hardware::BREITE - (int)b1) / 2 - x1, oben - y1);
  maske.print(text1);

  szene.titelOben = oben;
  szene.titelUnten = oben + h1;

  if (text2) {
    int oben2 = oben + h1 + abstand;
    maske.setFont(font2);
    maske.setCursor((Hardware::BREITE - (int)b2) / 2 - x2, oben2 - y2);
    maske.print(text2);
  }
}

// Farbe einer Maskenzeile
uint16_t maskenFarbe(uint8_t zeile) {
  if (szene.stil == ROT_STIL) {
    uint8_t t = (uint8_t)((zeile - szene.titelOben) * 255 / max(1, szene.titelUnten - szene.titelOben));
    return dimmen(mischFarbe(240, 40, 30, 130, 0, 0, t), szene.helligkeit);
  }

  if (zeile >= szene.titelUnten) {
    return Farben::WEISS;      // Betrag unter dem Titel
  }

  // Glanzstreifen
  if (abs((int)zeile - szene.glanz) <= 1) {
    return rgb(255, 255, 235);
  }

  // Metallisches Gold: hell -> satt, dunkle Kante, satt -> dunkel
  uint8_t hoehe = max(1, szene.titelUnten - szene.titelOben);
  uint8_t t = (uint8_t)((zeile - szene.titelOben) * 255 / hoehe);
  if (t < 115) return mischFarbe(255, 245, 170, 255, 200, 20, t * 2);
  if (t < 140) return rgb(205, 120, 0);
  return mischFarbe(255, 190, 0, 160, 80, 0, (t - 140) * 2);
}

// Einen Durchgang der Maske zeichnen (dx/dy = Verschiebung, farbe 0 = Verlauf)
void maskeDurchgang(Adafruit_GFX &g, int dx, int dy, bool verlauf, uint16_t farbe,
                    int xVon, int xBis, int yVon, int yBis) {
  const uint8_t* m = maske.getBuffer();
  const uint8_t zeilenBytes = (Hardware::BREITE + 7) / 8;

  for (uint8_t zeile = 0; zeile < Banner::HOEHE; zeile++) {
    int y = Banner::Y + zeile + dy;
    if (y < yVon || y >= yBis) continue;

    uint16_t c = verlauf ? maskenFarbe(zeile) : farbe;
    const uint8_t* z = m + zeile * zeilenBytes;

    int lauf = -1;
    for (int x = max(0, xVon - dx); x <= min(Hardware::BREITE, xBis - dx); x++) {
      bool an = (x < Hardware::BREITE) && (z[x >> 3] & (0x80 >> (x & 7)));
      if (an && lauf < 0) lauf = x;
      if (!an && lauf >= 0) {
        g.drawFastHLine(lauf + dx, y, x - lauf, c);
        lauf = -1;
      }
    }
  }
}

void maskeZeichnen(Adafruit_GFX &g, bool nurFarbe, int xVon, int xBis, int yVon, int yBis) {
  if (!nurFarbe) {
    maskeDurchgang(g, 2, 2, false, Farben::SCHWARZ, xVon, xBis, yVon, yBis);
    const int8_t rand[4][2] = {{-1, 0}, {1, 0}, {0, -1}, {0, 1}};
    for (uint8_t i = 0; i < 4; i++) {
      maskeDurchgang(g, rand[i][0], rand[i][1], false, Farben::KONTUR, xVon, xBis, yVon, yBis);
    }
  }
  maskeDurchgang(g, 0, 0, true, 0, xVon, xBis, yVon, yBis);
}

// ==================================================
// 13. WALZEN-SZENE RENDERN (ein Feld = eine Kachel)
// ==================================================

void spriteKopieren(uint16_t* ziel, uint8_t symbol, int dy) {
  const uint8_t b = WalzenLayout::BOX_BREITE;
  for (int zeile = 0; zeile < WalzenLayout::BOX_HOEHE; zeile++) {
    int zz = zeile + dy;
    if (zz < 0 || zz >= WalzenLayout::BOX_HOEHE) continue;
    memcpy_P(ziel + zz * b, &SPRITE_GROSS[symbol][zeile * b], b * sizeof(uint16_t));
  }
}

void gewinnlinienZeichnen(Adafruit_GFX &g) {
  for (uint8_t i = 0; i < Spiel::ANZAHL_GEWINNLINIEN; i++) {
    if (!gewinnLinie[i]) continue;

    int y[3];
    for (uint8_t w = 0; w < 3; w++) {
      y[w] = GewinnlinienConfig::SYMBOL_MITTEL_Y
           + GewinnlinienConfig::LINIEN[i][w] * GewinnlinienConfig::SYMBOL_ABSTAND_Y;
    }
    for (int d = -1; d <= 1; d++) {
      g.drawLine(GewinnlinienConfig::X_LINKS, y[0] + d, GewinnlinienConfig::X_MITTE, y[1] + d, Farben::GEWINNLINIE);
      g.drawLine(GewinnlinienConfig::X_MITTE, y[1] + d, GewinnlinienConfig::X_RECHTS, y[2] + d, Farben::GEWINNLINIE);
    }
  }
}

void funkenZeichnen(Adafruit_GFX &g) {
  uint16_t z = 1234 + szene.funkenSaat * 77;
  for (uint8_t k = 0; k < Animation::FUNKEN * 3; k++) {
    uint8_t w = prng(z) % Spiel::ANZAHL_WALZEN;
    uint8_t r = prng(z) % Spiel::SYMBOLE_PRO_WALZE;
    int x = feldX(w) + 5 + prng(z) % (WalzenLayout::BOX_BREITE - 10);
    int y = feldY(r) + 5 + prng(z) % (WalzenLayout::BOX_HOEHE - 10);
    if (!gewinnFeld[w][r]) continue;

    uint16_t c = (k & 1) ? Farben::GOLD_HELL : Farben::WEISS;
    g.drawFastHLine(x - 2, y, 5, c);
    g.drawFastVLine(x, y - 2, 5, c);
    g.drawPixel(x, y, Farben::WEISS);
  }
}

void feldRendern(uint8_t w, uint8_t r) {
  const int fx = feldX(w), fy = feldY(r);
  uint16_t* p = kachel.getBuffer();
  kachel.ursprung(fx, fy);

  if (walzeRollt[w]) {
    int v = walzeVersatz[w];
    memset(p, 0, WalzenLayout::BOX_BREITE * WalzenLayout::BOX_HOEHE * sizeof(uint16_t));
    spriteKopieren(p, band[w][r + 1], v);
    if (v > 0) spriteKopieren(p, band[w][r], v - WalzenLayout::ABSTAND_Y);
  } else {
    spriteKopieren(p, walzen[w][r], 0);
  }

  bool gewinn = gewinnFeld[w][r] && !walzeRollt[w];
  uint16_t rahmen = gewinn ? szene.gewinnRahmen : Farben::SYMBOL_RAHMEN;
  kachel.drawRoundRect(fx, fy, WalzenLayout::BOX_BREITE, WalzenLayout::BOX_HOEHE, WalzenLayout::BOX_RADIUS, rahmen);
  if (gewinn && rahmen != Farben::SYMBOL_RAHMEN) {
    kachel.drawRoundRect(fx + 1, fy + 1, WalzenLayout::BOX_BREITE - 2, WalzenLayout::BOX_HOEHE - 2,
                         WalzenLayout::BOX_RADIUS - 1, rahmen);
  }

  if (szene.grau) filterGrau(p, WalzenLayout::BOX_BREITE * WalzenLayout::BOX_HOEHE, szene.grau);
  if (szene.linien) gewinnlinienZeichnen(kachel);
  if (szene.funken) funkenZeichnen(kachel);
  if (szene.band) filterBand(p, fy);
  if (szene.text) {
    maskeZeichnen(kachel, false, fx - 3, fx + WalzenLayout::BOX_BREITE + 3, fy, fy + WalzenLayout::BOX_HOEHE);
  }

  tft.drawRGBBitmap(fx, fy, p, WalzenLayout::BOX_BREITE, WalzenLayout::BOX_HOEHE);
}

void walzeRendern(uint8_t w) {
  for (uint8_t r = 0; r < Spiel::SYMBOLE_PRO_WALZE; r++) feldRendern(w, r);
}

void alleFelderRendern() {
  for (uint8_t w = 0; w < Spiel::ANZAHL_WALZEN; w++) walzeRendern(w);
}

void mittlereReiheRendern() {
  for (uint8_t w = 0; w < Spiel::ANZAHL_WALZEN; w++) feldRendern(w, 1);
}

// --- Zwischenraeume (schmale schwarze Spalten/Zeilen zwischen den Feldern) ---

void zwischenraeumeLoeschen() {
  int x = 0;
  for (uint8_t w = 0; w <= Spiel::ANZAHL_WALZEN; w++) {
    int ende = (w < Spiel::ANZAHL_WALZEN) ? feldX(w) : Hardware::BREITE;
    if (ende > x) tft.fillRect(x, 0, ende - x, Hardware::HOEHE, Farben::SCHWARZ);
    if (w < Spiel::ANZAHL_WALZEN) x = feldX(w) + WalzenLayout::BOX_BREITE;
  }
  int y = 0;
  for (uint8_t r = 0; r <= Spiel::SYMBOLE_PRO_WALZE; r++) {
    int ende = (r < Spiel::SYMBOLE_PRO_WALZE) ? feldY(r) : Hardware::HOEHE;
    if (ende > y) tft.fillRect(0, y, Hardware::BREITE, ende - y, Farben::SCHWARZ);
    if (r < Spiel::SYMBOLE_PRO_WALZE) y = feldY(r) + WalzenLayout::BOX_HOEHE;
  }
}

// Linien direkt zeichnen: in den Feldern sind sie schon (identische Pixel),
// sichtbar neu sind sie nur in den Zwischenraeumen.
void linienInZwischenraeumen() {
  gewinnlinienZeichnen(tft);
}

// Bannertext nur in den Zwischenspalten der mittleren Reihe
void bannerInZwischenraeumen(bool nurFarbe) {
  int x = 0;
  for (uint8_t w = 0; w <= Spiel::ANZAHL_WALZEN; w++) {
    int ende = (w < Spiel::ANZAHL_WALZEN) ? feldX(w) : Hardware::BREITE;
    if (ende > x) maskeZeichnen(tft, nurFarbe, x, ende, Banner::Y, Banner::Y + Banner::HOEHE);
    if (w < Spiel::ANZAHL_WALZEN) x = feldX(w) + WalzenLayout::BOX_BREITE;
  }
}

void bannerKanten(uint16_t farbe) {
  tft.drawFastHLine(0, Banner::Y - 1, Hardware::BREITE, farbe);
  tft.drawFastHLine(0, Banner::Y + Banner::HOEHE, Hardware::BREITE, farbe);
}

// Lauflichter im schwarzen Rand rund um die Walzen
void lauflichter(uint8_t phase, bool an) {
  uint8_t i = 0;
  auto lampe = [&](int x, int y) {
    uint16_t c = !an ? Farben::SCHWARZ : (((i + phase) % 3 == 0) ? Farben::GOLD_HELL : Farben::GOLD_DUNKEL);
    tft.fillRect(x, y, 3, 3, c);
    i++;
  };
  for (int x = 4; x <= 153; x += 10) lampe(x, 1);
  for (int y = 9; y <= 119; y += 10) lampe(157, y);
  for (int x = 153; x >= 4; x -= 10) lampe(x, 123);
  for (int y = 119; y >= 9; y -= 10) lampe(0, y);
}

// ==================================================
// 14. DASHBOARD (Display 2) - wird ueber Kacheln gezeichnet
// ==================================================

void karteZeichnen(Adafruit_GFX &g, int x, int b, const char* label, uint16_t neon,
                   const char* wert, uint16_t wertFarbe) {
  if (!kachel.sichtbar(x, Dash::KARTE_Y, b, Dash::KARTE_HOEHE)) return;

  g.fillRoundRect(x, Dash::KARTE_Y, b, Dash::KARTE_HOEHE, 4, Farben::KARTE_HG);
  g.drawRoundRect(x, Dash::KARTE_Y, b, Dash::KARTE_HOEHE, 4, neon);

  g.setFont(nullptr);
  g.setTextSize(1);
  // Beschriftung mittig (Standardschrift: 6 Pixel pro Zeichen)
  g.setTextColor(neon);
  g.setCursor(x + (b - 6 * (int)strlen(label) + 1) / 2, Dash::KARTE_Y + 3);
  g.print(label);

  g.setFont(&FreeSansBold9pt7b);
  g.setTextColor(Farben::SCHATTEN);
  g.setCursor(x + 5, Dash::KARTE_Y + 23);
  g.print(wert);
  g.setTextColor(wertFarbe);
  g.setCursor(x + 4, Dash::KARTE_Y + 22);
  g.print(wert);
  g.setFont(nullptr);
}

void miniSymbol(Adafruit_GFX &g, int x, int y, uint8_t symbol) {
  for (uint8_t yy = 0; yy < MINI_HOEHE; yy++) {
    for (uint8_t xx = 0; xx < MINI_BREITE; xx++) {
      uint16_t c = pgm_read_word(&SPRITE_MINI[symbol][yy * MINI_BREITE + xx]);
      if (c != MINI_TRANSPARENT) g.drawPixel(x + xx, y + yy, c);
    }
  }
}

void tabellenZeileZeichnen(Adafruit_GFX &g, uint8_t k) {
  uint8_t s = Spiel::ANZAHL_SYMBOLE - 1 - k;     // wertvollstes zuerst
  int y = Dash::TABELLE_Y + k * Dash::ZEILE_HOEHE;
  if (!kachel.sichtbar(0, y, Hardware::BREITE, Dash::ZEILE_HOEHE)) return;

  uint16_t hg = (k % 2) ? Farben::ZEILE_B : Farben::ZEILE_A;
  if (gewinnSymbol[s]) hg = rgb(90, 60, 0);
  g.fillRect(0, y, Hardware::BREITE, Dash::ZEILE_HOEHE, hg);
  if (gewinnSymbol[s]) g.drawRect(0, y, Hardware::BREITE, Dash::ZEILE_HOEHE, Farben::GOLD_HELL);

  miniSymbol(g, Dash::ICON_X, y + 1, s);

  g.setFont(nullptr);
  g.setTextSize(1);
  g.setTextColor(Symbole::TEXTFARBEN[s]);
  g.setCursor(Dash::NAME_X, y + 1);
  g.print(Symbole::NAMEN[s]);

  // Chance auf 3 gleiche je Linie: 1 : (100/Gewicht)^3
  long w = Symbole::GEWICHTE[s];
  long w3 = w * w * w;
  long kehrwert = (1000000L + w3 / 2) / w3;
  g.setTextColor(Farben::TEXT_GRAU);
  g.setCursor(Dash::NAME_X, y + 9);
  g.print(F("1:"));
  g.print(kehrwert);

  char wert[8];
  itoa(auszahlung[s], wert, 10);
  g.setFont(&FreeSansBold9pt7b);
  g.setTextColor(Farben::SCHATTEN);
  textRechts(g, wert, Dash::WERT_RECHTS + 1, y + 14);
  g.setTextColor(Farben::GOLD_HELL);
  textRechts(g, wert, Dash::WERT_RECHTS, y + 13);
  g.setFont(nullptr);

  g.setTextColor(Farben::TEXT_GRAU);
  g.setCursor(Dash::CR_X, y + 6);
  g.print(F("CR"));
}

void dashboardZeichnen(Adafruit_GFX &g) {
  g.fillScreen(Farben::DASH_HG);   // fuellt nur die Kachel

  // Kopfzeile: Sonnenuntergang
  if (kachel.sichtbar(0, 0, Hardware::BREITE, Dash::KOPF_HOEHE + 2)) {
    for (int y = 0; y < Dash::KOPF_HOEHE; y++) {
      g.drawFastHLine(0, y, Hardware::BREITE, sonnenuntergang(y * 255 / (Dash::KOPF_HOEHE - 1)));
    }
    g.drawFastHLine(0, Dash::KOPF_HOEHE, Hardware::BREITE, Farben::NEON_PINK);

    g.setFont(nullptr);
    g.setTextSize(1);
    g.setTextColor(Farben::SCHATTEN);
    g.setCursor(6, 6);  g.print(F("VICE CITY SLOTS"));
    g.setTextColor(Farben::WEISS);
    g.setCursor(5, 5);  g.print(F("VICE CITY SLOTS"));
    g.setCursor(6, 5);  g.print(F("VICE CITY SLOTS"));   // fett

    g.setTextColor(Farben::SCHATTEN);
    textRechts(g, rtpText, Hardware::BREITE - 3, 6);
    g.setTextColor(Farben::WEISS);
    textRechts(g, rtpText, Hardware::BREITE - 4, 5);
  }

  char text[12];

  ltoa(anzeigeGuthaben, text, 10);
  karteZeichnen(g, Dash::CREDITS_X, Dash::CREDITS_B, "CREDITS", Farben::NEON_CYAN, text, Farben::NEON_GRUEN);

  itoa(Spiel::EINSATZ * Spiel::ANZAHL_GEWINNLINIEN, text, 10);
  karteZeichnen(g, Dash::EINSATZ_X, Dash::EINSATZ_B, "EINSATZ", Farben::NEON_PINK, text, Farben::WEISS);

  if (letzterGewinn > 0) {
    text[0] = '+';
    itoa(letzterGewinn, text + 1, 10);
  } else {
    strcpy(text, "-");
  }
  karteZeichnen(g, Dash::GEWINN_X, Dash::GEWINN_B, "GEWINN", Farben::GOLD_HELL, text,
                letzterGewinn > 0 ? Farben::GOLD_HELL : Farben::TEXT_GRAU);

  if (kachel.sichtbar(0, Dash::TABELLE_Y - 1, Hardware::BREITE, 1)) {
    g.drawFastHLine(0, Dash::TABELLE_Y - 1, Hardware::BREITE, Farben::NEON_PINK);
  }
  for (uint8_t k = 0; k < Spiel::ANZAHL_SYMBOLE; k++) {
    tabellenZeileZeichnen(g, k);
  }
}

// Bereich des Dashboards kachelweise neu aufbauen und senden (flackerfrei).
// Breite muss >= 48 sein.
void dashboardBereich(int x, int y, int b, int h) {
  const int kb = WalzenLayout::BOX_BREITE, kh = WalzenLayout::BOX_HOEHE;

  for (int ty = y; ty < y + h; ty += kh) {
    int hoehe = min(kh, y + h - ty);
    for (int tx = x; ; tx += kb) {
      int kx = min(tx, x + b - kb);
      kachel.ursprung(kx, ty);
      dashboardZeichnen(kachel);
      tftInfo.drawRGBBitmap(kx, ty, kachel.getBuffer(), kb, hoehe);
      if (kx + kb >= x + b) break;
    }
  }
}

void dashboardKomplett() {
  dashboardBereich(0, 0, Hardware::BREITE, Hardware::HOEHE);
}

void dashboardCredits() {
  dashboardBereich(Dash::CREDITS_X, Dash::KARTE_Y, Dash::CREDITS_B, Dash::KARTE_HOEHE);
}

void dashboardGewinnKarte() {
  dashboardBereich(Dash::GEWINN_X - 1, Dash::KARTE_Y, Hardware::BREITE - Dash::GEWINN_X + 1, Dash::KARTE_HOEHE);
}

void dashboardTabelle() {
  dashboardBereich(0, Dash::TABELLE_Y, Hardware::BREITE, Spiel::ANZAHL_SYMBOLE * Dash::ZEILE_HOEHE);
}

// ==================================================
// 15. ZUFALL, PRESET, START
// ==================================================

uint8_t zufallsSymbol() {
  int zufall = random(0, 100);
  int summe = 0;
  for (uint8_t i = 0; i < Spiel::ANZAHL_SYMBOLE; i++) {
    summe += Symbole::GEWICHTE[i];
    if (zufall < summe) return i;
  }
  return 0;
}

void fehlerStopp(const __FlashStringHelper* text) {
  Serial.println(text);
  while (true) {}
}

void presetLaden() {
  if (PresetConfig::AKTIV >= PresetConfig::ANZAHL) fehlerStopp(F("FEHLER: Ungueltiges Preset!"));
  if (Spiel::ANZAHL_GEWINNLINIEN < 1 || Spiel::ANZAHL_GEWINNLINIEN > Spiel::MAX_GEWINNLINIEN) {
    fehlerStopp(F("FEHLER: Anzahl Gewinnlinien ungueltig!"));
  }

  int summe = 0;
  for (uint8_t i = 0; i < Spiel::ANZAHL_SYMBOLE; i++) {
    summe += Symbole::GEWICHTE[i];
    auszahlung[i] = PresetConfig::PRESETS[PresetConfig::AKTIV].auszahlung[i];
  }
  if (summe != 100) fehlerStopp(F("FEHLER: Gewichte muessen 100 ergeben!"));

  // RTP je Linie = Summe p^3 * Auszahlung
  float rtp = 0;
  for (uint8_t i = 0; i < Spiel::ANZAHL_SYMBOLE; i++) {
    float p = Symbole::GEWICHTE[i] / 100.0;
    rtp += p * p * p * auszahlung[i];
  }
  aktuelleRTP = rtp * 100.0;

  // "RTP 99.0%"
  strcpy(rtpText, "RTP ");
  dtostrf(aktuelleRTP, 1, 1, rtpText + 4);
  strcat(rtpText, "%");

  Serial.println();
  Serial.println(F("===== VICE CITY SLOTS ====="));
  Serial.print(F("Preset: "));
  Serial.println(PresetConfig::PRESETS[PresetConfig::AKTIV].name);
  Serial.print(F("RTP: "));
  Serial.print(aktuelleRTP, 4);
  Serial.println(F(" %"));
  for (uint8_t i = 0; i < Spiel::ANZAHL_SYMBOLE; i++) {
    Serial.print(Symbole::NAMEN[i]);
    Serial.print(F(": "));
    Serial.print(Symbole::GEWICHTE[i]);
    Serial.print(F("% | Auszahlung: "));
    Serial.print(auszahlung[i]);
    Serial.println('x');
  }
  Serial.println(F("==========================="));
}

void gewinnMarkierungLoeschen() {
  memset(gewinnLinie, 0, sizeof(gewinnLinie));
  memset(gewinnFeld, 0, sizeof(gewinnFeld));
  memset(gewinnSymbol, 0, sizeof(gewinnSymbol));
}

void szeneZuruecksetzen() {
  szene = Szene();
}

void startBildschirm() {
  for (uint8_t w = 0; w < Spiel::ANZAHL_WALZEN; w++) {
    for (uint8_t r = 0; r < Spiel::SYMBOLE_PRO_WALZE; r++) walzen[w][r] = zufallsSymbol();
  }
  gewinnMarkierungLoeschen();
  szeneZuruecksetzen();
  zwischenraeumeLoeschen();
  alleFelderRendern();
}

// ==================================================
// 16. EFFEKTE
// ==================================================

void gewinnEffekt(long guthabenVorher, bool jackpot) {
  // Dashboard: Gewinnkarte und leuchtende Tabellenzeilen
  letzterGewinn = gesamtGewinn;
  dashboardGewinnKarte();
  dashboardTabelle();

  // 1) Gewinnfelder pulsieren, Linien blinken, Funken spruehen
  szene.funken = true;
  for (uint8_t k = 0; k < Animation::GEWINN_BLINKS; k++) {
    szene.gewinnRahmen = (k % 2) ? Farben::ORANGE : Farben::GOLD_HELL;
    szene.linien = (k % 2 == 0);
    szene.funkenSaat = k;

    if (!szene.linien) zwischenraeumeLoeschen();
    alleFelderRendern();
    if (szene.linien) linienInZwischenraeumen();

    delay(Animation::GEWINN_TAKT);
  }
  szene.funken = false;

  // 2) Banner mit Gold-Schrift und wanderndem Glanz
  const char* titel = jackpot ? "JACKPOT!" : (gesamtGewinn >= Spiel::BIG_WIN_AB ? "BIG WIN" : "WIN");
  char betrag[12];
  betrag[0] = '+';
  ltoa(gesamtGewinn, betrag + 1, 10);
  strcat(betrag, " CR");

  maskeBauen(&FreeSansBold12pt7b, titel, &FreeSansBold9pt7b, betrag);
  szene.stil = GOLD_STIL;
  szene.band = true;
  szene.text = true;
  szene.linien = true;
  szene.gewinnRahmen = Farben::GOLD_HELL;
  bannerKanten(Farben::GOLD_HELL);

  const int glanzStart = (int)szene.titelOben - 6;
  const int glanzWeg = (int)(szene.titelUnten - szene.titelOben) + 12;

  for (uint8_t f = 0; f <= Animation::BANNER_FRAMES; f++) {
    szene.glanz = (int8_t)(glanzStart + (glanzWeg * (f % 12)) / 11);

    mittlereReiheRendern();
    bannerInZwischenraeumen(f > 0);
    if (jackpot || gesamtGewinn >= Spiel::BIG_WIN_AB) lauflichter(f, true);

    anzeigeGuthaben = guthabenVorher + ((long)gesamtGewinn * f) / Animation::BANNER_FRAMES;
    dashboardCredits();

    delay(Animation::BANNER_TAKT);
  }

  // 3) Endzustand: goldene Rahmen und Linien bleiben stehen
  szene.band = false;
  szene.text = false;
  szene.glanz = -100;
  zwischenraeumeLoeschen();
  alleFelderRendern();
  linienInZwischenraeumen();

  anzeigeGuthaben = guthaben;
  dashboardCredits();
}

void verlustEffekt() {
  szene.linien = false;
  zwischenraeumeLoeschen();

  // 1) Farbe weicht schrittweise
  for (uint8_t s = 1; s <= Animation::GRAU_STUFEN; s++) {
    szene.grau = (uint8_t)min(255, s * 256 / Animation::GRAU_STUFEN);
    alleFelderRendern();
    delay(Animation::GRAU_TAKT);
  }

  // 2) Dunkles Band + rote Schrift blendet ein
  maskeBauen(&FreeSansBold18pt7b, "WASTED", nullptr, nullptr);
  szene.stil = ROT_STIL;
  szene.band = true;
  szene.text = true;

  const uint8_t stufen[] = {70, 130, 190, 255};
  for (uint8_t i = 0; i < sizeof(stufen); i++) {
    szene.helligkeit = stufen[i];
    mittlereReiheRendern();
    bannerInZwischenraeumen(i > 0);
    delay(40);
  }

  delay(Animation::WASTED_HALTEN);

  // 3) Zurueck zu Farbe
  szeneZuruecksetzen();
  zwischenraeumeLoeschen();
  alleFelderRendern();
}

// ==================================================
// 17. WALZEN DREHEN (zeitbasiert, flackerfrei)
// ==================================================

void walzenDrehen() {
  enum : uint8_t { DREHT, LANDET, STEHT };
  uint8_t zustand[Spiel::ANZAHL_WALZEN];
  uint32_t weg[Spiel::ANZAHL_WALZEN];          // in 1/1000 Pixel
  unsigned long landeZeit[Spiel::ANZAHL_WALZEN] = {};

  gewinnMarkierungLoeschen();
  szeneZuruecksetzen();
  zwischenraeumeLoeschen();

  for (uint8_t w = 0; w < Spiel::ANZAHL_WALZEN; w++) {
    band[w][0] = zufallsSymbol();
    for (uint8_t r = 0; r < Spiel::SYMBOLE_PRO_WALZE; r++) band[w][r + 1] = walzen[w][r];
    zustand[w] = DREHT;
    weg[w] = 0;
    walzeVersatz[w] = 0;
    walzeRollt[w] = true;
  }

  const unsigned long start = millis();
  unsigned long letzte = start;
  bool fertig = false;

  while (!fertig) {
    unsigned long jetzt = millis();
    uint16_t dt = (uint16_t)min((unsigned long)Animation::MAX_FRAME_ZEIT, jetzt - letzte);
    letzte = jetzt;
    unsigned long t = jetzt - start;

    fertig = true;
    for (uint8_t w = 0; w < Spiel::ANZAHL_WALZEN; w++) {
      if (zustand[w] == STEHT) continue;
      fertig = false;

      unsigned long stopp = Animation::STOPP_ERSTE_WALZE + (unsigned long)w * Animation::STOPP_ABSTAND;

      if (zustand[w] == DREHT) {
        bool bremsen = t + Animation::BREMS_ZEIT >= stopp;
        weg[w] += (uint32_t)(bremsen ? Animation::TEMPO_BREMSEN : Animation::TEMPO_SCHNELL) * dt;

        bool geschoben = false;
        while (weg[w] >= (uint32_t)WalzenLayout::ABSTAND_Y * 1000) {
          for (uint8_t i = Spiel::SYMBOLE_PRO_WALZE; i > 0; i--) band[w][i] = band[w][i - 1];
          band[w][0] = zufallsSymbol();
          weg[w] -= (uint32_t)WalzenLayout::ABSTAND_Y * 1000;
          geschoben = true;
        }
        walzeVersatz[w] = (int8_t)(weg[w] / 1000);

        // Stopp nur direkt nach einem Schieben -> Ergebnis = band[1..3].
        // Der Zeitpunkt haengt nicht von den Symbolen ab -> RTP unveraendert.
        if (geschoben && t >= stopp) {
          zustand[w] = LANDET;
          walzeVersatz[w] = Animation::UEBERSCHWUNG;
          landeZeit[w] = jetzt;
        }
      } else if (jetzt - landeZeit[w] >= Animation::EINRAST_ZEIT) {
        zustand[w] = STEHT;
        walzeVersatz[w] = 0;
        walzeRollt[w] = false;
        for (uint8_t r = 0; r < Spiel::SYMBOLE_PRO_WALZE; r++) walzen[w][r] = band[w][r + 1];
      } else {
        continue;   // Ueberschwung steht schon auf dem Display
      }

      walzeRendern(w);
    }

    delay(0);
  }
}

// ==================================================
// 18. GEWINN PRUEFEN
// ==================================================

void gewinnPruefen() {
  gesamtGewinn = 0;
  bool jackpot = false;
  long guthabenVorher = guthaben;
  gewinnMarkierungLoeschen();

  Serial.println();
  Serial.println(F("========= ERGEBNIS ========="));
  for (uint8_t r = 0; r < Spiel::SYMBOLE_PRO_WALZE; r++) {
    Serial.print(F("[ "));
    for (uint8_t w = 0; w < Spiel::ANZAHL_WALZEN; w++) {
      Serial.print(Symbole::NAMEN[walzen[w][r]]);
      if (w < Spiel::ANZAHL_WALZEN - 1) Serial.print(F(" | "));
    }
    Serial.println(F(" ]"));
  }

  for (uint8_t i = 0; i < Spiel::ANZAHL_GEWINNLINIEN; i++) {
    const uint8_t* linie = GewinnlinienConfig::LINIEN[i];
    uint8_t s1 = walzen[0][linie[0]];
    uint8_t s2 = walzen[1][linie[1]];
    uint8_t s3 = walzen[2][linie[2]];

    if (s1 == s2 && s2 == s3) {
      gewinnLinie[i] = true;
      gewinnSymbol[s1] = true;
      for (uint8_t w = 0; w < Spiel::ANZAHL_WALZEN; w++) gewinnFeld[w][linie[w]] = true;
      if (s1 == Symbole::VI) jackpot = true;

      int gewinn = Spiel::EINSATZ * auszahlung[s1];
      gesamtGewinn += gewinn;

      Serial.print(F("GEWINN AUF LINIE "));
      Serial.print(i + 1);
      Serial.print(F(" ("));
      Serial.print(Symbole::NAMEN[s1]);
      Serial.print(F("): "));
      Serial.println(gewinn);
    }
  }

  if (gesamtGewinn > 0) {
    guthaben += gesamtGewinn;
    Serial.println(jackpot ? F("*** JACKPOT! ***") : F("*** GEWONNEN! ***"));
    Serial.print(F("Gesamtgewinn: "));
    Serial.println(gesamtGewinn);
    gewinnEffekt(guthabenVorher, jackpot);
  } else {
    Serial.println(F("Leider kein Gewinn!"));
    verlustEffekt();
  }

  Serial.print(F("Aktuelles Guthaben: "));
  Serial.println(guthaben);
  Serial.println(F("============================"));
}

// ==================================================
// 19. SPIEL STARTEN
// ==================================================

void spielStarten() {
  if (spielLaeuft) return;
  spielLaeuft = true;

  int gesamtEinsatz = Spiel::EINSATZ * Spiel::ANZAHL_GEWINNLINIEN;

  if (guthaben < gesamtEinsatz) {
    Serial.println(F("KEIN GUTHABEN MEHR!"));
    spielLaeuft = false;
    return;
  }

  guthaben -= gesamtEinsatz;
  anzeigeGuthaben = guthaben;

  // Alte Gewinnmarkierungen im Dashboard entfernen
  bool tabelleMarkiert = false;
  for (uint8_t i = 0; i < Spiel::ANZAHL_SYMBOLE; i++) tabelleMarkiert |= gewinnSymbol[i];
  gewinnMarkierungLoeschen();
  letzterGewinn = 0;

  dashboardCredits();
  dashboardGewinnKarte();
  if (tabelleMarkiert) dashboardTabelle();

  Serial.println();
  Serial.print(F("Spiel gestartet! Einsatz: "));
  Serial.println(gesamtEinsatz);

  walzenDrehen();
  gewinnPruefen();

  spielLaeuft = false;
}

// ==================================================
// 20. MUENZEN (Interrupt nur zaehlen, Auswertung im loop)
// ==================================================

void muenzImpulsErkannt() {
  unsigned long jetzt = micros();
  if (letzterMuenzImpuls == 0 || jetzt - letzterMuenzImpuls >= Muenzsystem::IMPULS_SPERRZEIT_US) {
    if (muenzImpulse < 65535) muenzImpulse++;
    letzterMuenzImpuls = jetzt;
  }
}

void muenzenVerarbeiten() {
  uint16_t anzahl;
  noInterrupts();
  anzahl = muenzImpulse;
  muenzImpulse = 0;
  interrupts();

  if (anzahl > 0) {
    long neu = (long)anzahl * Muenzsystem::CREDIT_PRO_MUENZE;
    guthaben += neu;
    anzeigeGuthaben = guthaben;

    Serial.print(F("Muenzeinwurf: +"));
    Serial.print(neu);
    Serial.print(F(" -> Guthaben "));
    Serial.println(guthaben);

    dashboardCredits();
  }
}

// ==================================================
// 21. TASTER UND KONSOLE
// ==================================================

void tasterPruefen() {
  bool lesung = digitalRead(Hardware::BUTTON_PIN);
  if (lesung != letzteTasterLesung) letzteEntprellZeit = millis();

  if (millis() - letzteEntprellZeit > Spiel::ENTPRELLZEIT && lesung != stabilerTasterZustand) {
    stabilerTasterZustand = lesung;
    if (stabilerTasterZustand == Hardware::PRESSED && !spielLaeuft) spielStarten();
  }
  letzteTasterLesung = lesung;
}

void hilfeAusgeben() {
  Serial.println(F("S = Spiel starten"));
  Serial.println(F("G = Guthaben anzeigen"));
  Serial.println(F("H = Hilfe"));
  Serial.println(F("N = Neues Spiel"));
}

void konsolenBefehl(char eingabe) {
  switch (toupper(eingabe)) {
    case Befehle::START:
      spielStarten();
      break;
    case Befehle::GUTHABEN:
      Serial.print(F("Guthaben: "));
      Serial.println(guthaben);
      break;
    case Befehle::HILFE:
      hilfeAusgeben();
      break;
    case Befehle::NEUES_SPIEL:
      guthaben = Spiel::START_GUTHABEN;
      anzeigeGuthaben = guthaben;
      letzterGewinn = 0;
      Serial.println(F("Neues Spiel gestartet!"));
      startBildschirm();
      dashboardKomplett();
      break;
    case '\n': case '\r': case ' ':
      break;
    default:
      Serial.println(F("Unbekannter Befehl."));
      break;
  }
}

// ==================================================
// 22. SETUP UND LOOP
// ==================================================

void setup() {
  Serial.begin(Hardware::SERIAL_BAUD);

  pinMode(Hardware::SPI_PIN, OUTPUT);
  pinMode(Hardware::TFT1_CS, OUTPUT);
  pinMode(Hardware::TFT2_CS, OUTPUT);
  digitalWrite(Hardware::TFT1_CS, HIGH);
  digitalWrite(Hardware::TFT2_CS, HIGH);

  pinMode(Hardware::BUTTON_PIN, INPUT_PULLUP);
  pinMode(Hardware::MUENZ_SENSOR_PIN, INPUT_PULLUP);
  attachInterrupt(digitalPinToInterrupt(Hardware::MUENZ_SENSOR_PIN), muenzImpulsErkannt, FALLING);

  if (kachel.getBuffer() == nullptr || maske.getBuffer() == nullptr) {
    fehlerStopp(F("FEHLER: Zu wenig RAM fuer die Bildpuffer!"));
  }

  tft.initR(INITR_BLACKTAB);
  tft.setRotation(Hardware::ROTATION);
  tftInfo.initR(INITR_BLACKTAB);
  tftInfo.setRotation(Hardware::ROTATION);
  tft.fillScreen(Farben::SCHWARZ);

  randomSeed(analogRead(Hardware::RANDOM_PIN));

  presetLaden();
  startBildschirm();
  dashboardKomplett();

  Serial.println(F("Startknopf druecken oder Muenze einwerfen."));
  hilfeAusgeben();
}

void loop() {
  tasterPruefen();
  muenzenVerarbeiten();

  if (Serial.available() > 0) {
    konsolenBefehl(Serial.read());
  }
}

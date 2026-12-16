// ==================================================
// VICE CITY SLOTS - V11
// Arduino Mega 2560 + 2x ST7735 (160x128, INITR_BLACKTAB)
//
// Neu in V11:
//  - FLACKERFREI: Jedes Symbolfeld wird zuerst unsichtbar in einen
//    Puffer im RAM gezeichnet (GFXcanvas16, 48x37) und danach in einem
//    Stueck zum Display geschickt. Kein fillScreen() mehr im Spielablauf.
//    Das Infodisplay wird nur einmal aufgebaut; danach werden nur noch
//    die Zahlen mit Hintergrundfarbe ueberschrieben.
//  - Echte Walzen-Rollanimation mit Abbremsen und Nachfedern beim Stopp
//  - Neues, realistischeres Auto: flacher Mittelmotor-Sportwagen im
//    Vice-City-Stil (Schattierung, Lufteinlass, Felgen mit Speichen)
//  - Effekte: Gewinn  -> goldene pulsierende Rahmen, blinkende Linien,
//                         Funkeln, Banner WIN / BIG WIN / JACKPOT mit
//                         Farbverlauf, Guthaben zaehlt hoch
//             Verlust -> Walzen werden grau, Banner "WASTED"
//  - Texte fuer Serial im Flash (F()-Makro) -> spart RAM
// ==================================================

#include <Arduino.h>
#include <SPI.h>
#include <Adafruit_GFX.h>
#include <Adafruit_ST7735.h>
#include <math.h>

// RGB888 -> RGB565 zur Compile-Zeit
constexpr uint16_t rgb(uint8_t r, uint8_t g, uint8_t b) {
  return (uint16_t)(((r & 0xF8) << 8) | ((g & 0xFC) << 3) | (b >> 3));
}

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

  constexpr int16_t DISPLAY_WIDTH = 160;
  constexpr int16_t DISPLAY_HEIGHT = 128;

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

  // Ab diesem Gesamtgewinn erscheint "BIG WIN"
  constexpr int BIG_WIN_AB = 50;
}

// ==================================================
// 3. MUENZSYSTEM
// ==================================================

namespace Muenzsystem {
  constexpr int CREDIT_PRO_MUENZE = 1;
  constexpr unsigned long IMPULS_SPERRZEIT_US = 80000;
}

// ==================================================
// 4. ANIMATION UND EFFEKTE
// ==================================================

namespace Animation {
  // Walzen: Pixel pro Frame (schnell / kurz vor dem Stopp)
  constexpr uint8_t SCHRITT_SCHNELL = 13;
  constexpr uint8_t SCHRITT_LANGSAM = 7;
  constexpr uint8_t BREMS_FRAMES = 4;

  // Frame, ab dem Walze 1/2/3 anhalten darf
  constexpr uint8_t STOPP_BASIS = 10;
  constexpr uint8_t STOPP_ABSTAND = 6;

  // Nachfedern beim Einrasten (Pixel)
  constexpr uint8_t UEBERSCHWUNG = 6;

  constexpr uint16_t FRAME_DELAY = 0;
  constexpr uint16_t EINRAST_DELAY = 40;

  // Gewinn
  constexpr uint8_t GEWINN_BLINKS = 6;
  constexpr uint16_t GEWINN_TAKT = 120;
  constexpr uint8_t FUNKEN_PRO_TAKT = 5;
  constexpr uint8_t BANNER_FRAMES = 16;
  constexpr uint16_t BANNER_TAKT = 70;

  // Verlust
  constexpr uint16_t VERLUST_ANZEIGE = 700;
}

// ==================================================
// 5. FARBEN (RGB565)
// ==================================================

namespace Farben {
  constexpr uint16_t HINTERGRUND = ST77XX_BLACK;
  constexpr uint16_t SCHWARZ = ST77XX_BLACK;
  constexpr uint16_t WEISS = ST77XX_WHITE;

  constexpr uint16_t ROT = ST77XX_RED;
  constexpr uint16_t GELB = ST77XX_YELLOW;
  constexpr uint16_t GRUEN = ST77XX_GREEN;
  constexpr uint16_t CYAN = ST77XX_CYAN;

  constexpr uint16_t ORANGE = 0xFD20;
  constexpr uint16_t ROSA = 0xF81F;

  constexpr uint16_t HELLGRAU = rgb(192, 192, 192);
  constexpr uint16_t MITTELGRAU = rgb(123, 125, 123);
  constexpr uint16_t DUNKELGRAU = rgb(57, 60, 57);
  constexpr uint16_t SCHATTEN_BODEN = rgb(205, 205, 210);

  // Auto
  constexpr uint16_t LACK = rgb(225, 10, 20);
  constexpr uint16_t LACK_HELL = rgb(255, 120, 120);
  constexpr uint16_t LACK_DUNKEL = rgb(140, 0, 8);
  constexpr uint16_t SCHEIBE = rgb(35, 40, 55);
  constexpr uint16_t SCHEIBE_GLANZ = rgb(140, 160, 190);
  constexpr uint16_t REIFEN = rgb(20, 20, 20);
  constexpr uint16_t RADKASTEN = rgb(45, 0, 0);
  constexpr uint16_t FELGE = rgb(205, 205, 210);
  constexpr uint16_t SCHEINWERFER = rgb(255, 250, 200);
  constexpr uint16_t RUECKLICHT = rgb(255, 60, 40);

  // Stern / Dollar / VI
  constexpr uint16_t GOLD = rgb(224, 160, 0);
  constexpr uint16_t STERN_RAND = rgb(96, 48, 0);
  constexpr uint16_t GELDGRUEN = rgb(0, 204, 0);
  constexpr uint16_t GELDDUNKEL = rgb(0, 96, 0);
  constexpr uint16_t NACHT = rgb(16, 0, 48);

  // Effekte
  constexpr uint16_t GOLD_HELL = rgb(255, 215, 0);
  constexpr uint16_t WASTED_ROT = rgb(190, 0, 0);

  constexpr uint16_t TITEL = GELB;
  constexpr uint16_t NORMAL = WEISS;
  constexpr uint16_t GUTHABEN = GRUEN;
  constexpr uint16_t PRESET = CYAN;
  constexpr uint16_t RTP = GRUEN;
  constexpr uint16_t HAUSVORTEIL = ROT;

  constexpr uint16_t SYMBOL_HINTERGRUND = WEISS;
  constexpr uint16_t SYMBOL_RAHMEN = ROSA;
  constexpr uint16_t GEWINNLINIE = ROT;
}

// ==================================================
// 6. SYMBOLE (Reihenfolge = Wertigkeit, 0 = niedrigster Wert)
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

  // Textfarben auf dem schwarzen Infodisplay
  const uint16_t TEXTFARBEN[Spiel::ANZAHL_SYMBOLE] = {
    Farben::HELLGRAU, Farben::ROT, Farben::GELB, Farben::GRUEN, Farben::ROSA
  };

  // Feldhintergrund: VI bekommt einen Nachthimmel
  const uint16_t FELDFARBEN[Spiel::ANZAHL_SYMBOLE] = {
    Farben::SYMBOL_HINTERGRUND, Farben::SYMBOL_HINTERGRUND,
    Farben::SYMBOL_HINTERGRUND, Farben::SYMBOL_HINTERGRUND,
    Farben::NACHT
  };

  // Haeufigkeit in Prozent (Summe = 100). Seltener = wertvoller.
  const uint8_t GEWICHTE[Spiel::ANZAHL_SYMBOLE] = {40, 30, 15, 10, 5};
}

// ==================================================
// 7. PRESETS (Auszahlung je Gewinnlinie als Vielfaches des Einsatzes)
// Reihenfolge: PISTOLE, AUTO, STERN, DOLLAR, VI
// RTP: Konservativ 91,475 % | Ausgewogen 95,35 % | Grosszuegig 99,00 %
// ==================================================

namespace PresetConfig {
  constexpr uint8_t KONSERVATIV = 0;
  constexpr uint8_t AUSGEWOGEN = 1;
  constexpr uint8_t GROSSZUEGIG = 2;

  constexpr uint8_t ANZAHL = 3;
  constexpr uint8_t AKTIV = GROSSZUEGIG;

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
// 8. WALZEN-LAYOUT
// ==================================================

namespace WalzenLayout {
  constexpr int X[3] = {28, 80, 132};

  constexpr int BOX_OFFSET_X = -24;
  constexpr int BOX_START_Y = 5;

  constexpr int BOX_BREITE = 48;
  constexpr int BOX_HOEHE = 37;
  constexpr int BOX_RADIUS = 4;

  constexpr int ABSTAND_Y = 39;
  constexpr int SYMBOL_OFFSET_Y = 18;
  constexpr int SYMBOL_MITTE_X = BOX_BREITE / 2;
}

// ==================================================
// 9. INFORMATIONSDISPLAY-LAYOUT
// ==================================================

namespace InfoLayout {
  constexpr int TITEL_Y = 3;
  constexpr int TITEL_GROESSE = 1;

  constexpr int LINIE_X = 3;
  constexpr int LINIE_Y_OBEN = 14;
  constexpr int LINIE_Y_UNTEN = 71;
  constexpr int LINIE_BREITE = 154;

  constexpr int LABEL_X = 5;
  constexpr int WERT_X = 105;
  constexpr int PRESET_X = 65;
  constexpr uint8_t WERT_ZEICHEN = 8;

  constexpr int GUTHABEN_Y = 19;
  constexpr int EINSATZ_Y = 29;
  constexpr int PRESET_Y = 39;
  constexpr int RTP_Y = 49;
  constexpr int HAUSVORTEIL_Y = 59;

  constexpr int AUSZAHLUNGEN_Y = 76;
  constexpr int AUSZAHLUNGEN_START_Y = 87;
  constexpr int AUSZAHLUNGEN_ABSTAND = 8;

  constexpr uint8_t TEXTGROESSE = 1;
}

// ==================================================
// 10. GEWINNLINIEN
// ==================================================

namespace GewinnlinienConfig {
  const uint8_t LINIEN[Spiel::MAX_GEWINNLINIEN][3] = {
    {1, 1, 1},
    {0, 0, 0},
    {2, 2, 2},
    {0, 1, 2},
    {2, 1, 0}
  };

  constexpr int X_LINKS = 4;
  constexpr int X_MITTE = 80;
  constexpr int X_RECHTS = 156;

  constexpr int SYMBOL_MITTEL_Y = 23;
  constexpr int SYMBOL_ABSTAND_Y = 39;
}

// ==================================================
// 11. SERIELLE BEFEHLE
// ==================================================

namespace Befehle {
  constexpr char START = 'S';
  constexpr char GUTHABEN = 'G';
  constexpr char HILFE = 'H';
  constexpr char NEUES_SPIEL = 'N';
}

// ==================================================
// 12. GLOBALE VARIABLEN
// ==================================================

Adafruit_ST7735 tft(Hardware::TFT1_CS, Hardware::TFT_DC, Hardware::TFT1_RST);
Adafruit_ST7735 tftInfo(Hardware::TFT2_CS, Hardware::TFT_DC, Hardware::TFT2_RST);

// Offscreen-Puffer fuer ein Symbolfeld: 48 x 37 x 2 Byte = 3552 Byte RAM.
// Wird einmal beim Start angelegt und nie freigegeben (keine Fragmentierung).
GFXcanvas16 feld(WalzenLayout::BOX_BREITE, WalzenLayout::BOX_HOEHE);

long guthaben = Spiel::START_GUTHABEN;

int auszahlung[Spiel::ANZAHL_SYMBOLE];

float aktuelleRTP = 0;

uint8_t walzen[Spiel::ANZAHL_WALZEN][Spiel::SYMBOLE_PRO_WALZE] = {
  {0, 1, 2},
  {1, 2, 3},
  {2, 3, 4}
};

// Walzenband waehrend der Drehung: [0] unsichtbar oben, [1..3] sichtbar
uint8_t band[Spiel::ANZAHL_WALZEN][Spiel::SYMBOLE_PRO_WALZE + 1];

bool gewinnLinie[Spiel::MAX_GEWINNLINIEN] = {};
bool gewinnFeld[Spiel::ANZAHL_WALZEN][Spiel::SYMBOLE_PRO_WALZE] = {};

int gesamtGewinn = 0;

bool spielLaeuft = false;

bool letzteTasterLesung = HIGH;
bool stabilerTasterZustand = HIGH;

unsigned long letzteEntprellZeit = 0;

volatile uint16_t muenzImpulse = 0;
volatile unsigned long letzterMuenzImpuls = 0;

int16_t sternX[10];
int16_t sternY[10];

// ==================================================
// 13. HILFSFUNKTIONEN
// ==================================================

void textZentriert(
  Adafruit_GFX &display,
  const char* text,
  int y,
  uint16_t farbe,
  uint8_t groesse
) {
  display.setTextSize(groesse);
  display.setTextColor(farbe);

  int16_t x1, y1;
  uint16_t tw, th;

  display.getTextBounds(text, 0, 0, &x1, &y1, &tw, &th);
  display.setCursor((Hardware::DISPLAY_WIDTH - (int16_t)tw) / 2, y);
  display.print(text);
}

// Linearer Farbverlauf zwischen zwei RGB-Farben (t = 0..255)
uint16_t mischFarbe(
  uint8_t r1, uint8_t g1, uint8_t b1,
  uint8_t r2, uint8_t g2, uint8_t b2,
  uint8_t t
) {
  uint8_t r = r1 + ((int32_t)(r2 - r1) * t) / 255;
  uint8_t g = g1 + ((int32_t)(g2 - g1) * t) / 255;
  uint8_t b = b1 + ((int32_t)(b2 - b1) * t) / 255;
  return rgb(r, g, b);
}

// Sonnenuntergang: Orange -> Pink -> Violett (t = 0..255)
uint16_t sonnenuntergang(uint8_t t) {
  if (t < 128) {
    return mischFarbe(255, 170, 0, 255, 40, 150, t * 2);
  }
  return mischFarbe(255, 40, 150, 150, 0, 220, (t - 128) * 2);
}

void sternVorberechnen() {
  const float AUSSEN = 15.0;
  const float INNEN = 6.2;

  for (int i = 0; i < 10; i++) {
    float winkel = -PI / 2 + i * PI / 5;
    float radius = (i % 2 == 0) ? AUSSEN : INNEN;

    sternX[i] = (int16_t)lround(cos(winkel) * radius);
    sternY[i] = (int16_t)lround(sin(winkel) * radius);
  }
}

// Konvexes Polygon als Dreiecksfaecher fuellen
void polygonFuellen(
  Adafruit_GFX &g, int x, int y,
  const int8_t punkte[][2], uint8_t anzahl, uint16_t farbe
) {
  for (uint8_t i = 1; i + 1 < anzahl; i++) {
    g.fillTriangle(
      x + punkte[0][0], y + punkte[0][1],
      x + punkte[i][0], y + punkte[i][1],
      x + punkte[i + 1][0], y + punkte[i + 1][1],
      farbe
    );
  }
}

int feldX(uint8_t walze) {
  return WalzenLayout::X[walze] + WalzenLayout::BOX_OFFSET_X;
}

int feldY(uint8_t reihe) {
  return WalzenLayout::BOX_START_Y + reihe * WalzenLayout::ABSTAND_Y;
}

// ==================================================
// 14. PISTOLE (schwarz) - niedrigster Wert
// ==================================================

void zeichnePistole(Adafruit_GFX &g, int x, int y) {
  // Schlitten, Muendung, Kimme und Korn
  g.fillRoundRect(x - 17, y - 9, 33, 9, 2, Farben::SCHWARZ);
  g.fillRect(x + 16, y - 7, 3, 5, Farben::SCHWARZ);
  g.fillRect(x - 15, y - 11, 3, 2, Farben::SCHWARZ);
  g.fillRect(x + 12, y - 11, 2, 2, Farben::SCHWARZ);

  // Griff
  g.fillTriangle(x - 16, y - 1, x - 6, y - 1, x - 9, y + 14, Farben::SCHWARZ);
  g.fillTriangle(x - 16, y - 1, x - 9, y + 14, x - 18, y + 13, Farben::SCHWARZ);

  // Abzugsbuegel und Abzug
  g.fillRoundRect(x - 7, y - 2, 11, 9, 3, Farben::SCHWARZ);
  g.fillRoundRect(x - 5, y, 7, 5, 2, Farben::SYMBOL_HINTERGRUND);
  g.drawFastVLine(x - 3, y, 3, Farben::SCHWARZ);

  // Glanz und Griffrillen
  g.drawFastHLine(x - 14, y - 7, 27, Farben::DUNKELGRAU);
  for (int i = 0; i < 3; i++) {
    g.drawFastVLine(x - 13 + i * 2, y - 5, 3, Farben::MITTELGRAU);
  }
  g.drawLine(x - 15, y + 2, x - 16, y + 9, Farben::DUNKELGRAU);
}

// ==================================================
// 15. AUTO (rot) - flacher Mittelmotor-Sportwagen im Vice-City-Stil
// Seitenansicht, Front zeigt nach rechts.
// ==================================================

const int8_t AUTO_UNTERBAU[][2] = {
  {-22, -2}, {-16, -4}, {12, -4}, {22, -1},
  {23, 3}, {21, 6}, {-20, 6}, {-22, 4}
};

const int8_t AUTO_KABINE[][2] = {
  {-14, -4}, {-5, -9}, {3, -9}, {14, -4}
};

const int8_t AUTO_SCHEIBE_HINTEN[][2] = {
  {-10, -4}, {-4, -8}, {0, -8}, {0, -4}
};

const int8_t AUTO_SCHEIBE_VORNE[][2] = {
  {2, -4}, {2, -8}, {3, -8}, {11, -4}
};

void zeichneRad(Adafruit_GFX &g, int x, int y) {
  g.fillCircle(x, y, 5, Farben::REIFEN);
  g.fillCircle(x, y, 3, Farben::FELGE);

  // Speichen und Nabe
  g.drawFastHLine(x - 2, y, 5, Farben::MITTELGRAU);
  g.drawFastVLine(x, y - 2, 5, Farben::MITTELGRAU);
  g.drawPixel(x, y, Farben::DUNKELGRAU);
}

void zeichneAuto(Adafruit_GFX &g, int x, int y) {
  // Schatten auf dem Boden
  g.fillRoundRect(x - 22, y + 10, 45, 3, 1, Farben::SCHATTEN_BODEN);

  // Karosserie
  polygonFuellen(g, x, y, AUTO_KABINE, 4, Farben::LACK);
  polygonFuellen(g, x, y, AUTO_UNTERBAU, 8, Farben::LACK);

  // Untere Karosseriehaelfte dunkler -> Rundung/Volumen
  g.fillRect(x - 21, y + 3, 43, 3, Farben::LACK_DUNKEL);
  g.drawFastHLine(x - 19, y + 6, 39, Farben::REIFEN);

  // Lichtkanten oben
  g.drawLine(x - 5, y - 9, x + 3, y - 9, Farben::LACK_HELL);
  g.drawLine(x + 13, y - 4, x + 22, y - 1, Farben::LACK_HELL);
  g.drawLine(x - 21, y - 2, x - 16, y - 4, Farben::LACK_HELL);

  // Getoente Scheiben mit Spiegelung
  polygonFuellen(g, x, y, AUTO_SCHEIBE_HINTEN, 4, Farben::SCHEIBE);
  polygonFuellen(g, x, y, AUTO_SCHEIBE_VORNE, 4, Farben::SCHEIBE);
  g.drawLine(x - 3, y - 7, x - 6, y - 5, Farben::SCHEIBE_GLANZ);
  g.drawLine(x + 4, y - 7, x + 6, y - 5, Farben::SCHEIBE_GLANZ);

  // Seitlicher Lufteinlass (Mittelmotor) und Tuerfuge
  g.fillTriangle(x - 8, y - 2, x - 2, y - 2, x - 2, y + 2, Farben::REIFEN);
  g.drawFastVLine(x + 1, y - 3, 6, Farben::LACK_DUNKEL);
  g.drawFastHLine(x + 3, y - 2, 3, Farben::LACK_HELL);

  // Spiegel, Heckspoiler-Lippe
  g.fillRect(x + 9, y - 6, 2, 2, Farben::LACK_DUNKEL);
  g.fillTriangle(x - 23, y - 4, x - 17, y - 5, x - 22, y - 2, Farben::LACK_DUNKEL);

  // Lichter
  g.drawLine(x + 18, y - 2, x + 22, y - 1, Farben::SCHEINWERFER);
  g.fillRect(x - 22, y - 1, 2, 2, Farben::RUECKLICHT);

  // Radkaesten und Raeder
  g.fillCircle(x - 14, y + 5, 6, Farben::RADKASTEN);
  g.fillCircle(x + 14, y + 5, 6, Farben::RADKASTEN);
  zeichneRad(g, x - 14, y + 6);
  zeichneRad(g, x + 14, y + 6);
}

// ==================================================
// 16. STERN (gelb) - "Wanted"-Stern mit Facetten
// ==================================================

void zeichneStern(Adafruit_GFX &g, int x, int y) {
  y += 1;

  for (int i = 0; i < 10; i++) {
    int n = (i + 1) % 10;
    uint16_t farbe = (i % 2 == 0) ? Farben::GELB : Farben::GOLD;
    g.fillTriangle(x, y, x + sternX[i], y + sternY[i], x + sternX[n], y + sternY[n], farbe);
  }

  for (int i = 0; i < 10; i++) {
    int n = (i + 1) % 10;
    g.drawLine(x + sternX[i], y + sternY[i], x + sternX[n], y + sternY[n], Farben::STERN_RAND);
  }
}

// ==================================================
// 17. DOLLAR (gruen)
// ==================================================

void dollarForm(Adafruit_GFX &g, int x, int y, uint16_t farbe, uint16_t hg) {
  g.fillCircle(x, y - 6, 8, farbe);
  g.fillCircle(x, y - 6, 4, hg);
  g.fillRect(x + 1, y - 5, 9, 4, hg);

  g.fillCircle(x, y + 6, 8, farbe);
  g.fillCircle(x, y + 6, 4, hg);
  g.fillRect(x - 9, y + 2, 9, 4, hg);

  g.fillRect(x - 4, y - 2, 9, 4, farbe);
  g.fillRect(x - 1, y - 17, 3, 35, farbe);
}

void zeichneDollar(Adafruit_GFX &g, int x, int y) {
  dollarForm(g, x + 1, y + 1, Farben::GELDDUNKEL, Farben::SYMBOL_HINTERGRUND);
  dollarForm(g, x, y, Farben::GELDGRUEN, Farben::SYMBOL_HINTERGRUND);
}

// ==================================================
// 18. "VI" - seltenstes Symbol
// ==================================================

void viForm(Adafruit_GFX &g, int x, int y, bool verlauf, uint16_t farbe) {
  const int HOEHE = 28;
  const int STRICH = 7;

  int oben = y - HOEHE / 2;
  int vMitte = x - 6;

  for (int zeile = 0; zeile < HOEHE; zeile++) {
    int yy = oben + zeile;

    if (verlauf) {
      farbe = sonnenuntergang((uint8_t)(zeile * 255 / (HOEHE - 1)));
    }

    int halb = 14 - (zeile * 11) / (HOEHE - 1);

    g.drawFastHLine(vMitte - halb, yy, STRICH, farbe);
    g.drawFastHLine(vMitte + halb - STRICH + 1, yy, STRICH, farbe);
    g.drawFastHLine(x + 12, yy, STRICH, farbe);
  }
}

void zeichneVI(Adafruit_GFX &g, int x, int y) {
  g.drawPixel(x - 21, y - 14, Farben::WEISS);
  g.drawPixel(x + 21, y - 13, Farben::WEISS);
  g.drawPixel(x + 9, y - 16, Farben::HELLGRAU);
  g.drawPixel(x - 20, y + 12, Farben::HELLGRAU);

  viForm(g, x + 2, y + 2, false, Farben::SCHWARZ);
  viForm(g, x, y, true, 0);
}

// ==================================================
// 19. SYMBOL ZEICHNEN
// ==================================================

void drawSymbol(Adafruit_GFX &g, int x, int y, uint8_t symbol) {
  switch (symbol) {
    case Symbole::PISTOLE: zeichnePistole(g, x, y); break;
    case Symbole::AUTO:    zeichneAuto(g, x, y);    break;
    case Symbole::STERN:   zeichneStern(g, x, y);   break;
    case Symbole::DOLLAR:  zeichneDollar(g, x, y);  break;
    case Symbole::VI:      zeichneVI(g, x, y);      break;
  }
}

// ==================================================
// 20. FELD IM PUFFER AUFBAUEN UND AM STUECK SENDEN (flackerfrei)
// ==================================================

// Symbol samt Feldhintergrund in den Puffer, um dy nach unten verschoben
void symbolInPuffer(uint8_t symbol, int dy) {
  feld.fillRoundRect(
    0, dy,
    WalzenLayout::BOX_BREITE, WalzenLayout::BOX_HOEHE,
    WalzenLayout::BOX_RADIUS,
    Symbole::FELDFARBEN[symbol]
  );
  drawSymbol(feld, WalzenLayout::SYMBOL_MITTE_X, WalzenLayout::SYMBOL_OFFSET_Y + dy, symbol);
}

// Puffer in Graustufen umrechnen (abgedunkelt) - fuer den Verlust-Effekt
void pufferGrau() {
  uint16_t* p = feld.getBuffer();
  const uint16_t n = (uint16_t)WalzenLayout::BOX_BREITE * WalzenLayout::BOX_HOEHE;

  for (uint16_t i = 0; i < n; i++) {
    uint16_t c = p[i];
    uint16_t r = (c >> 11) << 3;
    uint16_t gr = ((c >> 5) & 0x3F) << 2;
    uint16_t b = (c & 0x1F) << 3;
    uint8_t l = (uint8_t)((r * 77u + gr * 150u + b * 29u) >> 8);
    l = (uint8_t)((l * 3u) / 4u);
    p[i] = rgb(l, l, l);
  }
}

void pufferSenden(uint8_t walze, uint8_t reihe, uint16_t rahmen, bool dick, bool grau) {
  feld.drawRoundRect(
    0, 0, WalzenLayout::BOX_BREITE, WalzenLayout::BOX_HOEHE,
    WalzenLayout::BOX_RADIUS, rahmen
  );
  if (dick) {
    feld.drawRoundRect(
      1, 1, WalzenLayout::BOX_BREITE - 2, WalzenLayout::BOX_HOEHE - 2,
      WalzenLayout::BOX_RADIUS - 1, rahmen
    );
  }

  if (grau) {
    pufferGrau();
  }

  tft.drawRGBBitmap(
    feldX(walze), feldY(reihe), feld.getBuffer(),
    WalzenLayout::BOX_BREITE, WalzenLayout::BOX_HOEHE
  );
}

// Stehendes Feld
void feldZeichnen(uint8_t walze, uint8_t reihe, uint16_t rahmen, bool dick, bool grau) {
  feld.fillScreen(Farben::HINTERGRUND);
  symbolInPuffer(walzen[walze][reihe], 0);
  pufferSenden(walze, reihe, rahmen, dick, grau);
}

// Rollendes Feld: Bandsymbol r+1 um versatz nach unten, darueber Symbol r
void feldRollendZeichnen(uint8_t walze, uint8_t reihe, int versatz) {
  feld.fillScreen(Farben::HINTERGRUND);
  symbolInPuffer(band[walze][reihe + 1], versatz);
  if (versatz > 0) {
    symbolInPuffer(band[walze][reihe], versatz - WalzenLayout::ABSTAND_Y);
  }
  pufferSenden(walze, reihe, Farben::SYMBOL_RAHMEN, false, false);
}

void drawReel(uint8_t walze) {
  for (uint8_t r = 0; r < Spiel::SYMBOLE_PRO_WALZE; r++) {
    feldZeichnen(walze, r, Farben::SYMBOL_RAHMEN, false, false);
  }
}

// Nur die schwarzen Zwischenraeume loeschen (dort liegen Reste von
// Gewinnlinien/Bannern). Die Felder selbst werden per Puffer ueberschrieben.
void zwischenraeumeLoeschen() {
  int x = 0;
  for (uint8_t w = 0; w <= Spiel::ANZAHL_WALZEN; w++) {
    int ende = (w < Spiel::ANZAHL_WALZEN) ? feldX(w) : Hardware::DISPLAY_WIDTH;
    if (ende > x) tft.fillRect(x, 0, ende - x, Hardware::DISPLAY_HEIGHT, Farben::HINTERGRUND);
    if (w < Spiel::ANZAHL_WALZEN) x = feldX(w) + WalzenLayout::BOX_BREITE;
  }

  int y = 0;
  for (uint8_t r = 0; r <= Spiel::SYMBOLE_PRO_WALZE; r++) {
    int ende = (r < Spiel::SYMBOLE_PRO_WALZE) ? feldY(r) : Hardware::DISPLAY_HEIGHT;
    if (ende > y) tft.fillRect(0, y, Hardware::DISPLAY_WIDTH, ende - y, Farben::HINTERGRUND);
    if (r < Spiel::SYMBOLE_PRO_WALZE) y = feldY(r) + WalzenLayout::BOX_HOEHE;
  }
}

// Alle Felder neu; Gewinnfelder optional mit dickem Rahmen in rahmenGewinn
void felderZeichnen(uint16_t rahmenGewinn, bool grau) {
  for (uint8_t w = 0; w < Spiel::ANZAHL_WALZEN; w++) {
    for (uint8_t r = 0; r < Spiel::SYMBOLE_PRO_WALZE; r++) {
      bool gewinn = gewinnFeld[w][r];
      feldZeichnen(w, r, gewinn ? rahmenGewinn : Farben::SYMBOL_RAHMEN, gewinn, grau);
    }
  }
}

// ==================================================
// 21. DISPLAY 2: INFORMATIONEN (einmal aufbauen, danach nur Werte)
// ==================================================

void wertZeigen(int y, uint16_t farbe, long wert) {
  char puffer[InfoLayout::WERT_ZEICHEN + 1];
  ltoa(wert, puffer, 10);

  // Mit Leerzeichen auffuellen, damit alte Ziffern sicher verschwinden
  uint8_t laenge = strlen(puffer);
  while (laenge < InfoLayout::WERT_ZEICHEN) puffer[laenge++] = ' ';
  puffer[laenge] = '\0';

  tftInfo.setTextSize(InfoLayout::TEXTGROESSE);
  tftInfo.setTextColor(farbe, Farben::HINTERGRUND);
  tftInfo.setCursor(InfoLayout::WERT_X, y);
  tftInfo.print(puffer);
}

void guthabenZeigen(long wert) {
  wertZeigen(InfoLayout::GUTHABEN_Y, Farben::GUTHABEN, wert);
}

void infoDisplayAufbauen() {
  tftInfo.fillScreen(Farben::HINTERGRUND);

  textZentriert(tftInfo, "VICE CITY SLOTS", InfoLayout::TITEL_Y, Farben::ROSA, InfoLayout::TITEL_GROESSE);

  tftInfo.drawFastHLine(InfoLayout::LINIE_X, InfoLayout::LINIE_Y_OBEN, InfoLayout::LINIE_BREITE, Farben::TITEL);

  tftInfo.setTextSize(InfoLayout::TEXTGROESSE);
  tftInfo.setTextColor(Farben::NORMAL);

  tftInfo.setCursor(InfoLayout::LABEL_X, InfoLayout::GUTHABEN_Y);
  tftInfo.print(F("Guthaben:"));

  tftInfo.setCursor(InfoLayout::LABEL_X, InfoLayout::EINSATZ_Y);
  tftInfo.print(F("Einsatz:"));
  tftInfo.setCursor(InfoLayout::WERT_X, InfoLayout::EINSATZ_Y);
  tftInfo.print(Spiel::EINSATZ * Spiel::ANZAHL_GEWINNLINIEN);

  tftInfo.setCursor(InfoLayout::LABEL_X, InfoLayout::PRESET_Y);
  tftInfo.print(F("Preset:"));
  tftInfo.setTextColor(Farben::PRESET);
  tftInfo.setCursor(InfoLayout::PRESET_X, InfoLayout::PRESET_Y);
  tftInfo.print(PresetConfig::PRESETS[PresetConfig::AKTIV].name);

  tftInfo.setTextColor(Farben::NORMAL);
  tftInfo.setCursor(InfoLayout::LABEL_X, InfoLayout::RTP_Y);
  tftInfo.print(F("RTP:"));
  tftInfo.setTextColor(Farben::RTP);
  tftInfo.setCursor(InfoLayout::WERT_X, InfoLayout::RTP_Y);
  tftInfo.print(aktuelleRTP, 2);
  tftInfo.print('%');

  tftInfo.setTextColor(Farben::NORMAL);
  tftInfo.setCursor(InfoLayout::LABEL_X, InfoLayout::HAUSVORTEIL_Y);
  tftInfo.print(F("Hausvorteil:"));
  tftInfo.setTextColor(Farben::HAUSVORTEIL);
  tftInfo.setCursor(InfoLayout::WERT_X, InfoLayout::HAUSVORTEIL_Y);
  tftInfo.print(100.0 - aktuelleRTP, 2);
  tftInfo.print('%');

  tftInfo.drawFastHLine(InfoLayout::LINIE_X, InfoLayout::LINIE_Y_UNTEN, InfoLayout::LINIE_BREITE, Farben::TITEL);

  tftInfo.setTextColor(Farben::TITEL);
  tftInfo.setCursor(InfoLayout::LABEL_X, InfoLayout::AUSZAHLUNGEN_Y);
  tftInfo.print(F("AUSZAHLUNGEN (3 gleiche)"));

  for (uint8_t k = 0; k < Spiel::ANZAHL_SYMBOLE; k++) {
    uint8_t i = Spiel::ANZAHL_SYMBOLE - 1 - k;
    int y = InfoLayout::AUSZAHLUNGEN_START_Y + k * InfoLayout::AUSZAHLUNGEN_ABSTAND;

    tftInfo.setTextColor(Symbole::TEXTFARBEN[i]);
    tftInfo.setCursor(InfoLayout::LABEL_X, y);
    tftInfo.print(Symbole::NAMEN[i]);

    tftInfo.setTextColor(Farben::NORMAL);
    tftInfo.setCursor(InfoLayout::WERT_X, y);
    tftInfo.print(auszahlung[i]);
    tftInfo.print('x');
  }

  guthabenZeigen(guthaben);
}

// ==================================================
// 22. ZUFALLSSYMBOL (gewichtet)
// ==================================================

uint8_t zufallsSymbol() {
  int zufall = random(0, 100);
  int summe = 0;

  for (uint8_t i = 0; i < Spiel::ANZAHL_SYMBOLE; i++) {
    summe += Symbole::GEWICHTE[i];
    if (zufall < summe) {
      return i;
    }
  }

  return 0;
}

// ==================================================
// 23. STARTBILDSCHIRM
// ==================================================

void gewinnMarkierungLoeschen() {
  for (uint8_t i = 0; i < Spiel::MAX_GEWINNLINIEN; i++) gewinnLinie[i] = false;
  for (uint8_t w = 0; w < Spiel::ANZAHL_WALZEN; w++) {
    for (uint8_t r = 0; r < Spiel::SYMBOLE_PRO_WALZE; r++) gewinnFeld[w][r] = false;
  }
}

void startBildschirm() {
  for (uint8_t i = 0; i < Spiel::ANZAHL_WALZEN; i++) {
    for (uint8_t j = 0; j < Spiel::SYMBOLE_PRO_WALZE; j++) {
      walzen[i][j] = zufallsSymbol();
    }
  }

  gewinnMarkierungLoeschen();
  zwischenraeumeLoeschen();
  felderZeichnen(Farben::SYMBOL_RAHMEN, false);
}

// ==================================================
// 24. PRESET LADEN UND RTP BERECHNEN
// RTP je Linie = Summe ueber Symbole von p^3 * Auszahlung
// ==================================================

void fehlerStopp(const __FlashStringHelper* text) {
  Serial.println(text);
  while (true) {}
}

void presetLaden() {
  if (PresetConfig::AKTIV >= PresetConfig::ANZAHL) {
    fehlerStopp(F("FEHLER: Ungueltiges Preset!"));
  }

  if (Spiel::ANZAHL_GEWINNLINIEN < 1 ||
      Spiel::ANZAHL_GEWINNLINIEN > Spiel::MAX_GEWINNLINIEN) {
    fehlerStopp(F("FEHLER: Anzahl Gewinnlinien ungueltig!"));
  }

  int gewichtSumme = 0;

  for (uint8_t i = 0; i < Spiel::ANZAHL_SYMBOLE; i++) {
    gewichtSumme += Symbole::GEWICHTE[i];
    auszahlung[i] = PresetConfig::PRESETS[PresetConfig::AKTIV].auszahlung[i];
  }

  if (gewichtSumme != 100) {
    fehlerStopp(F("FEHLER: Gewichte muessen 100 ergeben!"));
  }

  float rtp = 0;

  for (uint8_t i = 0; i < Spiel::ANZAHL_SYMBOLE; i++) {
    float p = Symbole::GEWICHTE[i] / 100.0;
    rtp += p * p * p * auszahlung[i];
  }

  aktuelleRTP = rtp * 100.0;

  Serial.println();
  Serial.println(F("===== VICE CITY SLOTS ====="));
  Serial.print(F("Preset: "));
  Serial.println(PresetConfig::PRESETS[PresetConfig::AKTIV].name);
  Serial.print(F("Aktive Gewinnlinien: "));
  Serial.println(Spiel::ANZAHL_GEWINNLINIEN);
  Serial.print(F("Einsatz pro Linie: "));
  Serial.println(Spiel::EINSATZ);
  Serial.print(F("Gesamteinsatz: "));
  Serial.println(Spiel::EINSATZ * Spiel::ANZAHL_GEWINNLINIEN);
  Serial.print(F("RTP: "));
  Serial.print(aktuelleRTP, 4);
  Serial.println(F(" %"));
  Serial.print(F("Hausvorteil: "));
  Serial.print(100.0 - aktuelleRTP, 4);
  Serial.println(F(" %"));
  Serial.println();
  Serial.println(F("Symbolverteilung:"));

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

// ==================================================
// 25. GEWINNLINIEN ZEICHNEN (3 px breit)
// ==================================================

void gewinnlinienZeichnen(uint16_t farbe) {
  for (uint8_t i = 0; i < Spiel::ANZAHL_GEWINNLINIEN; i++) {
    if (!gewinnLinie[i]) continue;

    int y[3];
    for (uint8_t w = 0; w < 3; w++) {
      y[w] = GewinnlinienConfig::SYMBOL_MITTEL_Y
           + GewinnlinienConfig::LINIEN[i][w] * GewinnlinienConfig::SYMBOL_ABSTAND_Y;
    }

    for (int d = -1; d <= 1; d++) {
      tft.drawLine(GewinnlinienConfig::X_LINKS, y[0] + d, GewinnlinienConfig::X_MITTE, y[1] + d, farbe);
      tft.drawLine(GewinnlinienConfig::X_MITTE, y[1] + d, GewinnlinienConfig::X_RECHTS, y[2] + d, farbe);
    }
  }
}

// ==================================================
// 26. EFFEKTE
// ==================================================

// Kleiner Funke (4 Strahlen) direkt aufs Display
void funke(int x, int y, uint16_t farbe) {
  tft.drawFastHLine(x - 2, y, 5, farbe);
  tft.drawFastVLine(x, y - 2, 5, farbe);
  tft.drawPixel(x - 1, y - 1, Farben::WEISS);
  tft.drawPixel(x + 1, y + 1, Farben::WEISS);
  tft.drawPixel(x, y, Farben::WEISS);
}

// Funken an zufaelligen Stellen der Gewinnfelder
void funkenStreuen(uint8_t anzahl) {
  for (uint8_t k = 0; k < anzahl; k++) {
    uint8_t w = random(0, Spiel::ANZAHL_WALZEN);
    uint8_t r = random(0, Spiel::SYMBOLE_PRO_WALZE);
    if (!gewinnFeld[w][r]) continue;

    int x = feldX(w) + random(4, WalzenLayout::BOX_BREITE - 4);
    int y = feldY(r) + random(4, WalzenLayout::BOX_HOEHE - 4);
    funke(x, y, (k % 2) ? Farben::GOLD_HELL : Farben::WEISS);
  }
}

// Banner quer ueber die mittlere Reihe
constexpr int BANNER_Y = 38;
constexpr int BANNER_HOEHE = 50;

void bannerHintergrund(uint16_t randFarbe) {
  tft.fillRect(0, BANNER_Y, Hardware::DISPLAY_WIDTH, BANNER_HOEHE, Farben::HINTERGRUND);
  tft.drawFastHLine(0, BANNER_Y, Hardware::DISPLAY_WIDTH, randFarbe);
  tft.drawFastHLine(0, BANNER_Y + 2, Hardware::DISPLAY_WIDTH, randFarbe);
  tft.drawFastHLine(0, BANNER_Y + BANNER_HOEHE - 1, Hardware::DISPLAY_WIDTH, randFarbe);
  tft.drawFastHLine(0, BANNER_Y + BANNER_HOEHE - 3, Hardware::DISPLAY_WIDTH, randFarbe);
}

// Text mit Schatten; erneutes Zeichnen in anderer Farbe ueberschreibt
// genau dieselben Pixel -> Farbwechsel ohne Flackern
void bannerText(const char* text, int y, uint8_t groesse, uint16_t farbe) {
  textZentriert(tft, text, y, farbe, groesse);
}

void bannerTextMitSchatten(const char* text, int y, uint8_t groesse, uint16_t farbe) {
  tft.setTextSize(groesse);
  int16_t x1, y1;
  uint16_t tw, th;
  tft.getTextBounds(text, 0, 0, &x1, &y1, &tw, &th);
  int x = (Hardware::DISPLAY_WIDTH - (int16_t)tw) / 2;

  tft.setTextColor(Farben::DUNKELGRAU);
  tft.setCursor(x + 2, y + 2);
  tft.print(text);

  tft.setTextColor(farbe);
  tft.setCursor(x, y);
  tft.print(text);
}

void gewinnEffekt(long guthabenVorher, bool jackpot) {
  // 1) Gewinnfelder pulsieren gold/orange, Linien blinken, Funken spruehen
  for (uint8_t k = 0; k < Animation::GEWINN_BLINKS; k++) {
    zwischenraeumeLoeschen();
    felderZeichnen((k % 2) ? Farben::ORANGE : Farben::GOLD_HELL, false);
    if (k % 2 == 0) {
      gewinnlinienZeichnen(Farben::GEWINNLINIE);
    }
    funkenStreuen(Animation::FUNKEN_PRO_TAKT);
    delay(Animation::GEWINN_TAKT);
  }

  // 2) Banner mit Farbverlauf, Guthaben zaehlt hoch
  const char* titel = jackpot ? "JACKPOT!" : (gesamtGewinn >= Spiel::BIG_WIN_AB ? "BIG WIN" : "WIN");

  char betrag[12];
  betrag[0] = '+';
  ltoa(gesamtGewinn, betrag + 1, 10);

  bannerHintergrund(Farben::GOLD_HELL);
  bannerTextMitSchatten(titel, BANNER_Y + 7, 3, Farben::GOLD_HELL);
  bannerTextMitSchatten(betrag, BANNER_Y + 33, 2, Farben::WEISS);

  for (uint8_t f = 0; f <= Animation::BANNER_FRAMES; f++) {
    uint8_t t = (uint8_t)((f * 255u) / Animation::BANNER_FRAMES);
    bannerText(titel, BANNER_Y + 7, 3, sonnenuntergang(t));

    long anzeige = guthabenVorher + ((long)gesamtGewinn * f) / Animation::BANNER_FRAMES;
    guthabenZeigen(anzeige);

    delay(Animation::BANNER_TAKT);
  }

  // 3) Endzustand: goldene Rahmen + Linien bleiben bis zum naechsten Spiel
  zwischenraeumeLoeschen();
  felderZeichnen(Farben::GOLD_HELL, false);
  gewinnlinienZeichnen(Farben::GEWINNLINIE);
  guthabenZeigen(guthaben);
}

void verlustEffekt() {
  // Walzen grau einfaerben, "WASTED" einblenden, danach wieder farbig
  zwischenraeumeLoeschen();
  felderZeichnen(Farben::SYMBOL_RAHMEN, true);

  tft.fillRect(0, BANNER_Y + 8, Hardware::DISPLAY_WIDTH, BANNER_HOEHE - 16, Farben::HINTERGRUND);
  bannerTextMitSchatten("WASTED", BANNER_Y + 14, 3, Farben::WASTED_ROT);

  delay(Animation::VERLUST_ANZEIGE);

  zwischenraeumeLoeschen();
  felderZeichnen(Farben::SYMBOL_RAHMEN, false);
}

// ==================================================
// 27. WALZEN DREHEN (Rollanimation, flackerfrei)
// ==================================================

void walzenDrehen() {
  enum : uint8_t { DREHT, LANDET, STEHT };

  uint8_t zustand[Spiel::ANZAHL_WALZEN];
  int versatz[Spiel::ANZAHL_WALZEN];

  // Alte Gewinnmarkierungen weg
  gewinnMarkierungLoeschen();
  zwischenraeumeLoeschen();

  for (uint8_t w = 0; w < Spiel::ANZAHL_WALZEN; w++) {
    band[w][0] = zufallsSymbol();
    for (uint8_t r = 0; r < Spiel::SYMBOLE_PRO_WALZE; r++) {
      band[w][r + 1] = walzen[w][r];
    }
    zustand[w] = DREHT;
    versatz[w] = 0;
  }

  bool fertig = false;

  for (uint8_t frame = 0; !fertig; frame++) {
    fertig = true;

    for (uint8_t w = 0; w < Spiel::ANZAHL_WALZEN; w++) {
      if (zustand[w] == STEHT) continue;
      fertig = false;

      uint8_t stoppFrame = Animation::STOPP_BASIS + w * Animation::STOPP_ABSTAND;

      if (zustand[w] == DREHT) {
        bool bremsen = frame + Animation::BREMS_FRAMES >= stoppFrame;
        versatz[w] += bremsen ? Animation::SCHRITT_LANGSAM : Animation::SCHRITT_SCHNELL;

        bool geschoben = false;
        while (versatz[w] >= WalzenLayout::ABSTAND_Y) {
          // Band eine Position nach unten schieben, oben neues Symbol
          for (uint8_t i = Spiel::SYMBOLE_PRO_WALZE; i > 0; i--) {
            band[w][i] = band[w][i - 1];
          }
          band[w][0] = zufallsSymbol();
          versatz[w] -= WalzenLayout::ABSTAND_Y;
          geschoben = true;
        }

        // Stopp nur direkt nach einem Schieben -> Ergebnis = band[1..3].
        // Der Zeitpunkt haengt nicht von den Symbolen ab -> Wahrscheinlichkeiten
        // (und damit die RTP) bleiben unveraendert.
        if (geschoben && frame >= stoppFrame) {
          zustand[w] = LANDET;
          versatz[w] = Animation::UEBERSCHWUNG;
        }
      } else {
        // LANDET: vom Ueberschwung zurueck auf die Ruheposition
        versatz[w] = 0;
        zustand[w] = STEHT;
        for (uint8_t r = 0; r < Spiel::SYMBOLE_PRO_WALZE; r++) {
          walzen[w][r] = band[w][r + 1];
        }
      }

      for (uint8_t r = 0; r < Spiel::SYMBOLE_PRO_WALZE; r++) {
        feldRollendZeichnen(w, r, versatz[w]);
      }

      if (zustand[w] == STEHT) {
        delay(Animation::EINRAST_DELAY);
      }
    }

    delay(Animation::FRAME_DELAY);
  }
}

// ==================================================
// 28. GEWINN PRUEFEN
// ==================================================

void gewinnPruefen() {
  gesamtGewinn = 0;
  bool jackpot = false;
  long guthabenVorher = guthaben;

  gewinnMarkierungLoeschen();

  Serial.println();
  Serial.println(F("========= ERGEBNIS ========="));

  for (uint8_t j = 0; j < Spiel::SYMBOLE_PRO_WALZE; j++) {
    Serial.print(F("[ "));
    for (uint8_t i = 0; i < Spiel::ANZAHL_WALZEN; i++) {
      Serial.print(Symbole::NAMEN[walzen[i][j]]);
      if (i < Spiel::ANZAHL_WALZEN - 1) {
        Serial.print(F(" | "));
      }
    }
    Serial.println(F(" ]"));
  }

  Serial.println();

  for (uint8_t i = 0; i < Spiel::ANZAHL_GEWINNLINIEN; i++) {
    const uint8_t* linie = GewinnlinienConfig::LINIEN[i];

    uint8_t symbol1 = walzen[0][linie[0]];
    uint8_t symbol2 = walzen[1][linie[1]];
    uint8_t symbol3 = walzen[2][linie[2]];

    if (symbol1 == symbol2 && symbol2 == symbol3) {
      gewinnLinie[i] = true;
      for (uint8_t w = 0; w < Spiel::ANZAHL_WALZEN; w++) {
        gewinnFeld[w][linie[w]] = true;
      }
      if (symbol1 == Symbole::VI) {
        jackpot = true;
      }

      int gewinn = Spiel::EINSATZ * auszahlung[symbol1];
      gesamtGewinn += gewinn;

      Serial.print(F("GEWINN AUF LINIE "));
      Serial.print(i + 1);
      Serial.print(F(" ("));
      Serial.print(Symbole::NAMEN[symbol1]);
      Serial.print(F("): "));
      Serial.println(gewinn);
    }
  }

  if (gesamtGewinn > 0) {
    guthaben += gesamtGewinn;

    Serial.println();
    Serial.println(jackpot ? F("*** JACKPOT! ***") : F("*** GEWONNEN! ***"));
    Serial.print(F("Gesamtgewinn: "));
    Serial.println(gesamtGewinn);

    gewinnEffekt(guthabenVorher, jackpot);
  } else {
    Serial.println(F("Leider kein Gewinn!"));
    verlustEffekt();
  }

  Serial.println();
  Serial.print(F("Aktuelles Guthaben: "));
  Serial.println(guthaben);
  Serial.println(F("============================"));

  guthabenZeigen(guthaben);
}

// ==================================================
// 29. SPIEL STARTEN
// ==================================================

void spielStarten() {
  if (spielLaeuft) return;

  spielLaeuft = true;

  int gesamtEinsatz = Spiel::EINSATZ * Spiel::ANZAHL_GEWINNLINIEN;

  if (guthaben < gesamtEinsatz) {
    Serial.println();
    Serial.println(F("KEIN GUTHABEN MEHR!"));
    spielLaeuft = false;
    return;
  }

  guthaben -= gesamtEinsatz;

  Serial.println();
  Serial.println(F("Spiel gestartet!"));
  Serial.print(F("Gesamteinsatz: "));
  Serial.println(gesamtEinsatz);
  Serial.print(F("Guthaben nach Einsatz: "));
  Serial.println(guthaben);

  guthabenZeigen(guthaben);

  walzenDrehen();

  gewinnPruefen();

  spielLaeuft = false;
}

// ==================================================
// 30. TCRT5000 INTERRUPT (kurz: nur zaehlen)
// ==================================================

void muenzImpulsErkannt() {
  unsigned long jetzt = micros();

  if (letzterMuenzImpuls == 0 ||
      jetzt - letzterMuenzImpuls >= Muenzsystem::IMPULS_SPERRZEIT_US) {

    if (muenzImpulse < 65535) {
      muenzImpulse++;
    }

    letzterMuenzImpuls = jetzt;
  }
}

// ==================================================
// 31. MUENZEN VERARBEITEN
// ==================================================

void muenzenVerarbeiten() {
  uint16_t anzahl;

  noInterrupts();
  anzahl = muenzImpulse;
  muenzImpulse = 0;
  interrupts();

  if (anzahl > 0) {
    long neueCredits = (long)anzahl * Muenzsystem::CREDIT_PRO_MUENZE;

    guthaben += neueCredits;

    Serial.println();
    Serial.println(F("===== MUENZEINWURF ====="));
    Serial.print(F("Erkannte Impulse: "));
    Serial.println(anzahl);
    Serial.print(F("Neue Credits: "));
    Serial.println(neueCredits);
    Serial.print(F("Aktuelles Guthaben: "));
    Serial.println(guthaben);
    Serial.println(F("========================"));

    guthabenZeigen(guthaben);
  }
}

// ==================================================
// 32. TASTER MIT ENTPRELLUNG
// ==================================================

void tasterPruefen() {
  bool lesung = digitalRead(Hardware::BUTTON_PIN);

  if (lesung != letzteTasterLesung) {
    letzteEntprellZeit = millis();
  }

  if (millis() - letzteEntprellZeit > Spiel::ENTPRELLZEIT) {
    if (lesung != stabilerTasterZustand) {
      stabilerTasterZustand = lesung;

      if (stabilerTasterZustand == Hardware::PRESSED && !spielLaeuft) {
        spielStarten();
      }
    }
  }

  letzteTasterLesung = lesung;
}

// ==================================================
// 33. SERIELLE KONSOLE
// ==================================================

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
      Serial.println();
      Serial.println(F("========= HILFE ========="));
      hilfeAusgeben();
      Serial.println(F("========================="));
      break;

    case Befehle::NEUES_SPIEL:
      guthaben = Spiel::START_GUTHABEN;
      Serial.println();
      Serial.println(F("Neues Spiel gestartet!"));
      Serial.print(F("Guthaben: "));
      Serial.println(guthaben);
      startBildschirm();
      guthabenZeigen(guthaben);
      break;

    case '\n':
    case '\r':
    case ' ':
      break;

    default:
      Serial.println(F("Unbekannter Befehl."));
      break;
  }
}

// ==================================================
// 34. SETUP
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

  attachInterrupt(
    digitalPinToInterrupt(Hardware::MUENZ_SENSOR_PIN),
    muenzImpulsErkannt,
    FALLING
  );

  if (feld.getBuffer() == nullptr) {
    fehlerStopp(F("FEHLER: Zu wenig RAM fuer den Bildpuffer!"));
  }

  tft.initR(INITR_BLACKTAB);
  tft.setRotation(Hardware::ROTATION);

  tftInfo.initR(INITR_BLACKTAB);
  tftInfo.setRotation(Hardware::ROTATION);

  tft.fillScreen(Farben::HINTERGRUND);

  randomSeed(analogRead(Hardware::RANDOM_PIN));

  sternVorberechnen();

  presetLaden();

  startBildschirm();

  infoDisplayAufbauen();

  Serial.println();
  Serial.println(F("================================"));
  Serial.println(F("         VICE CITY SLOTS"));
  Serial.println(F("================================"));
  Serial.println(F("Startknopf druecken zum Spielen."));
  Serial.println(F("Muenze einwerfen fuer Credits."));
  Serial.println();
  Serial.println(F("Konsolenbefehle:"));
  hilfeAusgeben();
  Serial.println(F("================================"));
}

// ==================================================
// 35. HAUPTPROGRAMM
// ==================================================

void loop() {
  tasterPruefen();

  muenzenVerarbeiten();

  if (Serial.available() > 0) {
    char eingabe = Serial.read();
    konsolenBefehl(eingabe);
  }
}

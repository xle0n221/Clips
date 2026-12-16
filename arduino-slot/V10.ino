// ==================================================
// VICE CITY SLOTS - V10
// Arduino Mega 2560 + 2x ST7735 (160x128, INITR_BLACKTAB)
//
// Aenderungen gegenueber V9:
//  - Neue Symbole im GTA-VI-Stil (Wertigkeit aufsteigend):
//      0 PISTOLE  (schwarz)  - haeufigstes, niedrigster Wert
//      1 AUTO     (rot)
//      2 STERN    (gelb, "Wanted"-Stern mit 3D-Facetten)
//      3 DOLLAR   (gruen)
//      4 VI       (Sonnenuntergangs-Verlauf, Nachthimmel) - seltenstes
//  - Gewichte/Auszahlungen neu zugeordnet; RTP je Preset unveraendert
//  - Walzen-Animation flackerfrei: nur drehende Walzen werden neu
//    gezeichnet, kein fillScreen() pro Frame mehr
//  - Guthaben als long (int ist auf AVR nur 16 Bit -> Ueberlauf ab 32767)
//  - Infodisplay: Pistolen-Text nicht mehr schwarz auf schwarz
// ==================================================

#include <Arduino.h>
#include <SPI.h>
#include <Adafruit_GFX.h>
#include <Adafruit_ST7735.h>
#include <math.h>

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

  constexpr uint16_t DISPLAY_WIDTH = 160;
  constexpr uint16_t DISPLAY_HEIGHT = 128;

  constexpr uint8_t ROTATION = 1;
  constexpr uint32_t SERIAL_BAUD = 9600;

  constexpr uint8_t PRESSED = LOW;
  constexpr uint8_t RELEASED = HIGH;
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
}

// ==================================================
// 3. MUENZSYSTEM
// ==================================================

namespace Muenzsystem {
  constexpr int CREDIT_PRO_MUENZE = 1;
  constexpr unsigned long IMPULS_SPERRZEIT_US = 80000;
}

// ==================================================
// 4. ANIMATION
// ==================================================

namespace Animation {
  constexpr uint8_t WALZEN_DREHUNGEN = 8;

  constexpr uint16_t WALZEN_BASIS_DELAY = 1;
  constexpr uint16_t WALZEN_DELAY_PRO_STOPP = 8;
  constexpr uint16_t WALZEN_STOPP_DELAY = 10;

  constexpr uint8_t GEWINN_BLINKS = 6;

  constexpr uint16_t GEWINN_ANZEIGE_DELAY = 50;
  constexpr uint16_t GEWINN_PAUSE_DELAY = 50;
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
  constexpr uint16_t MAGENTA = ST77XX_MAGENTA;

  constexpr uint16_t ORANGE = 0xFD20;
  constexpr uint16_t ROSA = 0xF81F;
  constexpr uint16_t TUERKIS = 0x07FF;
  constexpr uint16_t VIOLETT = 0x801F;

  // Zusatzfarben fuer die neuen Symbole
  constexpr uint16_t HELLGRAU = 0xC618;     // 192,192,192
  constexpr uint16_t MITTELGRAU = 0x7BEF;   // 123,125,123
  constexpr uint16_t DUNKELGRAU = 0x39E7;   //  57, 60, 57
  constexpr uint16_t DUNKELROT = 0x9000;    // 144,  0,  0
  constexpr uint16_t GOLD = 0xE500;         // 224,160,  0
  constexpr uint16_t STERN_RAND = 0x6180;   //  96, 48,  0
  constexpr uint16_t GELDGRUEN = 0x0660;    //   0,204,  0
  constexpr uint16_t GELDDUNKEL = 0x0300;   //   0, 96,  0
  constexpr uint16_t SCHEIBE = 0x2967;      //  40, 44, 56
  constexpr uint16_t NACHT = 0x1006;        //  16,  0, 48
  constexpr uint16_t VI_SCHATTEN = 0x0000;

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
// 6. GTA-VI-INSPIRIERTE SYMBOLE
// Reihenfolge = Wertigkeit (0 = niedrigster Wert)
// ==================================================

namespace Symbole {
  constexpr uint8_t PISTOLE = 0;
  constexpr uint8_t AUTO = 1;
  constexpr uint8_t STERN = 2;
  constexpr uint8_t DOLLAR = 3;
  constexpr uint8_t VI = 4;

  const char* const NAMEN[Spiel::ANZAHL_SYMBOLE] = {
    "PISTOLE",
    "AUTO",
    "STERN",
    "DOLLAR",
    "VI"
  };

  // Textfarben fuer das (schwarze) Infodisplay.
  // Pistole in Hellgrau, weil Schwarz auf Schwarz unsichtbar waere.
  const uint16_t TEXTFARBEN[Spiel::ANZAHL_SYMBOLE] = {
    Farben::HELLGRAU,
    Farben::ROT,
    Farben::GELB,
    Farben::GRUEN,
    Farben::ROSA
  };

  // Hintergrund des Symbolfelds: VI bekommt einen Nachthimmel.
  const uint16_t FELDFARBEN[Spiel::ANZAHL_SYMBOLE] = {
    Farben::SYMBOL_HINTERGRUND,
    Farben::SYMBOL_HINTERGRUND,
    Farben::SYMBOL_HINTERGRUND,
    Farben::SYMBOL_HINTERGRUND,
    Farben::NACHT
  };

  // Haeufigkeit in Prozent (Summe muss 100 sein).
  // Seltener = wertvoller.
  const uint8_t GEWICHTE[Spiel::ANZAHL_SYMBOLE] = {
    40, 30, 15, 10, 5
  };
}

// ==================================================
// 7. PRESETS (Auszahlung je Gewinnlinie als Vielfaches des Einsatzes)
// Reihenfolge wie Symbole: PISTOLE, AUTO, STERN, DOLLAR, VI
// Gleiche Gewicht/Auszahlungs-Paare wie in V9 -> gleiche RTP:
//   Konservativ 91,475 %  |  Ausgewogen 95,35 %  |  Grosszuegig 99,00 %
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

Adafruit_ST7735 tft(
  Hardware::TFT1_CS,
  Hardware::TFT_DC,
  Hardware::TFT1_RST
);

Adafruit_ST7735 tftInfo(
  Hardware::TFT2_CS,
  Hardware::TFT_DC,
  Hardware::TFT2_RST
);

long guthaben = Spiel::START_GUTHABEN;

int auszahlung[Spiel::ANZAHL_SYMBOLE];

float aktuelleRTP = 0;

int walzen[Spiel::ANZAHL_WALZEN][Spiel::SYMBOLE_PRO_WALZE] = {
  {0, 1, 2},
  {1, 2, 3},
  {2, 3, 4}
};

bool gewinnLinie[Spiel::MAX_GEWINNLINIEN] = {};

int gesamtGewinn = 0;

bool spielLaeuft = false;

bool letzteTasterLesung = HIGH;
bool stabilerTasterZustand = HIGH;

unsigned long letzteEntprellZeit = 0;

volatile uint16_t muenzImpulse = 0;
volatile unsigned long letzterMuenzImpuls = 0;

// Eckpunkte des Sterns (einmalig in setup() berechnet)
int16_t sternX[10];
int16_t sternY[10];

// ==================================================
// 13. TEXT ZENTRIEREN
// ==================================================

void textZentriert(
  Adafruit_ST7735 &display,
  const char* text,
  int y,
  uint16_t farbe,
  int groesse
) {
  display.setTextSize(groesse);
  display.setTextColor(farbe);

  int16_t x1, y1;
  uint16_t tw, th;

  display.getTextBounds(text, 0, 0, &x1, &y1, &tw, &th);
  display.setCursor((Hardware::DISPLAY_WIDTH - tw) / 2, y);
  display.print(text);
}

// ==================================================
// 14. HILFSFUNKTIONEN FUER SYMBOLE
// ==================================================

// Linearer Farbverlauf zwischen zwei RGB-Farben (t = 0..255)
uint16_t mischFarbe(
  uint8_t r1, uint8_t g1, uint8_t b1,
  uint8_t r2, uint8_t g2, uint8_t b2,
  uint8_t t
) {
  uint8_t r = r1 + ((int32_t)(r2 - r1) * t) / 255;
  uint8_t g = g1 + ((int32_t)(g2 - g1) * t) / 255;
  uint8_t b = b1 + ((int32_t)(b2 - b1) * t) / 255;
  return tft.color565(r, g, b);
}

// Sonnenuntergang: Orange -> Pink -> Violett (t = 0..255)
uint16_t sonnenuntergang(uint8_t t) {
  if (t < 128) {
    return mischFarbe(255, 170, 0, 255, 40, 150, t * 2);
  }
  return mischFarbe(255, 40, 150, 150, 0, 220, (t - 128) * 2);
}

void sternVorberechnen() {
  constexpr float AUSSEN = 15.0;
  constexpr float INNEN = 6.2;

  for (int i = 0; i < 10; i++) {
    float winkel = -PI / 2 + i * PI / 5;
    float radius = (i % 2 == 0) ? AUSSEN : INNEN;

    sternX[i] = (int16_t)lround(cos(winkel) * radius);
    sternY[i] = (int16_t)lround(sin(winkel) * radius);
  }
}

// ==================================================
// 15. PISTOLE (schwarz) - niedrigster Wert
// ==================================================

void zeichnePistole(int x, int y) {
  // Schlitten
  tft.fillRoundRect(x - 17, y - 9, 33, 9, 2, Farben::SCHWARZ);

  // Laufmuendung
  tft.fillRect(x + 16, y - 7, 3, 5, Farben::SCHWARZ);

  // Kimme und Korn
  tft.fillRect(x - 15, y - 11, 3, 2, Farben::SCHWARZ);
  tft.fillRect(x + 12, y - 11, 2, 2, Farben::SCHWARZ);

  // Griff (leicht nach hinten geneigt)
  tft.fillTriangle(x - 16, y - 1, x - 6, y - 1, x - 9, y + 14, Farben::SCHWARZ);
  tft.fillTriangle(x - 16, y - 1, x - 9, y + 14, x - 18, y + 13, Farben::SCHWARZ);

  // Abzugsbuegel und Abzug
  tft.fillRoundRect(x - 7, y - 2, 11, 9, 3, Farben::SCHWARZ);
  tft.fillRoundRect(x - 5, y, 7, 5, 2, Farben::SYMBOL_HINTERGRUND);
  tft.drawFastVLine(x - 3, y, 3, Farben::SCHWARZ);

  // Glanzlinie und Griffrillen fuer Tiefe
  tft.drawFastHLine(x - 14, y - 7, 27, Farben::DUNKELGRAU);
  for (int i = 0; i < 3; i++) {
    tft.drawFastVLine(x - 13 + i * 2, y - 5, 3, Farben::MITTELGRAU);
  }
  tft.drawLine(x - 15, y + 2, x - 16, y + 9, Farben::DUNKELGRAU);
}

// ==================================================
// 16. AUTO (rot) - Sportwagen in Seitenansicht
// ==================================================

void zeichneAuto(int x, int y) {
  // Kabine
  tft.fillTriangle(x - 13, y - 1, x - 4, y - 9, x + 5, y - 9, Farben::ROT);
  tft.fillTriangle(x - 13, y - 1, x + 5, y - 9, x + 17, y - 1, Farben::ROT);

  // Karosserie (flache Keilform)
  tft.fillRoundRect(x - 22, y - 2, 44, 9, 3, Farben::ROT);
  tft.fillTriangle(x + 12, y - 2, x + 22, y + 1, x + 12, y + 1, Farben::ROT);

  // Seitenscheiben
  tft.fillTriangle(x - 9, y - 2, x - 3, y - 7, x + 1, y - 7, Farben::SCHEIBE);
  tft.fillTriangle(x - 9, y - 2, x + 1, y - 7, x + 1, y - 2, Farben::SCHEIBE);
  tft.fillTriangle(x + 3, y - 7, x + 5, y - 7, x + 12, y - 2, Farben::SCHEIBE);
  tft.fillTriangle(x + 3, y - 7, x + 12, y - 2, x + 3, y - 2, Farben::SCHEIBE);
  tft.drawLine(x - 3, y - 6, x - 6, y - 3, Farben::HELLGRAU);

  // Heckspoiler
  tft.fillRect(x - 23, y - 6, 7, 2, Farben::DUNKELROT);
  tft.drawFastVLine(x - 19, y - 4, 2, Farben::DUNKELROT);

  // Zierlinie und Tuer
  tft.drawFastHLine(x - 20, y + 3, 38, Farben::DUNKELROT);
  tft.drawFastVLine(x + 2, y - 1, 7, Farben::DUNKELROT);

  // Lichter
  tft.fillRect(x + 19, y, 3, 2, Farben::GELB);
  tft.fillRect(x - 22, y - 1, 2, 3, Farben::DUNKELROT);

  // Raeder mit Felgen
  const int radX[2] = {x - 12, x + 12};
  for (int i = 0; i < 2; i++) {
    tft.fillCircle(radX[i], y + 8, 5, Farben::SCHWARZ);
    tft.fillCircle(radX[i], y + 8, 2, Farben::HELLGRAU);
    tft.drawPixel(radX[i], y + 8, Farben::DUNKELGRAU);
  }
}

// ==================================================
// 17. STERN (gelb) - "Wanted"-Stern mit Facetten
// ==================================================

void zeichneStern(int x, int y) {
  y += 1; // optischer Schwerpunkt

  // Facetten: abwechselnd hell/dunkel ergibt einen 3D-Effekt
  for (int i = 0; i < 10; i++) {
    int n = (i + 1) % 10;
    uint16_t farbe = (i % 2 == 0) ? Farben::GELB : Farben::GOLD;

    tft.fillTriangle(
      x, y,
      x + sternX[i], y + sternY[i],
      x + sternX[n], y + sternY[n],
      farbe
    );
  }

  // Dunkle Kontur
  for (int i = 0; i < 10; i++) {
    int n = (i + 1) % 10;
    tft.drawLine(
      x + sternX[i], y + sternY[i],
      x + sternX[n], y + sternY[n],
      Farben::STERN_RAND
    );
  }
}

// ==================================================
// 18. DOLLAR (gruen)
// Aufgebaut aus zwei Ringen ("S") und einem senkrechten Strich.
// ==================================================

void dollarForm(int x, int y, uint16_t farbe, uint16_t feld) {
  // Oberer Bogen, rechts unten geoeffnet
  tft.fillCircle(x, y - 6, 8, farbe);
  tft.fillCircle(x, y - 6, 4, feld);
  tft.fillRect(x + 1, y - 5, 9, 4, feld);

  // Unterer Bogen, links oben geoeffnet
  tft.fillCircle(x, y + 6, 8, farbe);
  tft.fillCircle(x, y + 6, 4, feld);
  tft.fillRect(x - 9, y + 2, 9, 4, feld);

  // Mittelstueck wieder schliessen
  tft.fillRect(x - 4, y - 2, 9, 4, farbe);

  // Senkrechter Strich
  tft.fillRect(x - 1, y - 17, 3, 35, farbe);
}

void zeichneDollar(int x, int y) {
  // Schlagschatten fuer Tiefe, darueber das eigentliche Zeichen
  dollarForm(x + 1, y + 1, Farben::GELDDUNKEL, Farben::SYMBOL_HINTERGRUND);
  dollarForm(x, y, Farben::GELDGRUEN, Farben::SYMBOL_HINTERGRUND);
}

// ==================================================
// 19. "VI" - seltenstes Symbol
// Breite Lettern mit Sonnenuntergangs-Verlauf auf Nachthimmel.
// ==================================================

void viForm(int x, int y, bool verlauf, uint16_t farbe) {
  constexpr int HOEHE = 28;
  constexpr int STRICH = 7;

  int oben = y - HOEHE / 2;
  int vMitte = x - 6;

  for (int zeile = 0; zeile < HOEHE; zeile++) {
    int yy = oben + zeile;

    if (verlauf) {
      farbe = sonnenuntergang((uint8_t)(zeile * 255 / (HOEHE - 1)));
    }

    // V: halbe Breite schrumpft von 14 auf 3 Pixel
    int halb = 14 - (zeile * 11) / (HOEHE - 1);

    tft.drawFastHLine(vMitte - halb, yy, STRICH, farbe);
    tft.drawFastHLine(vMitte + halb - STRICH + 1, yy, STRICH, farbe);

    // I
    tft.drawFastHLine(x + 12, yy, STRICH, farbe);
  }
}

void zeichneVI(int x, int y) {
  // Kleine Sterne am Nachthimmel
  tft.drawPixel(x - 21, y - 14, Farben::WEISS);
  tft.drawPixel(x + 21, y - 13, Farben::WEISS);
  tft.drawPixel(x + 9, y - 16, Farben::HELLGRAU);
  tft.drawPixel(x - 20, y + 12, Farben::HELLGRAU);

  // Schatten nach rechts unten, dann Verlauf darueber
  viForm(x + 2, y + 2, false, Farben::VI_SCHATTEN);
  viForm(x, y, true, 0);
}

// ==================================================
// 20. SYMBOL ZEICHNEN
// ==================================================

void drawSymbol(int x, int y, int symbol) {
  switch (symbol) {
    case Symbole::PISTOLE: zeichnePistole(x, y); break;
    case Symbole::AUTO:    zeichneAuto(x, y);    break;
    case Symbole::STERN:   zeichneStern(x, y);   break;
    case Symbole::DOLLAR:  zeichneDollar(x, y);  break;
    case Symbole::VI:      zeichneVI(x, y);      break;
  }
}

// ==================================================
// 21. WALZE ZEICHNEN
// ==================================================

void drawReel(int walze) {
  int x = WalzenLayout::X[walze];

  for (int i = 0; i < Spiel::SYMBOLE_PRO_WALZE; i++) {
    int symbol = walzen[walze][i];
    int y = WalzenLayout::BOX_START_Y + i * WalzenLayout::ABSTAND_Y;

    tft.fillRoundRect(
      x + WalzenLayout::BOX_OFFSET_X, y,
      WalzenLayout::BOX_BREITE, WalzenLayout::BOX_HOEHE,
      WalzenLayout::BOX_RADIUS,
      Symbole::FELDFARBEN[symbol]
    );

    tft.drawRoundRect(
      x + WalzenLayout::BOX_OFFSET_X, y,
      WalzenLayout::BOX_BREITE, WalzenLayout::BOX_HOEHE,
      WalzenLayout::BOX_RADIUS,
      Farben::SYMBOL_RAHMEN
    );

    drawSymbol(x, y + WalzenLayout::SYMBOL_OFFSET_Y, symbol);
  }
}

// ==================================================
// 22. DISPLAY 1: WALZEN
// komplett = true loescht den Bildschirm (z. B. um Gewinnlinien zu
// entfernen). Fuer die Dreh-Animation reicht drawReel() einzelner Walzen.
// ==================================================

void drawSlot(bool komplett) {
  if (komplett) {
    tft.fillScreen(Farben::HINTERGRUND);
  }

  for (int i = 0; i < Spiel::ANZAHL_WALZEN; i++) {
    drawReel(i);
  }
}

// ==================================================
// 23. DISPLAY 2: INFORMATIONEN
// ==================================================

void infoDisplayAktualisieren() {
  tftInfo.fillScreen(Farben::HINTERGRUND);

  textZentriert(
    tftInfo, "VICE CITY SLOTS",
    InfoLayout::TITEL_Y, Farben::ROSA, InfoLayout::TITEL_GROESSE
  );

  tftInfo.drawFastHLine(
    InfoLayout::LINIE_X, InfoLayout::LINIE_Y_OBEN,
    InfoLayout::LINIE_BREITE, Farben::TITEL
  );

  tftInfo.setTextSize(InfoLayout::TEXTGROESSE);

  tftInfo.setTextColor(Farben::NORMAL);
  tftInfo.setCursor(InfoLayout::LABEL_X, InfoLayout::GUTHABEN_Y);
  tftInfo.print("Guthaben:");

  tftInfo.setTextColor(Farben::GUTHABEN);
  tftInfo.setCursor(InfoLayout::WERT_X, InfoLayout::GUTHABEN_Y);
  tftInfo.print(guthaben);

  tftInfo.setTextColor(Farben::NORMAL);
  tftInfo.setCursor(InfoLayout::LABEL_X, InfoLayout::EINSATZ_Y);
  tftInfo.print("Einsatz:");

  tftInfo.setCursor(InfoLayout::WERT_X, InfoLayout::EINSATZ_Y);
  tftInfo.print(Spiel::EINSATZ * Spiel::ANZAHL_GEWINNLINIEN);

  tftInfo.setCursor(InfoLayout::LABEL_X, InfoLayout::PRESET_Y);
  tftInfo.print("Preset:");

  tftInfo.setTextColor(Farben::PRESET);
  tftInfo.setCursor(InfoLayout::PRESET_X, InfoLayout::PRESET_Y);
  tftInfo.print(PresetConfig::PRESETS[PresetConfig::AKTIV].name);

  tftInfo.setTextColor(Farben::NORMAL);
  tftInfo.setCursor(InfoLayout::LABEL_X, InfoLayout::RTP_Y);
  tftInfo.print("RTP:");

  tftInfo.setTextColor(Farben::RTP);
  tftInfo.setCursor(InfoLayout::WERT_X, InfoLayout::RTP_Y);
  tftInfo.print(aktuelleRTP, 2);
  tftInfo.print("%");

  tftInfo.setTextColor(Farben::NORMAL);
  tftInfo.setCursor(InfoLayout::LABEL_X, InfoLayout::HAUSVORTEIL_Y);
  tftInfo.print("Hausvorteil:");

  tftInfo.setTextColor(Farben::HAUSVORTEIL);
  tftInfo.setCursor(InfoLayout::WERT_X, InfoLayout::HAUSVORTEIL_Y);
  tftInfo.print(100.0 - aktuelleRTP, 2);
  tftInfo.print("%");

  tftInfo.drawFastHLine(
    InfoLayout::LINIE_X, InfoLayout::LINIE_Y_UNTEN,
    InfoLayout::LINIE_BREITE, Farben::TITEL
  );

  tftInfo.setTextColor(Farben::TITEL);
  tftInfo.setCursor(InfoLayout::LABEL_X, InfoLayout::AUSZAHLUNGEN_Y);
  tftInfo.print("AUSZAHLUNGEN (3 gleiche)");

  // Wertvollstes Symbol zuerst
  for (int k = 0; k < Spiel::ANZAHL_SYMBOLE; k++) {
    int i = Spiel::ANZAHL_SYMBOLE - 1 - k;
    int y = InfoLayout::AUSZAHLUNGEN_START_Y + k * InfoLayout::AUSZAHLUNGEN_ABSTAND;

    tftInfo.setTextColor(Symbole::TEXTFARBEN[i]);
    tftInfo.setCursor(InfoLayout::LABEL_X, y);
    tftInfo.print(Symbole::NAMEN[i]);

    tftInfo.setTextColor(Farben::NORMAL);
    tftInfo.setCursor(InfoLayout::WERT_X, y);
    tftInfo.print(auszahlung[i]);
    tftInfo.print("x");
  }
}

// ==================================================
// 24. ZUFALLSSYMBOL (gewichtet)
// ==================================================

int zufallsSymbol() {
  int zufall = random(0, 100);
  int summe = 0;

  for (int i = 0; i < Spiel::ANZAHL_SYMBOLE; i++) {
    summe += Symbole::GEWICHTE[i];
    if (zufall < summe) {
      return i;
    }
  }

  return 0;
}

// ==================================================
// 25. STARTBILDSCHIRM
// ==================================================

void startBildschirm() {
  for (int i = 0; i < Spiel::ANZAHL_WALZEN; i++) {
    for (int j = 0; j < Spiel::SYMBOLE_PRO_WALZE; j++) {
      walzen[i][j] = zufallsSymbol();
    }
  }

  drawSlot(true);
}

// ==================================================
// 26. PRESET LADEN UND RTP BERECHNEN
// RTP je Linie = Summe ueber Symbole von p^3 * Auszahlung
// (drei unabhaengige Felder muessen gleich sein).
// ==================================================

void presetLaden() {
  if (PresetConfig::AKTIV >= PresetConfig::ANZAHL) {
    Serial.println("FEHLER: Ungueltiges Preset!");
    while (true) {}
  }

  if (Spiel::ANZAHL_GEWINNLINIEN < 1 ||
      Spiel::ANZAHL_GEWINNLINIEN > Spiel::MAX_GEWINNLINIEN) {
    Serial.println("FEHLER: Anzahl Gewinnlinien ungueltig!");
    while (true) {}
  }

  int gewichtSumme = 0;

  for (int i = 0; i < Spiel::ANZAHL_SYMBOLE; i++) {
    gewichtSumme += Symbole::GEWICHTE[i];
    auszahlung[i] = PresetConfig::PRESETS[PresetConfig::AKTIV].auszahlung[i];
  }

  if (gewichtSumme != 100) {
    Serial.println("FEHLER: Gewichte muessen 100 ergeben!");
    while (true) {}
  }

  float rtp = 0;

  for (int i = 0; i < Spiel::ANZAHL_SYMBOLE; i++) {
    float p = Symbole::GEWICHTE[i] / 100.0;
    rtp += p * p * p * auszahlung[i];
  }

  aktuelleRTP = rtp * 100.0;

  Serial.println();
  Serial.println("===== VICE CITY SLOTS =====");

  Serial.print("Preset: ");
  Serial.println(PresetConfig::PRESETS[PresetConfig::AKTIV].name);

  Serial.print("Aktive Gewinnlinien: ");
  Serial.println(Spiel::ANZAHL_GEWINNLINIEN);

  Serial.print("Einsatz pro Linie: ");
  Serial.println(Spiel::EINSATZ);

  Serial.print("Gesamteinsatz: ");
  Serial.println(Spiel::EINSATZ * Spiel::ANZAHL_GEWINNLINIEN);

  Serial.print("RTP: ");
  Serial.print(aktuelleRTP, 4);
  Serial.println(" %");

  Serial.print("Hausvorteil: ");
  Serial.print(100.0 - aktuelleRTP, 4);
  Serial.println(" %");

  Serial.println();
  Serial.println("Symbolverteilung:");

  for (int i = 0; i < Spiel::ANZAHL_SYMBOLE; i++) {
    Serial.print(Symbole::NAMEN[i]);
    Serial.print(": ");
    Serial.print(Symbole::GEWICHTE[i]);
    Serial.print("% | Auszahlung: ");
    Serial.print(auszahlung[i]);
    Serial.println("x");
  }

  Serial.println("===========================");
}

// ==================================================
// 27. GEWINNLINIEN ZEICHNEN (3 px breit, gut sichtbar)
// ==================================================

void gewinnlinienZeichnen() {
  for (int i = 0; i < Spiel::ANZAHL_GEWINNLINIEN; i++) {
    if (!gewinnLinie[i]) continue;

    int y[3];
    for (int w = 0; w < 3; w++) {
      y[w] = GewinnlinienConfig::SYMBOL_MITTEL_Y
           + GewinnlinienConfig::LINIEN[i][w] * GewinnlinienConfig::SYMBOL_ABSTAND_Y;
    }

    for (int d = -1; d <= 1; d++) {
      tft.drawLine(GewinnlinienConfig::X_LINKS, y[0] + d,
                   GewinnlinienConfig::X_MITTE, y[1] + d, Farben::GEWINNLINIE);
      tft.drawLine(GewinnlinienConfig::X_MITTE, y[1] + d,
                   GewinnlinienConfig::X_RECHTS, y[2] + d, Farben::GEWINNLINIE);
    }
  }
}

// ==================================================
// 28. GEWINNANIMATION
// ==================================================

void gewinnAnimation() {
  for (int blink = 0; blink < Animation::GEWINN_BLINKS; blink++) {
    gewinnlinienZeichnen();
    delay(Animation::GEWINN_ANZEIGE_DELAY);

    drawSlot(true);
    delay(Animation::GEWINN_PAUSE_DELAY);
  }

  // Zum Schluss Linien stehen lassen, damit man den Gewinn sieht
  gewinnlinienZeichnen();
}

// ==================================================
// 29. WALZEN DREHEN (flackerfrei: nur drehende Walzen neu zeichnen)
// ==================================================

void walzenDrehen() {
  // Alte Gewinnlinien entfernen
  drawSlot(true);

  for (int stopp = 0; stopp < Spiel::ANZAHL_WALZEN; stopp++) {

    for (int runde = 0; runde < Animation::WALZEN_DREHUNGEN; runde++) {
      for (int i = stopp; i < Spiel::ANZAHL_WALZEN; i++) {
        for (int j = 0; j < Spiel::SYMBOLE_PRO_WALZE; j++) {
          walzen[i][j] = zufallsSymbol();
        }
        drawReel(i);
      }

      delay(Animation::WALZEN_BASIS_DELAY + stopp * Animation::WALZEN_DELAY_PRO_STOPP);
    }

    for (int j = 0; j < Spiel::SYMBOLE_PRO_WALZE; j++) {
      walzen[stopp][j] = zufallsSymbol();
    }
    drawReel(stopp);

    delay(Animation::WALZEN_STOPP_DELAY);
  }
}

// ==================================================
// 30. GEWINN PRUEFEN
// ==================================================

void gewinnPruefen() {
  gesamtGewinn = 0;

  for (int i = 0; i < Spiel::MAX_GEWINNLINIEN; i++) {
    gewinnLinie[i] = false;
  }

  Serial.println();
  Serial.println("========= ERGEBNIS =========");

  // Zeilenweise ausgeben (so wie auf dem Display)
  for (int j = 0; j < Spiel::SYMBOLE_PRO_WALZE; j++) {
    Serial.print("[ ");
    for (int i = 0; i < Spiel::ANZAHL_WALZEN; i++) {
      Serial.print(Symbole::NAMEN[walzen[i][j]]);
      if (i < Spiel::ANZAHL_WALZEN - 1) {
        Serial.print(" | ");
      }
    }
    Serial.println(" ]");
  }

  Serial.println();

  for (int i = 0; i < Spiel::ANZAHL_GEWINNLINIEN; i++) {
    int symbol1 = walzen[0][GewinnlinienConfig::LINIEN[i][0]];
    int symbol2 = walzen[1][GewinnlinienConfig::LINIEN[i][1]];
    int symbol3 = walzen[2][GewinnlinienConfig::LINIEN[i][2]];

    if (symbol1 == symbol2 && symbol2 == symbol3) {
      gewinnLinie[i] = true;

      int gewinn = Spiel::EINSATZ * auszahlung[symbol1];
      gesamtGewinn += gewinn;

      Serial.print("GEWINN AUF LINIE ");
      Serial.print(i + 1);
      Serial.print(" (");
      Serial.print(Symbole::NAMEN[symbol1]);
      Serial.print("): ");
      Serial.println(gewinn);
    }
  }

  if (gesamtGewinn > 0) {
    guthaben += gesamtGewinn;

    Serial.println();
    Serial.println("*** GEWONNEN! ***");

    Serial.print("Gewinnende Linien: ");
    for (int i = 0; i < Spiel::ANZAHL_GEWINNLINIEN; i++) {
      if (gewinnLinie[i]) {
        Serial.print(i + 1);
        Serial.print(" ");
      }
    }
    Serial.println();

    Serial.print("Gesamtgewinn: ");
    Serial.println(gesamtGewinn);

    gewinnAnimation();
  } else {
    Serial.println("Leider kein Gewinn!");
  }

  Serial.println();
  Serial.print("Aktuelles Guthaben: ");
  Serial.println(guthaben);
  Serial.println("============================");

  infoDisplayAktualisieren();
}

// ==================================================
// 31. SPIEL STARTEN
// ==================================================

void spielStarten() {
  if (spielLaeuft) return;

  spielLaeuft = true;

  int gesamtEinsatz = Spiel::EINSATZ * Spiel::ANZAHL_GEWINNLINIEN;

  if (guthaben < gesamtEinsatz) {
    Serial.println();
    Serial.println("KEIN GUTHABEN MEHR!");
    spielLaeuft = false;
    return;
  }

  guthaben -= gesamtEinsatz;

  Serial.println();
  Serial.println("Spiel gestartet!");

  Serial.print("Aktive Gewinnlinien: ");
  Serial.println(Spiel::ANZAHL_GEWINNLINIEN);

  Serial.print("Gesamteinsatz: ");
  Serial.println(gesamtEinsatz);

  Serial.print("Guthaben nach Einsatz: ");
  Serial.println(guthaben);

  infoDisplayAktualisieren();

  walzenDrehen();

  gewinnPruefen();

  spielLaeuft = false;
}

// ==================================================
// 32. TCRT5000 INTERRUPT
// ==================================================

void muenzImpulsErkannt() {
  unsigned long jetzt = micros();

  // Ersten Impuls ebenfalls zulassen.
  if (letzterMuenzImpuls == 0 ||
      jetzt - letzterMuenzImpuls >= Muenzsystem::IMPULS_SPERRZEIT_US) {

    if (muenzImpulse < 65535) {
      muenzImpulse++;
    }

    letzterMuenzImpuls = jetzt;
  }
}

// ==================================================
// 33. MUENZEN VERARBEITEN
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
    Serial.println("===== MUENZEINWURF =====");

    Serial.print("Erkannte Impulse: ");
    Serial.println(anzahl);

    Serial.print("Neue Credits: ");
    Serial.println(neueCredits);

    Serial.print("Aktuelles Guthaben: ");
    Serial.println(guthaben);

    Serial.println("========================");

    infoDisplayAktualisieren();
  }
}

// ==================================================
// 34. TASTER MIT ENTPRELLUNG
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
// 35. SERIELLE KONSOLE
// ==================================================

void konsolenBefehl(char eingabe) {
  switch (toupper(eingabe)) {

    case Befehle::START:
      spielStarten();
      break;

    case Befehle::GUTHABEN:
      Serial.print("Guthaben: ");
      Serial.println(guthaben);
      break;

    case Befehle::HILFE:
      Serial.println();
      Serial.println("========= HILFE =========");
      Serial.println("S = Spiel starten");
      Serial.println("G = Guthaben");
      Serial.println("H = Hilfe");
      Serial.println("N = Neues Spiel");
      Serial.println("=========================");
      break;

    case Befehle::NEUES_SPIEL:
      guthaben = Spiel::START_GUTHABEN;

      Serial.println();
      Serial.println("Neues Spiel gestartet!");
      Serial.print("Guthaben: ");
      Serial.println(guthaben);

      startBildschirm();
      infoDisplayAktualisieren();
      break;

    case '\n':
    case '\r':
    case ' ':
      break;

    default:
      Serial.println("Unbekannter Befehl.");
      break;
  }
}

// ==================================================
// 36. SETUP
// ==================================================

void setup() {
  Serial.begin(Hardware::SERIAL_BAUD);

  pinMode(Hardware::SPI_PIN, OUTPUT);

  pinMode(Hardware::TFT1_CS, OUTPUT);
  pinMode(Hardware::TFT2_CS, OUTPUT);
  digitalWrite(Hardware::TFT1_CS, HIGH);
  digitalWrite(Hardware::TFT2_CS, HIGH);

  // Starttaster
  pinMode(Hardware::BUTTON_PIN, INPUT_PULLUP);

  // TCRT5000
  pinMode(Hardware::MUENZ_SENSOR_PIN, INPUT_PULLUP);

  // Interrupt fuer digitale Flanke
  attachInterrupt(
    digitalPinToInterrupt(Hardware::MUENZ_SENSOR_PIN),
    muenzImpulsErkannt,
    FALLING
  );

  // TFT 1
  tft.initR(INITR_BLACKTAB);
  tft.setRotation(Hardware::ROTATION);

  // TFT 2
  tftInfo.initR(INITR_BLACKTAB);
  tftInfo.setRotation(Hardware::ROTATION);

  tft.fillScreen(Farben::HINTERGRUND);
  tftInfo.fillScreen(Farben::HINTERGRUND);

  randomSeed(analogRead(Hardware::RANDOM_PIN));

  sternVorberechnen();

  presetLaden();

  startBildschirm();

  infoDisplayAktualisieren();

  Serial.println();
  Serial.println("================================");
  Serial.println("         VICE CITY SLOTS");
  Serial.println("================================");
  Serial.println("Startknopf druecken zum Spielen.");
  Serial.println("Muenze einwerfen fuer Credits.");
  Serial.println();
  Serial.println("Konsolenbefehle:");
  Serial.println("S = Spiel starten");
  Serial.println("G = Guthaben anzeigen");
  Serial.println("H = Hilfe");
  Serial.println("N = Neues Spiel");
  Serial.println("================================");
}

// ==================================================
// 37. HAUPTPROGRAMM
// ==================================================

void loop() {
  tasterPruefen();

  muenzenVerarbeiten();

  if (Serial.available() > 0) {
    char eingabe = Serial.read();
    konsolenBefehl(eingabe);
  }
}

// ==================================================
// symbole_zeichnen.h - Zeichenfunktionen der Walzensymbole
//
// Wird NUR vom Sprite-Generator (werkzeuge/sprite_generator.cpp) auf dem
// PC benutzt. Der Generator zeichnet damit jedes Symbol einmal und legt
// das fertige Bild als RGB565-Daten in V12/sprites.h ab. Der Arduino
// kopiert diese Bilder nur noch aus dem Flash - das ist viel schneller
// als jedes Mal Dreiecke und Kreise zu berechnen.
// Wer ein Symbol aendern will: hier aendern, Generator neu laufen lassen.
// ==================================================
#pragma once
#include <Adafruit_GFX.h>
#include <math.h>

constexpr uint16_t rgb(uint8_t r, uint8_t g, uint8_t b) {
  return (uint16_t)(((r & 0xF8) << 8) | ((g & 0xFC) << 3) | (b >> 3));
}

namespace Farben {
  constexpr uint16_t SCHWARZ = 0x0000;
  constexpr uint16_t WEISS = 0xFFFF;
  constexpr uint16_t GELB = 0xFFE0;
  constexpr uint16_t HELLGRAU = rgb(192, 192, 192);
  constexpr uint16_t MITTELGRAU = rgb(123, 125, 123);
  constexpr uint16_t DUNKELGRAU = rgb(57, 60, 57);
  constexpr uint16_t SCHATTEN_BODEN = rgb(205, 205, 210);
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
  constexpr uint16_t GOLD = rgb(224, 160, 0);
  constexpr uint16_t STERN_RAND = rgb(96, 48, 0);
  constexpr uint16_t GELDGRUEN = rgb(0, 204, 0);
  constexpr uint16_t GELDDUNKEL = rgb(0, 96, 0);
  constexpr uint16_t NACHT = rgb(16, 0, 48);
  constexpr uint16_t SYMBOL_HINTERGRUND = WEISS;
}

namespace Symbole {
  constexpr uint8_t PISTOLE = 0;
  constexpr uint8_t AUTO = 1;
  constexpr uint8_t STERN = 2;
  constexpr uint8_t DOLLAR = 3;
  constexpr uint8_t VI = 4;
  constexpr uint8_t ANZAHL = 5;

  const uint16_t FELDFARBEN[ANZAHL] = {
    Farben::SYMBOL_HINTERGRUND, Farben::SYMBOL_HINTERGRUND,
    Farben::SYMBOL_HINTERGRUND, Farben::SYMBOL_HINTERGRUND,
    Farben::NACHT
  };
}

inline uint16_t mischFarbe(uint8_t r1, uint8_t g1, uint8_t b1,
                           uint8_t r2, uint8_t g2, uint8_t b2, uint8_t t) {
  uint8_t r = r1 + ((int32_t)(r2 - r1) * t) / 255;
  uint8_t g = g1 + ((int32_t)(g2 - g1) * t) / 255;
  uint8_t b = b1 + ((int32_t)(b2 - b1) * t) / 255;
  return rgb(r, g, b);
}

inline uint16_t sonnenuntergang(uint8_t t) {
  if (t < 128) return mischFarbe(255, 170, 0, 255, 40, 150, t * 2);
  return mischFarbe(255, 40, 150, 150, 0, 220, (t - 128) * 2);
}

static int16_t sternX[10];
static int16_t sternY[10];

inline void sternVorberechnen() {
  for (int i = 0; i < 10; i++) {
    float winkel = -M_PI / 2 + i * M_PI / 5;
    float radius = (i % 2 == 0) ? 15.0f : 6.2f;
    sternX[i] = (int16_t)lround(cos(winkel) * radius);
    sternY[i] = (int16_t)lround(sin(winkel) * radius);
  }
}

inline void polygonFuellen(Adafruit_GFX &g, int x, int y,
                           const int8_t punkte[][2], uint8_t anzahl, uint16_t farbe) {
  for (uint8_t i = 1; i + 1 < anzahl; i++) {
    g.fillTriangle(x + punkte[0][0], y + punkte[0][1],
                   x + punkte[i][0], y + punkte[i][1],
                   x + punkte[i + 1][0], y + punkte[i + 1][1], farbe);
  }
}

// ==================================================
// 14. PISTOLE (schwarz) - niedrigster Wert
// ==================================================

inline void zeichnePistole(Adafruit_GFX &g, int x, int y) {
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

inline void zeichneRad(Adafruit_GFX &g, int x, int y) {
  g.fillCircle(x, y, 5, Farben::REIFEN);
  g.fillCircle(x, y, 3, Farben::FELGE);

  // Speichen und Nabe
  g.drawFastHLine(x - 2, y, 5, Farben::MITTELGRAU);
  g.drawFastVLine(x, y - 2, 5, Farben::MITTELGRAU);
  g.drawPixel(x, y, Farben::DUNKELGRAU);
}

inline void zeichneAuto(Adafruit_GFX &g, int x, int y) {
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

inline void zeichneStern(Adafruit_GFX &g, int x, int y) {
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

inline void dollarForm(Adafruit_GFX &g, int x, int y, uint16_t farbe, uint16_t hg) {
  g.fillCircle(x, y - 6, 8, farbe);
  g.fillCircle(x, y - 6, 4, hg);
  g.fillRect(x + 1, y - 5, 9, 4, hg);

  g.fillCircle(x, y + 6, 8, farbe);
  g.fillCircle(x, y + 6, 4, hg);
  g.fillRect(x - 9, y + 2, 9, 4, hg);

  g.fillRect(x - 4, y - 2, 9, 4, farbe);
  g.fillRect(x - 1, y - 17, 3, 35, farbe);
}

inline void zeichneDollar(Adafruit_GFX &g, int x, int y) {
  dollarForm(g, x + 1, y + 1, Farben::GELDDUNKEL, Farben::SYMBOL_HINTERGRUND);
  dollarForm(g, x, y, Farben::GELDGRUEN, Farben::SYMBOL_HINTERGRUND);
}

// ==================================================
// 18. "VI" - seltenstes Symbol
// ==================================================

inline void viForm(Adafruit_GFX &g, int x, int y, bool verlauf, uint16_t farbe) {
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

inline void zeichneVI(Adafruit_GFX &g, int x, int y) {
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

inline void drawSymbol(Adafruit_GFX &g, int x, int y, uint8_t symbol) {
  switch (symbol) {
    case Symbole::PISTOLE: zeichnePistole(g, x, y); break;
    case Symbole::AUTO:    zeichneAuto(g, x, y);    break;
    case Symbole::STERN:   zeichneStern(g, x, y);   break;
    case Symbole::DOLLAR:  zeichneDollar(g, x, y);  break;
    case Symbole::VI:      zeichneVI(g, x, y);      break;
  }
}


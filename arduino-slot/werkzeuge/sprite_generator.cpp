// ==================================================
// Sprite-Generator fuer VICE CITY SLOTS (laeuft auf dem PC, nicht auf dem Arduino)
//
// Zeichnet jedes Symbol mit der echten Adafruit-GFX-Bibliothek und schreibt
// die fertigen RGB565-Bilder nach ../V12/sprites.h (PROGMEM).
//
// Bauen und starten (Linux/macOS, Pfad zur Adafruit-GFX-Library anpassen):
//   GFX=/pfad/zu/Adafruit-GFX-Library/src
//   g++ -std=gnu++14 -w -DARDUINO=100 -include host-shim/Arduino.h \
//       -Ihost-shim -I$GFX sprite_generator.cpp $GFX/Adafruit_GFX.cpp -o sprite_generator
//   ./sprite_generator ../V12/sprites.h
// ==================================================
#include "Arduino.h"
#include "../V12/symbole_zeichnen.h"
#include <stdio.h>

constexpr int GW = 48, GH = 37;      // grosses Feld (Walze)
constexpr int KW = 20, KH = 15;      // kleines Symbol (Gewinntabelle)
constexpr uint16_t TRANSPARENT = 0xF81F;

static void rgbAus(uint16_t c, float &r, float &g, float &b) {
  r = ((c >> 11) & 31) * 255.0f / 31; g = ((c >> 5) & 63) * 255.0f / 63; b = (c & 31) * 255.0f / 31;
}

int main(int argc, char** argv) {
  const char* ziel = argc > 1 ? argv[1] : "sprites.h";
  FILE* f = fopen(ziel, "w");
  if (!f) { perror(ziel); return 1; }

  sternVorberechnen();
  GFXcanvas16 gross(GW, GH), voll(GW, GH);

  fprintf(f, "// AUTOMATISCH ERZEUGT von werkzeuge/sprite_generator.cpp - nicht von Hand aendern.\n");
  fprintf(f, "#pragma once\n#include <Arduino.h>\n\n");
  fprintf(f, "constexpr uint8_t SPRITE_BREITE = %d;\nconstexpr uint8_t SPRITE_HOEHE = %d;\n", GW, GH);
  fprintf(f, "constexpr uint8_t MINI_BREITE = %d;\nconstexpr uint8_t MINI_HOEHE = %d;\n", KW, KH);
  fprintf(f, "constexpr uint16_t MINI_TRANSPARENT = 0x%04X;\n\n", TRANSPARENT);

  fprintf(f, "const uint16_t SPRITE_GROSS[%d][%d] PROGMEM = {\n", Symbole::ANZAHL, GW * GH);
  uint16_t mini[Symbole::ANZAHL][KW * KH];

  for (uint8_t s = 0; s < Symbole::ANZAHL; s++) {
    // Walzenfeld: abgerundeter Hintergrund, Ecken schwarz
    gross.fillScreen(0);
    gross.fillRoundRect(0, 0, GW, GH, 4, Symbole::FELDFARBEN[s]);
    drawSymbol(gross, GW / 2, 18, s);

    fprintf(f, "  { // Symbol %d\n   ", s);
    for (int i = 0; i < GW * GH; i++) {
      fprintf(f, "0x%04X,%s", gross.getBuffer()[i], (i % 16 == 15) ? "\n   " : "");
    }
    fprintf(f, "\n  },\n");

    // Kleines Symbol: Flaeche mitteln (Supersampling) aus einem Feld ohne Ecken
    voll.fillScreen(Symbole::FELDFARBEN[s]);
    drawSymbol(voll, GW / 2, 18, s);
    for (int ty = 0; ty < KH; ty++) {
      for (int tx = 0; tx < KW; tx++) {
        float r = 0, g = 0, b = 0; int n = 0;
        for (int sy = 0; sy < 4; sy++) for (int sx = 0; sx < 4; sx++) {
          int x = (int)((tx + (sx + 0.5f) / 4) * GW / KW);
          int y = (int)((ty + (sy + 0.5f) / 4) * GH / KH);
          float rr, gg, bb; rgbAus(voll.getBuffer()[y * GW + x], rr, gg, bb);
          r += rr; g += gg; b += bb; n++;
        }
        uint16_t c = rgb((uint8_t)(r / n + 0.5f), (uint8_t)(g / n + 0.5f), (uint8_t)(b / n + 0.5f));
        if (c == TRANSPARENT) c ^= 1;
        mini[s][ty * KW + tx] = c;
      }
    }
    // Abgerundete Ecken (je 3 Pixel) transparent
    const int ecke[3][2] = {{0, 0}, {1, 0}, {0, 1}};
    for (auto &e : ecke) {
      mini[s][e[1] * KW + e[0]] = TRANSPARENT;
      mini[s][e[1] * KW + (KW - 1 - e[0])] = TRANSPARENT;
      mini[s][(KH - 1 - e[1]) * KW + e[0]] = TRANSPARENT;
      mini[s][(KH - 1 - e[1]) * KW + (KW - 1 - e[0])] = TRANSPARENT;
    }
  }
  fprintf(f, "};\n\n");

  fprintf(f, "const uint16_t SPRITE_MINI[%d][%d] PROGMEM = {\n", Symbole::ANZAHL, KW * KH);
  for (uint8_t s = 0; s < Symbole::ANZAHL; s++) {
    fprintf(f, "  {\n   ");
    for (int i = 0; i < KW * KH; i++) fprintf(f, "0x%04X,%s", mini[s][i], (i % 16 == 15) ? "\n   " : "");
    fprintf(f, "\n  },\n");
  }
  fprintf(f, "};\n");
  fclose(f);
  printf("geschrieben: %s\n", ziel);
  return 0;
}

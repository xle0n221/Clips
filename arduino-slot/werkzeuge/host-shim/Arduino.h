#pragma once
#include <stdint.h>
#include <stdlib.h>
#include <string.h>
#include <math.h>
#include <ctype.h>
#include <stdio.h>
class __FlashStringHelper; class String{public: const char* c_str() const {return "";} unsigned length() const {return 0;}};
#include "Print.h"
#define PROGMEM
#define pgm_read_byte(a) (*(const uint8_t*)(a))
#define pgm_read_word(a) (*(const uint16_t*)(a))
#define pgm_read_dword(a) (*(const uint32_t*)(a))
#define pgm_read_pointer(a) (*(void* const*)(a))
#define LOW 0
#define HIGH 1
#define OUTPUT 1
#define INPUT_PULLUP 2
#define FALLING 2
#define A0 54
#ifndef PI
#define PI 3.14159265358979f
#endif
typedef bool boolean;
template<class T> T _min(T a, T b){return a<b?a:b;}
inline void delay(unsigned long){}
inline unsigned long millis(){return 0;} inline unsigned long micros(){return 0;}
inline long random(long a,long b){return a+rand()%(b-a);} inline void randomSeed(unsigned long s){srand(s);}
inline int analogRead(int){return 0;} inline int digitalRead(int){return 1;}
inline void pinMode(int,int){} inline void digitalWrite(int,int){}
inline int digitalPinToInterrupt(int p){return p;} inline void attachInterrupt(int,void(*)(),int){}
inline void noInterrupts(){} inline void interrupts(){}
struct SerialT : Print { void begin(long){} int available(){return 0;} int read(){return -1;} size_t write(uint8_t c){ return 1;} };
static SerialT Serial;
#ifndef min
#define min(a,b) ((a)<(b)?(a):(b))
#define max(a,b) ((a)>(b)?(a):(b))
#endif
#ifndef _swap_int16_t
#endif
#define radians(d) ((d)*PI/180.0)
#define degrees(r) ((r)*180.0/PI)

#define F(s) (reinterpret_cast<const __FlashStringHelper*>(s))
inline char* ltoa(long v, char* b, int){ sprintf(b,"%ld",v); return b; }

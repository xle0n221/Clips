class __FlashStringHelper;
#pragma once
#include <stdint.h>
#include <stddef.h>
#include <stdio.h>
#include <string.h>
class Print { public:
 virtual size_t write(uint8_t)=0;
 virtual ~Print(){}
 size_t print(const char*s){size_t n=0;while(*s)n+=write(*s++);return n;}
 size_t print(const __FlashStringHelper*s){return print((const char*)s);}
 size_t print(char c){return write(c);}
 size_t print(long v){char b[24];snprintf(b,24,"%ld",v);return print((const char*)b);}
 size_t print(int v){return print((long)v);}
 size_t print(unsigned int v){return print((long)v);}
 size_t print(double v,int d=2){char b[32];snprintf(b,32,"%.*f",d,v);return print((const char*)b);}
 template<class T> size_t println(T v){size_t n=print(v);return n+print("\n");}
 template<class T> size_t println(T v,int d){size_t n=print(v,d);return n+print("\n");}
 size_t println(){return print("\n");}
};

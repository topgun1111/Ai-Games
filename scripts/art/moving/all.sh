#!/bin/sh
# Bütün son çekimler (iki çekirdekte yaklaşık bir saat). sh all.sh CIKTI  — yarıda kalırsa eşya çekimleri kaldığı yerden sürer.
set -e; cd "$(dirname "$0")"; o=$1
[ -f $o/plate.png ] || python3 render.py $o plate 2160 64
[ -f $o/yard.png ] || python3 render.py $o yard 1240 48
[ -f $o/s/logo.png ] || CORBEN=${CORBEN:-/home/claude/mv/corben.ttf} python3 render.py $o/s sprites 1 48
python3 render.py $o mask 2160 12
python3 render.py $o items 2160 32

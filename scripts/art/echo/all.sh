#!/bin/sh
# Bütün son çekimler; biten dosyayı atlar. Kullanım: FONT=corben.ttf PY=python sh all.sh CEKIMLER
mkdir -p "$1"; P=${PY:-python3}
$P cave.py "$1" sprites 560 48
for j in room1 room2 room3 exit; do [ -f "$1/$j.png" ] || $P cave.py "$1" $j 1600 20; [ -f "$1/$j-tall.png" ] || $P cave.py "$1" $j-tall 900 20; done
echo ALLDONE

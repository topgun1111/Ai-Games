#!/bin/sh
# Bütün son çekimler; biten dosyayı atlar: PY=python sh all.sh CEKIMLER
P=${PY:-python3}; mkdir -p "$1/hall" "$1/folk"
$P folk.py "$1/folk" 400 18
for a in "wide day" "wide night" "tall day" "tall night"; do set -- "$1" $a; [ -f "$1/hall/$2-$3.png" ] || $P hall.py "$1/hall" $2 $3 $([ $2 = wide ] && echo 1600 || echo 960) 18; done
for a in 2 3 4; do for b in "wide day" "wide night" "tall day" "tall night"; do set -- "$1" $b; [ -f "$1/hall/$2-$3-$a.png" ] || $P hall.py "$1/hall" $2 $3 $([ $2 = wide ] && echo 1600 || echo 960) 14 $a; done; done
$P hall.py "$1/hall" meta; echo ALLDONE

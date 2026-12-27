#!/bin/sh
# Bütün son çekimler; biten dosyalar atlanır, yarıda kalırsa sürer. sh all.sh CIKTI   (BEVAN=bevan.ttf)
cd "$(dirname "$0")"; H=${HEAVY:-}
for k in engine,driver,wheel wagon_r,wagon_b,wagon_g wagon_y,wagon_o wagon_p wagon_w,wagon_n,hook,van toy_b,toy_d,toy_f,toy_p toy_r,toy_o,toy_c,toy_e,track,buffer cloud,puff,balloon,logo tunnel,bridge; do $H python3 sprites.py "$1" 1 32 $k; done
for k in village farm forest river mountains autumn seaside city finale; do $H python3 land.py "$1" 72 20 $k; done

#!/bin/sh
# Bütün son çekimler (hayvanlar biten dosyayı atlar): PY=python sh all.sh CEKIMLER
P=${PY:-python3}; $P animals.py "$1/zoo" 440 18; $P stadium.py "$1/st" props 0 24; $P stadium.py "$1/st" wide 1600 16; $P stadium.py "$1/st" tall 960 16; echo ALLDONE

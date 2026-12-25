#!/bin/sh
# Bütün son çekimler (iki çekirdekte bir saatten uzun).  sh all.sh CIKTI   Yarıda kalırsa kaldığı yerden sürer.
# Her Blender işi ayrı ayrı kilit alır: aynı bilgisayardaki başka çekimlerle sırayla çalışır, bellek yetmezliği olmaz.
cd "$(dirname "$0")"; o=$1; mkdir -p "$o"
r() { flock /tmp/render.lock python3 render.py "$@" || { echo "OLMADI: $*"; exit 1; }; }
export CORBEN=${CORBEN:-/home/claude/mv/corben.ttf}
[ -f "$o/plate.png" ] || r "$o" plate 2160 48
things="robot teddy-bear hat book camera clock lamp plant guitar umbrella picture"
for i in $things; do r "$o" mask 2160 12 $i; done
[ -f "$o/s/logo.png" ] || r "$o/s" sprites 1 40
[ -f "$o/yard.png" ] || r "$o" yard 1240 40
for i in $things; do r "$o" items 2160 28 $i; done
echo HEPSI BITTI

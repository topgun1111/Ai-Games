#!/bin/sh
# Bütün son çekimler; yarıda kalırsa kaldığı yerden sürer.  sh all.sh CIKTI   (TITAN: Titan One ttf)
# Her iş ayrı kilit alır: aynı bilgisayardaki başka çekimlerle sırayla çalışır.
cd "$(dirname "$0")"; o=$1; mkdir -p "$o"; Q=${QUEUE:-flock /tmp/render.lock}; : "${TITAN:?Titan One ttf gerekli}"
for i in body_pear,body_ball body_bean,body_gum arm,leg,tail_long,tail_short,ear horn,nose,hair_spike,hair_curl,hair_mop eye,lid,iris,tooth c_open,c_oh,c_grump,m_open,m_oh,m_grump,m_smile,m_sad,m_tongue; do
  [ -f "$o/p_$i.ok" ] || { $Q python3 parts.py "$o/p" 240 28 $i && touch "$o/p_$i.ok"; }
done
[ -f "$o/s.ok" ] || { $Q python3 render.py "$o" sprites 1 40 && $Q python3 render.py "$o" sprites 1 160 dome && touch "$o/s.ok"; }
for v in "wide 2100 26" "tall 1000 26" "party 1900 20" "party_tall 900 20"; do set -- $v
  for k in 0 1; do [ -f "$o/$1.$k.png" ] || $Q python3 render.py "$o" plate $v $k/2; done
done
echo HEPSI BITTI

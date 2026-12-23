// Dünyaların arka planı. CSS yerine canvas'a çizilir: bazı telefon tarayıcıları (Vivaldi) koyu modda CSS renklerini
// ters çeviriyor, o zaman yolun sonu simsiyah kalıyor ve yeni gelen parçalar göze batıyordu. Çizilen piksellere dokunmazlar.
// Ufuk rengi themes.js içindeki sis (fog) rengiyle uyumlu olmalı; uzaktaki parçalar bu sayede yumuşak belirir.
const skies={
 street:[[0,'#40b6ff'],[.5,'#cff7ff'],[.505,'#78cf83'],[1,'#387f95']],
 school:[[0,'#fff0cc'],[1,'#fff0cc']],
 sky:[[0,'#2f8dff'],[.55,'#b8dbff'],[1,'#e9f5ff']],
 festival:[[0,'#0d0b33'],[.6,'#211f52'],[1,'#3b2c6b']],
 forest:[[0,'#7fd0f2'],[.52,'#d4f0bd'],[1,'#8fcb5c']],
}
const evening=[[0,'#15124a'],[.6,'#383d7a'],[1,'#5b4a8f']]
const stars={festival:[[8,12,2],[27,22,1.5],[44,6,2],[66,17,1.5],[88,8,2]],evening:[[12,14,2],[34,7,1.5],[58,18,2],[81,9,1.5],[92,25,2]]}
export function createSky(canvas){
 const c=canvas.getContext('2d');let theme='street',night=0,shown=0,timer=0
 function fill(stops,dots){
  const w=canvas.width,h=canvas.height,g=c.createLinearGradient(0,0,0,h)
  for(const [at,colour] of stops)g.addColorStop(at,colour)
  c.fillStyle=g;c.fillRect(0,0,w,h);c.fillStyle='#fff'
  for(const [x,y,r] of dots??[]){c.beginPath();c.arc(x*w/100,y*h/100,r,0,7);c.fill()}
 }
 function draw(){
  c.globalAlpha=1;fill(skies[theme],stars[theme])
  if(shown>0){c.globalAlpha=shown;fill(evening,stars.evening);c.globalAlpha=1}
 }
 function resize(){canvas.width=innerWidth;canvas.height=innerHeight;draw()}
 addEventListener('resize',resize);resize()
 return {
  set(id){theme=id;night=shown=0;clearInterval(timer);draw()},
  /** Gökyüzü haftası: 0 gündüz, 1 gece. Yavaşça kararır. */
  evening(p){
   if(p===night)return
   night=p;clearInterval(timer)
   timer=setInterval(()=>{const d=night-shown;shown=Math.abs(d)<.012?night:shown+Math.sign(d)*.012;draw();if(shown===night)clearInterval(timer)},50)
  },
 }
}

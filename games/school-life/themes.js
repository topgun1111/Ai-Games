// Beş bölümün manzarası ve engelleri. Yol, şerit ve ölçüler ortaktır; oyun kuralları değişmez.
// Sokak bölümü özgün oyunun sahnesidir. Her `section` 16 birim uzunluğundadır ve üç çeşidi vardır (k=0,1,2).
import {ink,white,red,gold,turq,wood,half} from './kit'

// ---- Ortak yol çizimi ----
function road({box},c,edge,line,walk,ground){
 box(ground,0,-.26,25,130,.4,95);box(c,0,-.11,25,10,.22,92)
 for(const s of [-1,1]){box(edge,4.82*s,.005,25,.37,.01,92);box(line,4.48*s,.012,25,.105,.016,92);box(walk,5.93*s,0,25,2,.22,92)}
}
const dashes=({box},c)=>{for(const s of [-1,1])for(let i=1;i<8;i+=2)box(c,1.5*s,.012,i*2-7,.1,.018,1.7)}
const sides=f=>{for(const s of [-1,1])f(s,n=>n*s)}

const street={
 fog:[.75,.91,1],near:12,far:71,sky:.84,ground:[.57,.55,.71],sun:[1,.92,.8],power:.76,
 hills(kit){const {box,ball,bush}=kit
 box('86d448',0,-.26,25,130,.4,95)
 box('616c8e',0,-.11,25,10,.22,92)
 for(const s of [-1,1]){
  box('454e73',4.82*s,.005,25,.37,.01,92)
  box(white,4.48*s,.012,25,.105,.016,92)
  box('ffd59b',5.93*s,0,25,2,.22,92)
  for(let i=0;i<7;i++)bush(['469ea1','58b895','5cbb80'][i%3],s*(2+i*6),0,46-i*1.9,13,11+i%4*5,15)
  for(let i=0;i<4;i++)for(let j=-2;j<=2;j++)ball('ffffff',s*(5+i*8)+j*1.5,7+i%3*3-.35*Math.abs(j),33-i*4,4,3-Math.abs(j),3)
 }
 },
 section(kit,k){const {box,ball,bush,tube,cone}=kit
  for(const s of [-1,1]){
   const X=n=>n*s
   for(let i=0;i<8;i++){
    box(i%2?white:red,X(5),.07,i*2-7,.34,.32,2)
    box('d4a778',X(6),.115,i*2-7,1.65,.01,.034)
    if(i%2)box('fff1bf',X(1.5),.012,i*2-7,.10,.018,1.7)
    box('f4dfb5',X(7.9),.59,i*2-7,.19,1.38,.22)
    bush(['4aaa46','62bd38','2ea660'][i%3],X(7.35),.36,i*2-7,1.25,1.35,2.8)
    for(let j=0;j<3;j++)ball([white,'ff5881',gold][(j+i)%3],X(6.94),.84+j%2*.12,i*2-7+j*.42,.22,.23,.25)
   }
   for(let y of [.5,1.05])box(white,X(7.9),y,0,.13,.16,16)
   for(const z of [-5,3]){
    const x=X(6.54),h=3.1+((z+5)/8+k)%3*.44
    ball('c49667',x,.122,z,1.64,.01,3.5)
    tube(wood,x,h/2,z,.42,h,.42)
    tube(wood,x-.38,h*.72,z,.22,1.4,.22,.64)
    bush('25894f',x,h,z,3,3.4,3)
    bush(k===1?'ff937e':'67c835',x+.1,h+.75,z,3.35,3.2,3.12)
    bush(k===1?'ffba82':'98dc34',x-.72,h+.25,z-.55,2.3,2.44,2.16)
    bush(k===1?'fa6b58':'44b635',x+.8,h-.12,z-.6,2,2.08,2)
   }
   const wall=['f79445','ffcd69','fb7864'][(k+(s+1)/2)%3]
   const H=6+k%2*2.6
   box(wall,X(14),H/2,0,7,H,13)
   for(let i=0;i<3;i++){
    const y=H+i*.48
    box(i?red:ink,X(14),y,0,8-i*1.4,.53,14-i*1.4)
   }
   for(let j=0;j<2+k%2;j++){
    box(white,X(10.35),2.85+j*2.6,0,.34,.24,13)
    for(let i=-2;i<=2;i++){
     const z=i*2.48,y=1.63+j*2.6
     box(white,X(10.43),y,z,.23,2,1.8)
     box('24517a',X(10.29),y,z,.09,1.72,1.54)
     box('63bfe6',X(10.22),y-.22,z,.07,1.12,1.46)
     box(white,X(10.16),y,z,.09,1.8,.09)
    }
   }
   tube('264865',X(5.58),1.88,-1,.13,3.65,.13)
   tube(ink,X(5.58),.46,-1,.32,.72,.32)
   ball('ffef9f',X(5.58),3.8,-1,.66,.83,.66)
   tube(ink,X(5.58),4.16,-1,.75,.13,.75)
   box(k===1?red:turq,X(5.58),2.57,-1.12,.93,1.4,.1)
   box(white,X(5.58),2.64,-1.19,.48,.48,.04,.785)
  }
  if(k!==1)for(let i=-9;i<=9;i++){
    const x=i*.58,y=10.3+x*x*.036
    box(ink,x,y,6,.61,.038,.05,x*.07)
    cone([red,gold,turq,white][(i+9)%4],x,y-.31,6,.68,.63,.08,Math.PI+x*.07)
  }
 },
 cone({box,tube}){
 box('30365c',0,.07,0,1.35,.14,1.35)
 for(const [c,y,w] of [['ff6a13',.32,.98],[white,.6,.78],['ff6a13',.86,.6],[white,1.1,.42],['ff6a13',1.3,.28]])tube(c,0,y,0,w,.29,w)
 },
 wall({box,ball}){
 for(const q of [-1,1]){box('30365c',q*.95,.12,0,.3,.24,.95);box('54608f',q*.95,1.05,0,.17,2.05,.17);ball(gold,q*.95,2.15,0,.34,.34,.34)}
 for(const y of [.72,1.5])for(let i=0;i<6;i++)box(i%2?white:red,(i-2.5)*.4,y,-.04,.4,.52,.16)
 },
 ball({ball}){
 ball('ffffff',0,0,0,1.5,1.5,1.5)
 for(const [x,y,z] of [[0,1,0],[0,-1,0],[.9,.42,0],[-.9,.42,0],[0,.42,.9],[0,.42,-.9],[.64,-.42,.64],[-.64,-.42,.64],[.64,-.42,-.64],[-.64,-.42,-.64]]){
  const l=Math.hypot(x,y,z);ball(ink,x/l*.63,y/l*.63,z/l*.63,.44,.44,.44)
 }
 },
}

// ---- 2: okul koridoru ----
const bookish=['eb3a38','ffb013','2f8cff','2fb36a','8a4df0','ff7a1a','fff6dc']
const school={
 fog:[1,.94,.8],near:26,far:80,sky:.93,ground:[.74,.7,.66],sun:[1,.95,.85],power:.5,door:true,
 hills(kit){const {box}=kit
  box('d9b98a',0,-.11,25,16,.22,95)
  for(const s of [-1,1]){
   box('2f7f9b',4.75*s,.006,25,.3,.01,92);box('fff6dc',4.45*s,.008,25,.1,.012,92)
   box('9ed8d6',8*s,6,25,.4,12,95);box('3a8fa6',7.75*s,1.3,25,.2,2.6,95);box('fff6dc',7.68*s,2.7,25,.26,.2,95);box('27647a',7.66*s,.22,25,.3,.44,95)
  }
  box('fdf3dc',0,12,25,17,.3,95)
 },
 section(kit,k){const {box,ball,bush,tube}=kit
  for(let i=0;i<8;i++)for(let j=0;j<5;j++)if((i+j)%2)box('e8cfa3',(j-2)*1.8,.003,i*2-7,1.8,.008,2)
  dashes(kit,'fff6dc')
  // Tavan lambaları ve kirişler
  for(const z of [-4,4]){kit.glow(()=>box('fffbe8',0,11.68,z,4.4,.12,.8));box('ffffff',0,11.78,z,5,.2,1.2)}
  box('3a8fa6',0,11.4,-7.9,16,.9,.5)
  sides((s,X)=>{
   const side=(k+(s+1)/2)%3
   if(side===0){ // dolaplar
    for(let i=0;i<9;i++){
     const z=i*1.1-6.6,c=['2f8cff','ffb013','ff6a6a'][i%3]
     box(c,X(7.05),2.05,z,1.1,3.9,1.04);box(ink,X(6.5),2.05,z+.52,.06,3.8,.05)
     for(let v=0;v<3;v++)box('1f3f73',X(6.48),3.4-v*.2,z,.05,.07,.55)
     ball('fff6dc',X(6.46),2.1,z-.32,.12,.3,.12)
    }
    for(const [z,c] of [[-5,'ff5b93'],[-1,'2fb36a'],[2,'8a4df0']]){box(c,X(7),4.25,z,.8,.5,.9);box('fff6dc',X(6.6),4.2,z,.05,.25,.6)}
   }
   if(side===1){ // kütüphane rafları
    box('8a4a2b',X(7.2),2.6,0,1,5.2,13);
    for(let r=0;r<4;r++){
     box('b8683c',X(6.75),.35+r*1.25,0,.5,.14,12.8)
     for(let i=0;i<22;i++){const h=.62+(i*7+r*3)%5*.08;box(bookish[(i*3+r)%7],X(6.68),.44+r*1.25+h/2,i*.56-5.9,.42,h,.36+(i%3)*.05)}
    }
    ball('54b7ff',X(6.9),5.75,-3,1.1,1.1,1.1);bush('3f9b46',X(6.9),5.4,-3,.6,.5,.6);tube('8a4a2b',X(6.9),5.25,-3,.5,.12,.5)
    tube('c65a2e',X(6.4),.4,7,.75,.8,.75);bush('3fae4c',X(6.4),1.4,7,1.35,1.6,1.35)
   }
   if(side===2){ // sınıf kapısı, pano, saat
    box('8a4a2b',X(7.62),2.6,-4,.3,5.2,3.2);box('e58a3c',X(7.5),2.45,-4,.3,4.7,2.6);box('bff0ff',X(7.38),3.4,-4,.2,1.5,1.5);ball(gold,X(7.3),2.3,-3,.22,.22,.22)
    box('a3602f',X(7.6),4.3,2.6,.2,3.4,6.6);box('e8b36b',X(7.52),4.3,2.6,.2,3,6.2)
    for(let i=0;i<8;i++)box(bookish[i%7],X(7.4),4.95-(i>3)*1.35,2.6+(i%4-1.5)*1.5,.08,.95,1.05,0,0,(i%3-1)*.09)
    tube('ffffff',X(7.5),7,-4,1.5,.16,1.5,half);tube(ink,X(7.45),7,-4,1.7,.14,1.7,half);box(ink,X(7.38),7.2,-4,.06,.55,.09);box(red,X(7.38),7,-3.8,.06,.08,.45)
    box('b8683c',X(6.7),.75,3,.8,.16,4.4);for(const z of [1.3,4.7])box('5a6a8c',X(6.7),.36,z,.6,.7,.14)
   }
   // Duvarda bayrak dizisi
   for(let i=0;i<8;i++)kit.cone([red,gold,turq,'fff6dc'][i%4],X(7.55),8.5,i*2-7,.12,.95,1.3,Math.PI)
  })
 },
 cone({box,tube}){ // ıslak zemin levhası
  box('ffd21a',0,.75,.22,1.05,1.5,.1,0,0,.24);box('ffd21a',0,.75,-.22,1.05,1.5,.1,0,0,-.24);box(ink,0,.98,-.27,.13,.55,.06,0,0,-.24);box(ink,0,.52,-.37,.13,.13,.06);tube('8fdcff',0,.03,0,1.7,.04,1.4)
 },
 wall({box}){ // kitap kulesi
  for(let i=0;i<7;i++){box(bookish[i],(i%3-1)*.1,.17+i*.33,0,2.15-(i%2)*.2,.31,1.05,0,(i%4-1.5)*.06);box('fffdf0',(i%3-1)*.1,.17+i*.33,-.06,2-(i%2)*.2,.2,1.05,0,(i%4-1.5)*.06)}
 },
 ball({ball,tube}){ball('ff7a24',0,0,0,1.5,1.5,1.5);for(const r of [0,half])tube(ink,0,0,0,1.53,.05,1.53,r);tube(ink,0,0,0,1.53,.05,1.53,0,0,half)},
}

// ---- 3: gökyüzü adaları ----
const rainbow=['ff5b6e','ff9d2e','ffe14a','4fd36b','3fa9ff','9a6bff']
const sky={
 fog:[.72,.86,1],near:30,far:82,sky:.92,ground:[.75,.72,.95],sun:[1,.95,.85],power:.7,
 hills(kit){const {box,ball}=kit
  box('8f86ee',0,-.16,25,10,.32,92);box('6a5fcf',0,-.5,25,8.4,.4,92)
  for(const s of [-1,1])for(let i=0;i<6;i++)box(rainbow[i],(4.35+i*.19)*s,-.02+i*.012,25,.19,.3,92)
  for(let i=0;i<9;i++)for(const s of [-1,1])for(let j=-1;j<=1;j++)ball('ffffff',s*(20+i%3*11)+j*4,-7+i%4*2,4+i*8,9,5-Math.abs(j)*2,7)
 },
 section(kit,k){const {box,ball,bush,tube,cone,pine}=kit
  dashes(kit,'ffffff')
  sides((s,X)=>{
   for(const z of [-6,2]){tube('ffe9a0',X(5.75),.55,z,.22,1.3,.22);ball(rainbow[(k*2+(z>0))%6],X(5.75),1.35,z,.55,.55,.55)}
   for(let i=0;i<4;i++)ball('ffffff',X(7+i%2*1.2),-.9+i%3*.2,i*4-6,2.8,1.7,3)
   // Yüzen ada
   const x=X(13+k%2*3),y=(k*7+(s+1))%3*1.1-.6
   pine('a7653f',x,y-2.2,0,8,4.2,8,Math.PI);ball('7fd957',x,y,0,8.4,1.5,8.4);ball('9cec6f',x,y+.3,0,7,1.3,7)
   if((k+(s>0))%3===0){box('fff6dc',x,y+2.1,.4,2.8,2.6,2.8);cone(red,x,y+4.3,.4,4.7,2,4.7,0,Math.PI/4);box('8a4a2b',x,y+1.5,-1.03,.8,1.4,.12);box('63bfe6',X(13+k%2*3)-X(1.43),y+2.4,.4,.12,.8,.8)}
   else if((k+(s>0))%3===1){tube(wood,x,y+1.8,0,.5,2.6,.5);bush('ff8fc4',x,y+3.9,0,3.6,3.2,3.6);bush('ffb6da',x-.8,y+4.4,-.7,2.2,2,2.2)}
   else{for(let i=0;i<3;i++){tube(wood,x+(i-1)*1.8,y+1.1,i-1,.28,1.2,.28);pine('35b56a',x+(i-1)*1.8,y+2.6,i-1,1.9,2.6,1.9)}}
   // Sıcak hava balonu
   if((k+(s>0))%2){const bx=X(23),by=9+k*2;ball(rainbow[k*2],bx,by,3,5,5.6,5);ball('fff6dc',bx,by,3,2.2,5.7,5.1);box('a7653f',bx,by-4,3,1.3,1,1.3);for(const q of [-1,1])box(ink,bx+q*.5,by-3,3,.05,1.4,.05)}
   for(let j=-1;j<=1;j++)ball('ffffff',X(27)+j*2.2,13-Math.abs(j)+k,5,4.4,2.8-Math.abs(j),3)
  })
  // Gökkuşağı kemeri
  if(k===1)for(let r=0;r<6;r++)for(let i=0;i<=16;i++){const a=i/16*Math.PI,R=9.4+r*.42;box(rainbow[r],Math.cos(a)*R,Math.sin(a)*R*.95-.6,6,.44,R*.2,.35,a)}
 },
 cone({ball}){for(const [x,y,w] of [[-.5,.42,.9],[.5,.4,.85],[0,.68,1.05]])ball('6f7fb0',x,y,0,w,w*.85,w);ball(gold,.02,.22,-.42,.22,.42,.12)},
 wall({ball,box}){for(const [x,y,w] of [[-.7,1.5,1.2],[.7,1.45,1.15],[0,1.95,1.45],[0,1.2,1.3]])ball('54608f',x,y,0,w,w*.85,1);for(const q of [-.55,.45]){box('ffe14a',q,.72,-.1,.24,.7,.12,.4);box('ffe14a',q-.1,.28,-.1,.2,.6,.12,-.35)}},
 ball({ball}){ball('ffd84a',0,0,0,1.35,1.35,1.35);for(let i=0;i<8;i++){const a=i*Math.PI/4;ball('ff9d2e',0,.75*Math.cos(a),.75*Math.sin(a),.3,.38,.38)}},
}

// ---- 4: şenlik gecesi ----
const festival={
 fog:[.13,.12,.32],near:22,far:80,sky:.8,ground:[.5,.42,.72],sun:[.75,.75,1],power:.4,
 hills(kit){const {box,ball}=kit
  road(kit,'34396b','5a4fa0','ffd45a','6b56a8','241f4d')
  for(const s of [-1,1])for(let i=0;i<8;i++){const h=9+i*5%7;box(['2a2561','332b70','241f55'][i%3],s*(24+i%3*5),h/2,8+i*8,8,h,7);kit.glow(()=>{for(let j=0;j<4;j++)box('d9a94e',s*(19.9+i%3*5),2+j*1.9,6+i*8+j%2*2,.12,.8,.8)})}
  kit.glow(()=>ball('fff3c4',-26,27,76,7,7,1))
 },
 section(kit,k){const {box,ball,tube,cone,pine}=kit
  dashes(kit,'b9b4ff')
  sides((s,X)=>{
   for(let i=0;i<8;i++)box(i%2?'ffd45a':'e0405a',X(5),.07,i*2-7,.34,.32,2)
   // Çarşı tezgâhı
   const c=['e0405a','2fa7a0','ff8a2a'][(k+(s>0))%3]
   box('7a4a86',X(8.6),.75,-2.5,1.8,1.5,5);box('ffe0a0',X(8.5),1.55,-2.5,2.1,.14,5.3)
   kit.glow(()=>{for(let i=0;i<8;i++)ball(['ff5b93','ffd45a','37d5ff','9dff8a'][i%4],X(8.2),1.85,i*.6-4.6,.46,.46,.46)})
   for(const z of [-5,0])tube('fff6dc',X(7.7),2,z,.13,4,.13)
   for(let i=0;i<6;i++){box(i%2?'fff6dc':c,X(8.5),3.95,i*.95-4.9,3.2,.16,.95,-s*.22);ball(i%2?'fff6dc':c,X(7),3.5,i*.95-4.9,.3,.6,.95)}
   // Evler ve ışıklı pencereler
   const H=7+k*1.7
   box(['4b3f94','3d4a9c','5a3f8c'][(k+(s>0))%3],X(14),H/2,0,6.5,H,14);cone('2b2462',X(14),H+1.1,0,10,2.4,20,0,Math.PI/4)
   kit.glow(()=>{for(let j=0;j<3;j++)for(let i=-2;i<=2;i++)box((i+j+k)%4?'ffc84a':'5b50a8',X(10.7),2.4+j*2.1,i*2.6,.12,1.15,1.2)})
   // Fener direği
   tube('1c1840',X(6),2.1,5,.16,4.2,.16);kit.glow(()=>ball('ffe27a',X(6),4.5,5,.95,1.1,.95));tube('e0405a',X(6),5.05,5,.6,.14,.6);tube('e0405a',X(6),3.95,5,.6,.14,.6)
   pine('ffcf5e',X(6.1),.5,-7.4,.9,1.1,.9)
  })
  // Sokağın üstünde fener dizisi
  for(let i=-6;i<=6;i++){const x=i*1.05,y=9.3+x*x*.05;box('1c1840',x,y+.62,-2,1.08,.05,.05,x*.1);kit.glow(()=>ball(['ff5b6e','ffd45a','37d5ff','ff8fd0'][(i+6)%4],x,y,-2,.8,.95,.8));box('ffd45a',x,y-.6,-2,.07,.35,.07)}
  if(k!==2)for(let i=-8;i<=8;i++){const x=i*.75;kit.cone(i%2?'fff6dc':'e0405a',x,10.4+x*x*.03,6,.75,.8,.08,Math.PI)}
 },
 cone({tube,box}){ // davul
  tube('e0405a',0,.55,0,1.3,.95,1.3);tube('fff6dc',0,1.05,0,1.36,.1,1.36);tube('ffd45a',0,.1,0,1.36,.12,1.36);for(let i=0;i<8;i++){const a=i*Math.PI/4;box('ffd45a',Math.sin(a)*.66,.57,Math.cos(a)*.66,.06,.85,.06,.3)}
 },
 wall({box,ball}){ // hediye kulesi
  box('8a4df0',0,.6,0,2.2,1.2,1.1);box('ffd45a',0,.6,0,.3,1.22,1.14);box('2fa7a0',.1,1.65,0,1.65,.9,1);box('ff5b93',.1,1.65,0,.26,.92,1.04);box('ff8a2a',-.05,2.4,0,1.05,.65,.85);for(const q of [-1,1])ball('fff6dc',q*.22,2.85,0,.45,.28,.28,q*.5)
 },
 ball({ball,tube}){ball('ff6a4a',0,0,0,1.45,1.45,1.45);for(const z of [-1,1])tube('ffd45a',z*.66,0,0,.7,.16,.7,half);for(let i=0;i<6;i++){const a=i*Math.PI/3;ball('ffd45a',0,.7*Math.cos(a),.7*Math.sin(a),1.1,.12,.12)}},
}

// ---- 5: orman gezisi ----
const forest={
 fog:[.83,.94,.74],near:16,far:74,sky:.86,ground:[.5,.58,.45],sun:[1,.95,.72],power:.8,
 hills(kit){const {pine,ball}=kit
  road(kit,'d3a267','b57f4b','e8c48b','8fcb5c','6fb748')
  for(const s of [-1,1])for(let i=0;i<9;i++){pine(['3f9a68','56ad70','2f8560'][i%3],s*(20+i%4*5),6,8+i*7.5,10,13+i%3*3,10);ball('8fd0a0',s*(40+i%2*9),2,20+i*6,26,17,16)}
 },
 section(kit,k){const {box,ball,bush,tube,cone,pine}=kit
  for(let i=0;i<9;i++)ball(['b98350','e6bd84','a97443'][i%3],(i*37%80)/10-4,.01,i*1.7-7,.5+i%3*.25,.04,.35)
  for(const s of [-1,1])for(let i=0;i<4;i++)box('c08e57',1.5*s,.006,i*4-6,.12,.012,2.2)
  sides((s,X)=>{
   for(let i=0;i<4;i++){tube('8a5a34',X(5.5),.55,i*4-6,.26,1.1,.26);ball('a9744a',X(5.5),1.1,i*4-6,.3,.2,.3)}
   for(const y of [.4,.82])box('a9744a',X(5.5),y,0,.12,.15,16)
   for(const [x,z,h,c] of [[8.2,-5,5.6,0],[9.6,1,7.4,1],[7.9,6,4.8,2],[13,-2,8.5,1],[14,5,7.2,0]]){
    tube('7a4a2b',X(x),h*.14,z,h*.09,h*.3,h*.09)
    for(let j=0;j<3;j++)pine([['2f9a57','44b469','66cc7e'],['1f8a58','35a06a','55bb80'],['58a93c','74c44f','97dc68']][c][j],X(x),h*(.36+j*.21),z,h*(.56-j*.13),h*.36,h*(.56-j*.13))
   }
   // Mantarlar ve çiçekler
   for(let i=0;i<3;i++){const x=X(6.5+i*.6),z=i*3.4-5+k;tube('fff1d8',x,.25,z,.2,.5,.2);ball(i%2?'ffb013':'eb3a38',x,.55,z,.7,.42,.7);for(const [a,b] of [[.15,-.18],[-.18,-.1]])ball('ffffff',x+a,.72,z+b,.13,.08,.13)}
   for(let i=0;i<8;i++)ball(['ffffff','ffdc39','ff8fc4','b18cff'][i%4],X(6.2+i%3*.7),.28,i*2-7,.2,.2,.2)
   if((k+(s>0))%3===0){ // çadır ve kamp ateşi
    cone('ff7a3a',X(10.6),1.5,-7,4.4,3,4.4,0,Math.PI/4);cone('ffd08a',X(10.6)-X(1.05),1.05,-7.9,1.6,2,1.6,0,Math.PI/4)
    for(let i=0;i<3;i++)tube('7a4a2b',X(7.2),.2,3.2,.2,1.1,.2,half,i*1.05);pine('ff8a1e',X(7.2),.75,3.2,.6,1,.6);pine('ffe14a',X(7.2),.6,3.2,.35,.7,.35)
   }
   if((k+(s>0))%3===1){ // piknik masası
    box('b8743f',X(7.4),1,2.8,1.4,.12,3);for(const q of [-1,1])box('b8743f',X(7.4)+q*1.1,.55,2.8,.5,.1,3);for(const z of [1.8,3.8])box('8a5a34',X(7.4),.5,z,.25,1,.18)
    box('eb3a38',X(7.4),1.07,2.8,1.45,.03,1.2);ball('eb3a38',X(7.2),1.25,2.4,.35,.35,.35);ball('ffdc39',X(7.6),1.22,3.1,.3,.3,.45)
   }
   if((k+(s>0))%3===2){box('8a5a34',X(6.6),1.1,2,.2,2.2,.2);for(const [y,r,c] of [[1.9,.1,'ffd08a'],[1.4,-.12,'e6b06a']])box(c,X(6.6),y,1.9,1.5,.38,.14,r)}
  })
  // Sarı okul servisi
  if(k===2){const x=12;box('ffc21a',x,2,-6,3,2.6,6.4);box('ffe27a',x,3.4,-6,2.8,.4,6);box(ink,x-1.52,1.7,-6,.06,.14,6.2);for(let i=0;i<4;i++)box('9fe2ff',x-1.52,2.5,i*1.45-8.2,.08,.95,1.1);for(const z of [-8,-4])tube(ink,x-1.3,.6,z,1.2,.5,1.2,half)}
 },
 cone({tube,ball}){ // kütük
  tube('8a5a34',0,.42,0,.8,2.1,.8,half);for(const s of [-1,1]){tube('e9bd84',s*1.06,.42,0,.72,.05,.72,half);tube('b8743f',s*1.09,.42,0,.36,.05,.36,half)}ball('6cc04f',.3,.82,0,.8,.16,.5)
 },
 wall({bush,ball}){bush('8f97a3',0,1,0,2.4,2.3,1.5);bush('a9b1bb',-.5,1.5,-.2,1.3,1.4,1.1);bush('7c8593',.75,.55,-.2,1,1.1,1);ball('6cc04f',.1,2.05,0,1.3,.35,.9)},
 ball({ball,pine}){ball('c07a45',0,0,0,1.3,1.3,1.3);for(const [x,y,z] of [[0,1,0],[0,-1,0],[1,0,0],[-1,0,0],[0,0,1],[0,0,-1],[.6,.6,.5],[-.6,.6,-.5],[.6,-.6,-.5],[-.6,-.6,.5]])ball('8a4f2a',x*.6,y*.6,z*.6,.5,.5,.5);pine('6cc04f',0,.75,0,.3,.3,.3)},
}
export const themes={street,school,sky,festival,forest}

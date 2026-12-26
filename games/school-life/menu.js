// Bölüm haritası ve garaj ekranları
import {HATS,KARTS,isOpen} from './rules'
import {looks} from './driver'
import {homeUrl} from '../../engine/world'
import {medals,reset,save,saved} from './save'
const $=id=>document.getElementById(id)
const tree=(x,y,c,h=26)=>`<path d="M${x} ${y-h}l${h*.45} ${h}h${-h*.9}z" fill="${c}"/>`
const kart=(x,y,c='#eb3a38')=>`<g transform="translate(${x} ${y})"><rect x="-15" y="-13" width="30" height="13" rx="5" fill="${c}"/><circle cy="-20" r="9" fill="#ff6517"/><path d="M-8 -25l-1-11 8 6zM8 -25l1-11-8 6z" fill="#ff6517"/><rect x="-20" y="-9" width="8" height="12" rx="3" fill="#202542"/><rect x="12" y="-9" width="8" height="12" rx="3" fill="#202542"/></g>`
const art={
 street:`<rect width="320" height="150" fill="#5cc3ff"/><rect y="40" width="86" height="80" fill="#f79445"/><rect y="32" width="94" height="12" fill="#eb3a38"/><rect x="236" y="30" width="84" height="90" fill="#ffcd69"/><rect x="228" y="22" width="92" height="12" fill="#eb3a38"/><g fill="#24517a"><path d="M12 56h22v24H12zM48 56h22v24H48zM250 48h22v26h-22zM286 48h22v26h-22z"/></g><rect y="112" width="320" height="38" fill="#86d448"/><path d="M130 60h60l70 90H60z" fill="#616c8e"/><g fill="#ff937e"><circle cx="104" cy="70" r="22"/><circle cx="222" cy="72" r="20"/></g>`,
 school:`<rect width="320" height="150" fill="#9ed8d6"/><path d="M0 0h320L200 42H120z" fill="#fdf3dc"/><path d="M0 0l120 42v52L0 150z" fill="#83c9c9"/><path d="M320 0L200 42v52l120 56z" fill="#83c9c9"/><path d="M120 94h80l120 56H0z" fill="#e8cfa3"/><g><path d="M14 34l22 7v80l-22 10z" fill="#2f8cff"/><path d="M40 43l20 6v62l-20 9z" fill="#ffb013"/><path d="M64 51l16 5v47l-16 7z" fill="#ff6a6a"/><path d="M306 24l-44 18v84l44 18z" fill="#8a4a2b"/><path d="M299 33l-31 12v75l31 13z" fill="#e58a3c"/></g><rect x="138" y="50" width="44" height="16" rx="3" fill="#123265"/><rect x="142" y="54" width="36" height="8" fill="#ffdc39"/>`,
 sky:`<defs><linearGradient id="g3" y2="1" x2="0"><stop stop-color="#3a9bff"/><stop offset="1" stop-color="#d8f0ff"/></linearGradient></defs><rect width="320" height="150" fill="url(#g3)"/><g fill="none" stroke-width="7">${['#ff5b6e','#ff9d2e','#ffe14a','#4fd36b','#3fa9ff'].map((c,i)=>`<circle cx="160" cy="128" r="${108-i*7}" stroke="${c}"/>`).join('')}</g><g fill="#fff"><circle cx="40" cy="130" r="26"/><circle cx="74" cy="140" r="30"/><circle cx="284" cy="132" r="28"/><circle cx="248" cy="142" r="26"/></g><path d="M36 78h70l-35 42z" fill="#a7653f"/><ellipse cx="71" cy="76" rx="38" ry="11" fill="#7fd957"/><circle cx="71" cy="52" r="16" fill="#ff8fc4"/><path d="M140 92h40l34 58H106z" fill="#8f86ee"/><circle cx="262" cy="42" r="21" fill="#ff9d2e"/><path d="M256 68h12v9h-12z" fill="#a7653f"/>`,
 festival:`<rect width="320" height="150" fill="#1d1a4d"/><circle cx="44" cy="30" r="14" fill="#fff3c4"/><g stroke-width="3" stroke-linecap="round">${[[210,38,'#ff5b93'],[262,60,'#ffd84a'],[128,30,'#5fe0ff']].map(([x,y,c])=>[0,1,2,3,4,5,6,7].map(i=>`<path stroke="${c}" d="M${x+Math.cos(i*.785)*7} ${y+Math.sin(i*.785)*7}L${x+Math.cos(i*.785)*20} ${y+Math.sin(i*.785)*20}"/>`).join('')).join('')}</g><path d="M0 72h70v78H0zM250 82h70v68h-70z" fill="#4b3f94"/><g fill="#ffd15c"><path d="M12 84h14v14H12zM42 84h14v14H42zM264 94h14v14h-14zM294 94h14v14h-14z"/></g><path d="M132 92h56l56 58H76z" fill="#34396b"/><path d="M0 62Q160 118 320 62" stroke="#0f0d30" fill="none" stroke-width="2"/>${[40,90,140,190,240,290].map((x,i)=>`<circle cx="${x}" cy="${74+16*(1-((x-160)/160)**2)}" r="9" fill="${['#ff5b6e','#ffd45a','#37d5ff'][i%3]}"/>`).join('')}`,
 forest:`<rect width="320" height="150" fill="#cdeeb4"/>${[20,60,100,220,260,300].map((x,i)=>tree(x,112,i%2?'#56ad70':'#2f8560',74)).join('')}<rect y="108" width="320" height="42" fill="#8fcb5c"/><path d="M136 98h48l58 52H78z" fill="#d3a267"/><path d="M34 140l26-36 26 36z" fill="#ff7a3a"/><path d="M52 140l8-20 8 20z" fill="#ffd08a"/><g transform="translate(262 128)"><rect x="-30" y="-26" width="60" height="26" rx="5" fill="#ffc21a"/><path d="M-24-21h12v10h-12zM-7-21H5v10H-7zM10-21h12v10H10z" fill="#9fe2ff"/><circle cx="-16" r="6" fill="#202542"/><circle cx="16" r="6" fill="#202542"/></g>`,
 tour:`<rect width="320" height="150" fill="#ffcf33"/><g>${['#5cc3ff','#9ed8d6','#8f86ee','#1d1a4d','#8fcb5c'].map((c,i)=>`<path d="M160 150L${i*64} 0h64z" fill="${c}"/>`).join('')}</g><circle cx="160" cy="112" r="40" fill="#fff6dc"/>`,
}
/** source: seçili ünite ve bölümleri (source.js) */
export function createMenu({source,pick,look,play}){
 let teams=false
 const pips=n=>'<span class="pips" aria-label="'+n+' of 3 stars">'+[1,2,3].map(k=>'<i class="'+(k<=n?'on':'')+'">★</i>').join('')+'</span>'
 function map(){
  const s=saved(),{course,key,loading}=source(),stars=course.chapters.map(c=>medals(key)[c.slot])
  const cards=course.chapters.map((c,i)=>({...c,i}))
  if(cards.length>1)cards.push({theme:'tour',name:'Grand Tour',route:0,i:-1})
  $('chapters').textContent=loading?'Loading words…':''
  $('map-title').textContent=teams?'2 teams: choose a chapter':'Choose a chapter'
  $('wallet').textContent='★ '+s.total
  $('open-all').checked=s.open
  $('pace-box').hidden=$('all-box').hidden=$('reset').hidden=teams;$('goal-box').hidden=!teams
  for(const c of cards){
   const open=teams||c.i<0||isOpen(c.i,stars,s.open),b=document.createElement('button')
   b.dataset.route=c.route;b.disabled=!open;b.className='chapter'
   b.innerHTML='<svg viewBox="0 0 320 150" preserveAspectRatio="xMidYMax slice" aria-hidden="true">'+art[c.theme]+kart(160,138,looks(s.kart).kart.replace(/^/,'#'))+'</svg><b>'+(c.i<0?'':c.i+1+'. ')+c.name+'</b><small></small>'+(teams||c.i<0?'':open?pips(stars[c.i]):'<span class="lock">Finish chapter '+c.i+'</span>')
   // Ünite metinleri öğretmenden gelir; HTML olarak yazılmaz.
   b.querySelector('small').textContent=(c.i<0?'All chapters':c.topic)+' • '+(c.of>c.size?c.size+' of '+c.of:course.size(c.route))+' cards'
   b.onclick=()=>pick(c.route,teams)
   $('chapters').append(b)
  }
 }
 function garage(){
  const s=saved();$('garage-stars').textContent='★ '+s.total
  for(const [id,list,key] of [['karts',KARTS,'kart'],['hats',HATS,'hat']]){
   $(id).textContent=''
   for(const [k,name,need] of list){
    const b=document.createElement('button'),open=need<=s.total
    b.disabled=!open;b.dataset.item=k;b.className=s[key]===k?'chosen':'';b.setAttribute('aria-pressed',s[key]===k)
    b.innerHTML=(key==='kart'?'<i style="background:#'+looks(k).kart+';border-color:#'+looks(k).trim+'"></i>':'')+'<b>'+name+'</b>'+(open?'':'<small>★ '+need+'</small>')
    b.onclick=()=>{save({[key]:k});play('unlock');look();garage()}
    $(id).append(b)
   }
  }
 }
 const screens=['home','map','garage']
 function show(id){
  for(const s of screens)$(s).hidden=s!==id
  $('site').hidden=id!=='home'
  if(id==='map')map()
  if(id==='garage')garage()
 }
 $('site').href=homeUrl(location.search)
 $('play').onclick=()=>{play('click');teams=false;show('map')}
 $('open-teams').onclick=()=>{play('click');teams=true;show('map')}
 $('open-garage').onclick=()=>{play('click');show('garage')}
 for(const b of document.querySelectorAll('.back'))b.onclick=()=>{play('click');show('home')}
 $('open-all').onchange=e=>{save({open:e.target.checked});map()}
 $('reset').onclick=()=>$('confirm').showModal()
 $('keep').onclick=()=>$('confirm').close()
 $('clear').onclick=()=>{reset();look();$('confirm').close();map()}
 return {show,refresh(){if(!$('map').hidden)map()},map(t=teams){teams=t;show('map')},hide(){$('site').hidden=true;for(const s of screens)$(s).hidden=true},get garage(){return !$('garage').hidden}}
}

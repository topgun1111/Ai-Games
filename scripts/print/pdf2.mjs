// node pdf2.mjs g2u1 : /tmp/print/g2u1/*.html -> PDF. Taşan sayfa ya da yazı varsa yazar; "0" ve boş liste olmalı.
import {createRequire} from 'node:module';import {readdirSync,globSync} from 'node:fs';
const {chromium}=createRequire('/home/claude/ai-games/')('playwright'),d='/tmp/print/'+process.argv[2]+'/';
const b=await chromium.launch({executablePath:globSync('/opt/pw-browsers/chromium-*/chrome-linux*/chrome')[0],args:['--allow-file-access-from-files']});
for(const h of readdirSync(d).filter(x=>x.endsWith('.html'))){const p=await b.newPage();await p.goto('file://'+d+h);await p.evaluate(()=>document.fonts.ready);
 console.log(h,await p.evaluate(()=>[...document.querySelectorAll('.page')].map((s,i)=>{const f=s.querySelector('footer').getBoundingClientRect(),t=s.getBoundingClientRect(),l=s.querySelector('footer').previousElementSibling.getBoundingClientRect();return `${i+1}:${Math.max(0,Math.round(f.bottom-t.bottom+15))}/boş ${Math.round((f.top-l.bottom)/3.78)}mm`}).join(' ')+' tasan:'+[...document.querySelectorAll('.w,td,.bub,.in')].filter(x=>x.scrollWidth>x.clientWidth+1||x.matches('.in')&&x.scrollHeight>x.clientHeight+1).map(x=>x.textContent)+' resimsiz:'+[...document.images].filter(x=>!x.naturalWidth).map(x=>x.src)));
 await p.pdf({path:d+h.replace('.html','.pdf'),preferCSSPageSize:true,printBackground:true})}
await b.close();

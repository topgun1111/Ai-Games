import {createRequire} from 'node:module';const {chromium}=createRequire('/home/claude/ai-games/')('playwright');
const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium-1243/chrome-linux64/chrome',args:['--allow-file-access-from-files']});
for(const [h,o] of [['kart1','Free Time Kelime Kartlari'],['kart2','Free Time Kelime Kartlari (arkali)'],['kagit','Free Time Calisma Kagidi']]){const p=await b.newPage();await p.goto('file:///tmp/print/'+h+'.html');await p.evaluate(()=>document.fonts.ready);
 console.log(h,await p.evaluate(()=>[...document.querySelectorAll('.page')].map(s=>s.scrollHeight-s.clientHeight).join()+' tasan:'+[...document.querySelectorAll('.w')].filter(x=>x.scrollWidth>x.clientWidth+1).map(x=>x.textContent)));
 await p.pdf({path:'/tmp/print/'+o+'.pdf',preferCSSPageSize:true,printBackground:true})}
await b.close();

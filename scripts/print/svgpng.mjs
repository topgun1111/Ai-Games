// node svgpng.mjs klasör ön-ek : yazı içeren SVG'leri site yazı tipiyle PNG yapar
import {createRequire} from 'node:module';import {readdirSync,readFileSync,globSync} from 'node:fs';
const {chromium}=createRequire('/home/claude/ai-games/')('playwright'),[,,d,x]=process.argv;
const f=readFileSync('/home/claude/ai-games/home/fonts/grandstander-latin-800-normal.woff2').toString('base64');
const b=await chromium.launch({executablePath:globSync('/opt/pw-browsers/chromium-*/chrome-linux*/chrome')[0]}),p=await b.newPage({viewport:{width:600,height:600}});
for(const n of readdirSync(d).filter(n=>n.startsWith(x)&&n.endsWith('.svg'))){await p.setContent(`<style>@font-face{font-family:Grand;font-weight:800;src:url(data:font/woff2;base64,${f})}body{margin:0}svg{width:600px;height:600px}</style>${readFileSync(d+'/'+n)}`);await p.evaluate(()=>document.fonts.ready);await p.screenshot({path:d+'/'+n.replace('.svg','.png'),omitBackground:true})}
await b.close();

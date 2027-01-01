// node emoji2.mjs ad ad ... : vektör emojileri /tmp/em/png klasörüne 1024 px saydam PNG yapar
import {createRequire} from 'node:module';import {readFileSync,mkdirSync,globSync} from 'node:fs';
const {chromium}=createRequire('/home/claude/ai-games/')('playwright');
const d=JSON.parse(readFileSync('/tmp/em/package/icons.json')),o='/tmp/em/png';mkdirSync(o,{recursive:true});
const b=await chromium.launch({executablePath:globSync('/opt/pw-browsers/chromium-*/chrome-linux*/chrome')[0]}),p=await b.newPage({viewport:{width:1024,height:1024}});
for(const k of process.argv.slice(2)){const i=d.icons[k],w=i.width??d.width??32,h=i.height??d.height??32;
 await p.setContent(`<body style="margin:0"><svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 ${w} ${h}" width="1024" height="1024">${i.body}</svg>`);await p.screenshot({path:`${o}/${k}.png`,omitBackground:true})}
await b.close();

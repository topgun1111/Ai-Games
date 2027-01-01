// Vektör emojileri 1024 px saydam PNG yapar
import {createRequire} from 'node:module';const {chromium}=createRequire('/home/claude/ai-games/')('playwright');
import {readFileSync} from 'node:fs';
const d=JSON.parse(readFileSync('/tmp/em/package/icons.json'));
const M={happy:'grinning-face-with-big-eyes',sad:'frowning-face',star:'star',trophy:'trophy',flag:'chequered-flag',ear:'ear',pencil:'pencil',book:'open-book',speech:'speech-balloon',people:'busts-in-silhouette',crayon:'crayon',lens:'magnifying-glass-tilted-left',fly_a_kite:'kite',play_chess:'chess-pawn',play_table_tennis:'ping-pong',play_football:'soccer-ball',dance:'woman-dancing',sing:'microphone',like:'thumbs-up',go_camping:'camping',go_fishing:'fishing-pole',listen_to_music:'headphone',paint:'artist',puzzle:'puzzle-piece',board_game:'game-die',skateboard:'skateboard',karate:'martial-arts-uniform',play_volleyball:'volleyball',love:'red-heart'};
const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium-1243/chrome-linux64/chrome'});const p=await b.newPage({viewport:{width:1024,height:1024}});
for(const [n,k] of Object.entries(M)){const i=d.icons[k],w=i.width??d.width??32,h=i.height??d.height??32;
 await p.setContent(`<body style="margin:0"><svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 ${w} ${h}" width="1024" height="1024">${i.body}</svg>`);await p.screenshot({path:`img/${n}.png`,omitBackground:true})}
await b.close();

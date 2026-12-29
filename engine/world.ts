/**
 * The site has two doors. The public front page opens games without a grade or unit (games/taxi/): for players anywhere,
 * so no Turkish; they choose a level. The grade and unit pages open the same games for classes in Türkiye (?grade=2&unit=1).
 * Old links with ?world=1 still work; ?world=0 opens the class side without a grade. The build marks the games that have
 * "world" in game.json with <meta name="game-door"> (scripts/share-tags.mjs); the others always open for classes.
 * A game that supports this has "world" in its game.json and this line in its CSS:
 *   html[data-world] [lang=tr],html:not([data-world]) .world{display:none!important}
 */
const marked=typeof document!=='undefined'&&!!document.querySelector('meta[name=game-door][content=world]');
export const isWorld=(search:string,open=marked)=>{const q=new URLSearchParams(search),w=q.get('world');return w===null?open&&!q.has('grade')&&!q.has('unit'):w==='1';};
export const world=typeof location!=='undefined'&&isWorld(location.search);
if(world)document.documentElement.dataset.world='1';
/** Settings are kept apart, so a choice made in one door never appears in the other. */
export const storeKey=(name:string)=>world?name+'-world':name;
/** The page the player came from: all games, the unit, or the list of grades. */
export function homeUrl(search:string,root='../../index.php'):string{
  if(isWorld(search))return root;
  const q=new URLSearchParams(search),g=q.get('grade')??'',u=q.get('unit')??'',n=/^\d{1,2}$/;
  return root+(n.test(g)?`?sinif=${g}`+(n.test(u)?`&unite=${u}`:''):'?siniflar=1');
}
/** What a visitor sees when no words are ready. The teacher's message and buttons stay on the class pages. */
export function closedNote(box:HTMLElement){
  box.lang='en';box.querySelector('h2')!.textContent='Coming soon';
  box.querySelector('p')!.textContent='The words for this game are not ready yet. Please try another game.';
  for(const x of box.querySelectorAll<HTMLElement>('a,button'))x.style.display='none';
}
/** For games whose own error screen covers every failure: is it the missing 3D? */
export const has3D=()=>{try{const c=document.createElement('canvas');return !!(c.getContext('webgl2')??c.getContext('webgl'));}catch{return false;}};
/** The device cannot draw 3D (WebGL is off): say so, and give a way back instead of an endless "Loading". */
export function noGraphics(note:HTMLElement){
  const back=document.createElement('a');back.id='other-games';back.href=homeUrl(location.search);back.textContent='Choose another game';back.style.cssText='display:inline-block;margin-top:.6em;padding:.6em 1em;color:inherit;font-weight:700';
  note.hidden=false;note.style.cssText+=';max-width:34em;margin-inline:auto;padding:0 16px;text-align:center';
  note.replaceChildren('This game needs 3D graphics, and this browser cannot draw them. Please try a new version of Chrome or Edge.',document.createElement('br'),back);
  // The game's guide (scripts/share-tags.mjs) opens under the note: the visitor, and a search robot without 3D, still reads what the game is.
  const about=document.querySelector<HTMLDetailsElement>('#about-game'),panel=about?.querySelector('div');
  if(about&&panel){document.documentElement.dataset.no3d='1';about.open=true;note.style.margin='0 auto 28px';panel.prepend(note);panel.scrollTop=0;}
}

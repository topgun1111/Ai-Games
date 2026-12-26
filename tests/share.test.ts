import {existsSync,readFileSync,readdirSync} from 'node:fs';
import {expect,it} from 'vitest';
import {gameTags,shareTags} from '../scripts/share-tags.mjs';
/** JPEG boyutu: SOF bölümünden */
function size(b:Buffer){for(let i=2;i<b.length;){const m=b[i+1],n=b.readUInt16BE(i+2);if(m>=0xc0&&m<=0xc2)return[b.readUInt16BE(i+7),b.readUInt16BE(i+5)];i+=2+n;}return[];}
const games=readdirSync('games').filter(g=>existsSync(`games/${g}/index.html`));
it.each([...games.map(g=>`games/${g}/share.jpg`),'home/share.jpg'])('%s paylaşım resmi vardır',f=>{const b=readFileSync(f);expect(size(b)).toEqual([1200,630]);expect(b.length).toBeLessThan(300_000);});
it.each(games)('%s sayfası paylaşım etiketlerini taşır',g=>{
  const html=shareTags().transformIndexHtml(readFileSync(`games/${g}/index.html`,'utf8'),{filename:`/x/games/${g}/index.html`});
  expect(gameTags(g)).not.toBe('');for(const k of ['og:title','og:description','og:image'])expect(html.match(new RegExp(`property="${k}" content="[^"]+"`,'g')),k).toHaveLength(1);
  expect(html).toContain(`content="https://raw.githubusercontent.com/topgun1111/Ai-Games/main/games/${g}/share.jpg"`);
});

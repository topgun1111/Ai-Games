import {spawnSync} from 'node:child_process';
import {existsSync,readFileSync} from 'node:fs';
import {expect,test} from 'vitest';

// Her sayfanın altlığı site_links() ile biter; telif satırı orada durur (LICENSE.md).
const links=(lang:string)=>{const r=spawnSync('php',['-r',`require 'home/site.php'; site_links('${lang}');`],{encoding:'utf8'});expect(r.stderr).toBe('');return r.stdout};
test('every footer carries the copyright line, in the language of the page',()=>{
 const name=JSON.parse(readFileSync('site.json','utf8')).name;
 expect(links('en')).toMatch(new RegExp(`© 2026–20\\d\\d ${name}\\. All rights reserved\\.`));
 expect(links('tr')).toMatch(new RegExp(`© 2026–20\\d\\d ${name}\\. Tüm hakları saklıdır\\.`));
 expect(existsSync('LICENSE.md')).toBe(true);
});

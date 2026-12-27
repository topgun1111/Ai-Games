import {expect,test} from 'vitest';
import {assetName} from '../vite.config';

test('siteye .bin adlı dosya çıkmaz: indirme yöneticileri onu sayfadan kapıyor',()=>{
  expect(assetName(['models.bin'])).toBe('assets/[name]-[hash].glb');
  expect(assetName(['town_env.BIN'])).toMatch(/\.glb$/);
  expect(assetName(['wood.webp'])).toBe('assets/[name]-[hash][extname]');
});

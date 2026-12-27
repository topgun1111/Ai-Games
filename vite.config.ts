import { defineConfig } from 'vite';
import { resolve } from 'node:path';
import { shareTags } from './scripts/share-tags.mjs';
import { existsSync, readdirSync } from 'node:fs';
// Babylon'un yüzlerce küçük gölgelendirici dosyası iki dosyada toplanır: sürüm en çok 800 dosya olabilir (docs/GAME_DEPLOYMENT.md).
const shaders=(id:string)=>id.includes('/@babylonjs/core/ShadersWGSL/')?'babylon-wgsl':id.includes('/@babylonjs/core/Shaders/')?'babylon-glsl':id.includes('/@babylonjs/core/Engines/shaderStore')?'babylon-store':undefined;
// games/ altında index.html'i olan her klasör bir oyundur; yeni oyun için bu dosyaya dokunulmaz.
const games=Object.fromEntries(readdirSync('games').map(g=>[g,resolve('games',g,'index.html')]).filter(([,f])=>existsSync(f)));
// İndirme yöneticileri (IDM gibi) ".bin" adlı dosyayı sayfanın elinden alıp kendileri indirmek ister; oyun o zaman "Failed to fetch" der ve açılmaz
// (Opera ve Vivaldi, 27.12.2026). Bu yüzden modeller siteye ".glb" adıyla çıkar: sunucu bu türü tanır, içerik değişmez. Kaynakta adları ".bin" kalır.
export const assetName=(names:readonly string[])=>names.some(n=>/\.bin$/i.test(n))?'assets/[name]-[hash].glb':'assets/[name]-[hash][extname]';
export default defineConfig({base:'./',plugins:[shareTags()],build:{target:'es2020',chunkSizeWarningLimit:1100,rollupOptions:{output:{manualChunks:shaders,assetFileNames:a=>assetName(a.names)},input:games}}});

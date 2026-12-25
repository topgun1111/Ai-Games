import { defineConfig } from 'vite';
import { resolve } from 'node:path';
// Babylon'un yüzlerce küçük gölgelendirici dosyası iki dosyada toplanır: sürüm en çok 800 dosya olabilir (docs/GAME_DEPLOYMENT.md).
const shaders=(id:string)=>id.includes('/@babylonjs/core/ShadersWGSL/')?'babylon-wgsl':id.includes('/@babylonjs/core/Shaders/')?'babylon-glsl':id.includes('/@babylonjs/core/Engines/shaderStore')?'babylon-store':undefined;
export default defineConfig({base:'./',build:{target:'es2020',chunkSizeWarningLimit:1100,rollupOptions:{output:{manualChunks:shaders},input:{school:resolve('games/school-life/index.html'),match:resolve('games/match/index.html'),wheel:resolve('games/wheel/index.html'),snake:resolve('games/snake/index.html'),clock:resolve('games/clock/index.html'),cowboy:resolve('games/cowboy/index.html'),moving:resolve('games/moving/index.html'),taxi:resolve('games/taxi/index.html')}}}});

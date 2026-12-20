import {mkdir,cp,readFile,writeFile} from 'node:fs/promises';
import {resolve,join} from 'node:path';
const out=resolve(process.argv[2]??'export/skiing');
await mkdir(out,{recursive:true});
const html=(await readFile('dist/games/ski/index.html','utf8')).replaceAll('../../assets/','./assets/');
await Promise.all([writeFile(join(out,'index.php'),html),writeFile(join(out,'index.html'),html),cp('dist/assets',join(out,'assets'),{recursive:true})]);
await writeFile(join(out,'README.txt'),'ALPINE WORD RUN\nCopy the skiing folder into the public game/ directory of your website. Open /game/skiing/ (include the trailing slash). No database, account or backend required. The demo vocabulary is not MEB-approved. Auto mode uses Canvas on unsupported graphics hardware; choose Smartboard for lower resolution. All assets are local.\n');
console.log(out);

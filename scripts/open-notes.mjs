// Şifreli kopyayı siteye gerek kalmadan açar (notes-copy dalındaki notes.json):
//   NOTES_PASSWORD='kopya şifresi' node scripts/open-notes.mjs notes.json
import { createDecipheriv, pbkdf2Sync } from 'node:crypto';
import { readFileSync } from 'node:fs';
const copy = JSON.parse(readFileSync(process.argv[2], 'utf8')), b = t => Buffer.from(t, 'base64'), data = b(copy.data);
const open = createDecipheriv('aes-256-gcm', pbkdf2Sync(process.env.NOTES_PASSWORD ?? '', b(copy.salt), copy.rounds, 32, 'sha256'), b(copy.iv));
open.setAuthTag(data.subarray(-16));
let text;
try { text = open.update(data.subarray(0, -16), undefined, 'utf8') + open.final('utf8'); } catch { console.error('Şifre yanlış ya da dosya bozuk.'); process.exit(1); }
console.log(JSON.stringify(JSON.parse(text), null, 2));

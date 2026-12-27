# Ortak ses motoru

Bütün oyunlar ve öğretmen paneli aynı sesi kullanır: bankadaki her kelime, cümle ve cevap bir kez doğal insan sesiyle kaydedildi ve siteyle birlikte gelir. Çalışırken yapay zekâ, internet hizmeti ya da ücret yoktur.

## Oyunda kullanmak
```ts
import {SoundEngine} from '../../engine/sound';          // düz JavaScript oyunda: '../../bank/voice.js'
const sound = new SoundEngine({onspeak: on => musicVolume(on ? .1 : .4)});
startButton.onclick = () => { sound.unlock(); start(); };  // tarayıcı sesi ilk dokunuşta açar
await sound.prepare([{grade: 2, unit: 1}]);                // isteğe bağlı: ünitenin sesini önceden indirir
await sound.say('teacher');                                // bitince döner; yeni say() öncekini susturur
await sound.dialogue([['How are you?'], ["I'm fine, thanks!", 'second']]);
sound.praise(); sound.encourage(); sound.cheer();          // tebrik, yeniden dene, çocuk tezahüratı ve alkış
sound.effect('correct');                                   // correct, wrong, click, star, win
sound.mute(true); sound.level.voice = .8;
```
- Sesler Amerikan aksanlıdır (öğretmenin kararı, 2026-12-23): `main` erkek (kelimeler ve cümleler), `second` kadın (sorulara verilen cevaplar).
- Metin aranırken büyük/küçük harf, kesme işareti biçimi ve sondaki nokta ya da ünlem fark etmez.
- Kaydı olmayan metin (panelden sonradan eklenen) cihazın kendi İngilizce sesiyle okunur. `say()` bunu `'device'` döndürerek bildirir; panelde "Dinle" bir not gösterir.
- Ses açılamazsa ya da ağ yoksa oyun durmaz; `say()` `'none'` döndürür. Nedeni `sound.problem` söyler: `files` (dosya inmedi, ayrıntı `sound.detail`), `locked` (tarayıcı sesi açmadı), `decode`, `missing` (kayıt yok), `muted`. Panel bu nedeni ekrana yazar.

## Dosyalar
- `bank/voice.js`: motorun kendisi. `engine/sound.ts`: oyunlar için tipleri.
- `bank/voices/index.json` ve ünite başına bir `*.mp3` (48 kbit/s). Her mp3 ünitenin kayıtlarını arka arkaya içerir; dinleyerek denetlemek için normal bir oynatıcıda açılabilir.
- `scripts/voices/`: kayıtları üreten araçlar.

## Yeni kayıt üretmek
Seed dosyalarına ya da dünya havuzuna (`w-<konu>` ve kalıplar için `p-<konu>` paketleri, [WORLD_WORDS.md](WORLD_WORDS.md)) kelime eklenince (ya da `scripts/voices/extra.json` değişince) kayıtlar yeniden üretilir; `tests/voice.test.ts` eksik kaydı yakalar. Python 3.12 ve ffmpeg gerekir:
```
pip install kokoro-onnx "misaki[en]" sherpa-onnx soundfile num2words onnx   # spacy-curated-transformers hata verirse kaldırın
# modeller (VOICE_MODELS klasörüne): GitHub'da thewh1teagle/kokoro-onnx "model-files-v1.0" (kokoro-v1.0.onnx, voices-v1.0.bin)
#   ve k2-fsa/sherpa-onnx "asr-models" (sherpa-onnx-nemo-parakeet-tdt-0.6b-v2-int8)
export VOICE_MODELS=/modeller
python scripts/voices/record.py /calisma 0/2 & python scripts/voices/record.py /calisma 1/2   # iki çekirdek; yarıda kesilirse sürer
python scripts/voices/pack.py /calisma
```
Bankada kaydı olan metin yeniden söyletilmez; `pack.py` onu aynen kullanır. Bir kaydı yenilemek için `record.py /calisma tekrar="teacher"`. Tezahürat yalnız değişecekse `crowd.py /calisma/cheer.flac` ile üretilir.

Model tek söylenen sözcüğün başına ve sonuna fazladan kısa bir ünlü kattığı için metin iki kısa cümlenin arasında söyletilir, öndeki duraklama uzatılır ve sözcük sessizlikten kesilir (`synth`). Ses ile telaffuz sözlüğü aynı aksandan olmalıdır; Amerikan sesi İngiliz telaffuzuyla "short" ile "shot" gibi sözcükleri karıştırdı. Başka ses için `voicekit.py` içinde `VOICES`, aksan değişecekse `_g2p`, `SAY` ve `TAIL` değiştirilir. Kullanılanlar: am_michael (main), af_heart (second), am_fenrir (yedek).

Her kayıt konuşma tanıma ile dinlenip metinle karşılaştırılır; yanlışsa başka hız ve sesle yeniden denenir. Tanıyıcı eksik sesleri kendi tamamladığı için ilk yumuşak ses (s, f, h...) ve sondaki "s" ayrıca ölçülür. Yine de hiçbir kayıt insan kulağıyla tek tek denetlenmedi; yanlış duyulan sözcüğü öğretmen bildirince `SAY` tablosuna okunuşu eklenip o kayıt yenilenir. Özel adların ve sözlüğün yanlış okuduğu sözcüklerin okunuşu `voicekit.py` içindeki `SAY` tablosundadır.

## Kaynak ve lisans
Sesler gerçek bir kişinin kaydı değildir: Kokoro-82M (hexgrad, Apache-2.0) ses modeliyle üretildi. Telaffuz sözlüğü misaki (MIT/Apache-2.0), Amerikan İngilizcesi. Yazım bankadaki gibi (İngiliz) kalır. Tezahürat aynı modelin seslerinden, alkış koddan üretildi. Efektler tarayıcıda üretilir.
- `prepare([ünite])` o ünitenin dosyasını indirir ve ortak kelimeleri de o dosyadan çalar. Dosya inmeden dokunulursa yalnız o kelimenin parçası istenir (HTTP Range); sunucu parça göndermiyorsa bütün dosya beklenir.
- 2 saniyeden uzun sessizlikten sonra konuşmadan önce 0,25 sn duyulmayacak kadar kısık hışırtı çalınır: uyuyan hoparlör ya da Bluetooth kısa kelimenin başını yutmasın.

## Ses yüksekliği (2026-12-24)
Kayıtlar yaklaşık -22 LUFS'tur ve telefonda kısık kalıyordu. `bank/voice.js` içindeki `loud()` çalarken sıkıştırıp yükseltir: yaklaşık -14 LUFS, tepe -1 dBFS. Dosyalar değişmedi; bütün oyunlar ve panel aynı yüksekliği alır. Kendi karıştırıcısı olan oyun `output` ile çıkışı verir (örnek: `games/wheel/audio.ts`).

## Yeni oyunların sesi (2026-12-26)
Öğretmen bundan sonraki kayıtlar için Supertonic 2, ses 5'i seçti; ilk kullanan Echo Cave (`games/echo/voice`, `scripts/voices/echo_record.py`). Ortak motorun kayıtları değişmedi. Bu sesi kullanan oyunda "Computer-made voice" yazısı bulunmalıdır (model lisansı).

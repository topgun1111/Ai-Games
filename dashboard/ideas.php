<?php
declare(strict_types=1);
require __DIR__ . '/page.php';

/** Fikirler: konular ve oyun fikirleri, akıl haritası ve öncelik listesi olarak. Kayıt: dashboard/ideas-lib.php */
panel_start('ideas', 'Fikirler', ['ideas.css'], "; script-src 'self'; connect-src 'self' https://raw.githubusercontent.com");
?>
<div class="bar">
<div class="views" role="group" aria-label="Görünüm"><button id="as-map" aria-pressed="true">Harita</button><button id="as-list" aria-pressed="false">Sıra listesi</button></div>
<button id="add" class="primary">Fikir ekle</button>
<button id="text">Metin</button>
<button id="copy">Şifreli kopya</button>
<label class="check"><input type="checkbox" id="done">Bitenleri göster</label>
<p id="state" role="status" class="muted"></p>
</div>
<div id="map" tabindex="0" aria-label="Fikir haritası"><div id="space"><div id="tree"></div></div></div>
<div class="zoom"><button id="out" aria-label="Uzaklaş">−</button><button id="fit">Sığdır</button><button id="in" aria-label="Yakınlaş">+</button></div>
<div id="list" hidden></div>
<div id="toast" role="status" hidden></div>

<dialog id="edit"><form method="dialog">
<h2 tabindex="-1">Fikir</h2>
<label>Adı<input id="e-text" maxlength="120" required autocomplete="off"></label>
<label>Not<textarea id="e-note" rows="4" maxlength="2000"></textarea></label>
<fieldset><legend>Öncelik</legend><div class="pick">
<?php foreach ([1 => 'Önce', 2 => 'Sonra', 3 => 'Bir gün', 0 => 'Yok'] as $n => $t): ?>
<label><input type="radio" name="priority" value="<?= $n ?>"><span class="p<?= $n ?>"><?= $t ?></span></label>
<?php endforeach; ?>
</div></fieldset>
<label>Durum<select id="e-status"><option value="idea">Fikir</option><option value="doing">Yapılıyor</option><option value="done">Bitti</option></select></label>
<label>Hangi dalda<select id="e-parent"></select></label>
<div class="buttons"><button class="primary" id="e-save" value="save">Kaydet</button><button type="button" id="e-under">Altına ekle</button><button type="button" id="e-delete" class="danger">Sil</button><button type="button" class="close">Vazgeç</button></div>
</form></dialog>

<dialog id="bulk"><form method="dialog">
<h2>Metin</h2>
<p class="small">Her satır bir fikir. Altına girecek satırın başına iki boşluk koyun. Öncelik için sona !1, !2 ya da !3 yazın. Aynı adlı fikir iki kez eklenmez.</p>
<textarea id="b-text" rows="12" spellcheck="false" aria-label="Fikirler"></textarea>
<div class="buttons"><button class="primary" value="save">Haritaya ekle</button><button type="button" id="b-fill">Haritadaki fikirleri kopyala</button><button type="button" class="close">Kapat</button></div>
</form></dialog>

<dialog id="safe"><div>
<h2>Şifreli kopya</h2>
<p id="s-state"></p>
<form id="s-new"><label>Yeni kopya şifresi<input id="s-password" type="text" minlength="16" maxlength="200" required autocomplete="off" spellcheck="false"></label>
<p class="small">GitHub deposu herkese açık olduğu için uzun bir şifre gerekir ve panel şifresi kullanılamaz. Şifreyi başka bir yere yazın: unutulursa kopya açılamaz.</p>
<div class="buttons"><button class="primary">Bu şifreyi kullan</button><button type="button" id="s-suggest">Şifre öner</button></div></form>
<form id="s-open"><label>GitHub'daki kopyayı geri yükle<input id="s-old" type="password" required autocomplete="off" placeholder="Kopya şifresi"></label>
<div class="buttons"><button>Geri yükle</button><button type="button" class="close">Kapat</button></div></form>
<p class="error" id="s-error" role="alert"></p>
</div></dialog>
<script src="ideas.js?v=<?= (int) filemtime(__DIR__ . '/ideas.js') ?>"></script>
<?php
panel_end();

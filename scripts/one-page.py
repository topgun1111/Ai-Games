import re, glob, sys; D = sys.argv[1]
h=open(D+'/index.html').read()
css=''.join(open(f).read() for f in glob.glob(D+'/assets/*.css')); js=''.join(open(f).read() for f in glob.glob(D+'/assets/*.js'))
h=re.sub(r'<script type="module"[^>]*></script>','',h); h=re.sub(r'<link rel="stylesheet"[^>]*>',lambda m:'<style>'+css+'</style>',h)
import base64, os
# Sekme simgesi olan resim satır içine alınmaz; koddaki adresi de burada veri adresine çevrilir.
for f in glob.glob(D+'/assets/*'):
    if f.endswith(('.css','.js')): continue
    n=re.escape(os.path.basename(f)); u='data:image/'+f.rsplit('.',1)[1]+';base64,'+base64.b64encode(open(f,'rb').read()).decode()
    js=re.sub(r'""\+new URL\(["`\']'+n+r'["`\'],\s*import\.meta\.url\)\.href',lambda m:'"'+u+'"',js); h=h.replace('./assets/'+os.path.basename(f),u)
    assert os.path.basename(f) not in js, f
h=h.replace('</body>','<script type="module">'+js.replace('</script','<\\/script')+'</script></body>'); open(D+'/game.html','w').write(h); print(len(h)/1e6,'MB',h.count('src="./'))

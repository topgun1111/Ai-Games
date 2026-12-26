import re, glob, sys; D = sys.argv[1]
h=open(D+'/index.html').read()
css=''.join(open(f).read() for f in glob.glob(D+'/assets/*.css')); js=''.join(open(f).read() for f in glob.glob(D+'/assets/*.js'))
h=re.sub(r'<script type="module"[^>]*></script>','',h); h=re.sub(r'<link rel="stylesheet"[^>]*>',lambda m:'<style>'+css+'</style>',h)
h=h.replace('</body>','<script type="module">'+js.replace('</script','<\\/script')+'</script></body>'); open(D+'/game.html','w').write(h); print(len(h)/1e6,'MB',h.count('src="./'))

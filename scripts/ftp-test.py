import os, socket, subprocess
h=os.environ['FTP_HOST']; ip=socket.gethostbyname(h)
for name,port in (('FTP',21),('FTPS',990),('web',80),('web guvenli',443),('cPanel',2083)):
    try: socket.create_connection((ip,port),12).close(); r='acik'
    except Exception as e: r=type(e).__name__+' '+str(e)
    print('KAPI',name,port,r,flush=True)
for u,p in (('http://playtownenglish.com/',80),('https://playtownenglish.com/',443)):
    r=subprocess.run(['curl','-sSk','--max-time','20','--resolve',f'playtownenglish.com:{p}:{ip}','-o','/dev/null','-w','%{http_code} %{redirect_url}',u],capture_output=True,text=True); print('KAPI',u,r.stdout,r.stderr[:150])

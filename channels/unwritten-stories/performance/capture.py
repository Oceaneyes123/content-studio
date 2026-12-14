import os,sys,threading,http.server,base64,subprocess
from pathlib import Path
from playwright.sync_api import sync_playwright
os.chdir(Path(__file__).resolve().parent.parent)
out=Path('../../productions/unwritten-stories/performance-tests').resolve()
out.mkdir(exist_ok=True,parents=True)
class Static(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*args):pass
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),Static)
threading.Thread(target=server.serve_forever,daemon=True).start()
ids=sys.argv[2:] or 'face walk seat book press drawer door pass duo'.split()
with sync_playwright() as pw:
 b=pw.chromium.launch(args=['--enable-unsafe-swiftshader'])
 p=b.new_page()
 p.on('pageerror',lambda e: print(e))
 p.goto(f'http://127.0.0.1:{server.server_port}/performance/')
 p.wait_for_function('!!window.draw',timeout=4000)
 for name in ids:
  print(name,p.evaluate("""id=>{const a=Array.from({length:151},(_,i)=>draw(id,i/30,false)); const max=Math.max(...a.map(v=>v.error)),gap=Math.max(...a.map(v=>v.padGap??0));if(max>.001||gap>.001)throw Error(id+' '+max+' '+gap);return [max,gap]}""",name),flush=True)
  def frame(t):
   return base64.b64decode(p.evaluate("""([id,t])=>{draw(id,t);return document.querySelector('canvas').toDataURL('image/jpeg',.96).split(',')[1]}""",[name,t]))
  ref=frame(2)
  frame(.61)
  assert ref==frame(2),name
  if sys.argv[1]=='movie':
   proc=subprocess.Popen('ffmpeg -loglevel error -y -framerate 30 -f image2pipe -vcodec mjpeg -i - -c:v libx264 -crf 16 -preset veryfast -pix_fmt yuv420p -movflags faststart'.split()+[str(out/(name+'.mp4'))],stdin=subprocess.PIPE)
   for i in range(150):proc.stdin.write(frame(i/30))
   proc.stdin.close()
   assert proc.wait()==0
  else:
   for i,t in enumerate([0,1.56,2.48,3.94]):(out/f'{name}{i}.jpg').write_bytes(frame(t))
 b.close()

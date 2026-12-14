"""Render the editable rig in fixed reference coordinates and measure its silhouette."""
import json
import base64
import sys
import cv2
import numpy as np
from capture_design import Handler, OUT, HTML, CHAR_REF, http, threading, sync_playwright
class MatchHandler(Handler):
    def translate_path(self, path):
        if path.startswith('/__comparison__/'):
            candidate=(OUT/path.split('/',2)[2]).resolve()
            if candidate.is_relative_to(OUT) and candidate.suffix=='.png':
                return str(candidate)
        return super().translate_path(path)

def compare(ref, model):
    ref,model=[im.astype('float32') for im in [ref,model]]
    masks=[]
    for im in [ref,model]:
        bg=np.median(im[:, :6],axis=(0,1))
        mask=np.linalg.norm(im-bg,axis=2)>38
        masks.append(mask)
    union=masks[0]|masks[1]
    a,b=[cv2.cvtColor(im,cv2.COLOR_BGR2GRAY) for im in [ref,model]]
    blur=lambda x:cv2.GaussianBlur(x,(11,11),1.5)
    x,y=blur(a),blur(b)
    ssim=((2*x*y+6.5025)*(2*(blur(a*b)-x*y)+58.5225))/((x*x+y*y+6.5025)*(blur(a*a)+blur(b*b)-x*x-y*y+58.5225))
    return dict(iou=float((masks[0]&masks[1]).sum()/union.sum()),ssim=float(ssim[union].mean()),mae=float(abs(a-b)[union].mean()))

def run(tag, previous="baseline"):
    out=OUT/tag
    out.mkdir(exist_ok=True)
    server=http.server.ThreadingHTTPServer(('127.0.0.1',0),MatchHandler)
    threading.Thread(target=server.serve_forever,daemon=True).start()
    refs=cv2.imread(str(CHAR_REF))
    report={}
    with sync_playwright() as pw:
        browser=pw.chromium.launch(args=['--enable-unsafe-swiftshader'])
        page=browser.new_page()
        page.goto(f'http://127.0.0.1:{server.server_port}/__design_capture__.html')
        page.wait_for_function('!!window.renderPose',timeout=5000)
        for i,(name,yaw) in enumerate(zip(['front','turn','side','back'],[0,.87,1.57,3.14159])):
            x=[282,608,913,1255][i]
            cfg=dict(cam=[1.78*300/590,1.78,.86,590],pose=dict(yaw=yaw))
            raw=page.evaluate('cfg=>renderPose(cfg)',cfg)
            (out/(name+'.png')).write_bytes(base64.b64decode(raw))
            model=cv2.imread(str(out/(name+'.png')))
            report[name]=compare(refs[:590,x-150:x+150],model)
        for i,(name,pose) in enumerate([('neutral',dict(turn=.07,tilt=.04,pitch=.02)),('doubt',dict(turn=.24,tilt=-.02,pitch=.08,gaze=.78,brow=.25,asym=.28,squint=.26)),('alarm',dict(turn=.20,tilt=.04,pitch=-.09,gaze=-.06,brow=-.38,squint=-.26,jaw=.70,round=.22)),('blink',dict(blink=1))]):
            cfg=dict(cam=[.414,.414,1.538,600],pose=pose)
            raw=page.evaluate('cfg=>renderPose(cfg)',cfg)
            (out/(name+'.png')).write_bytes(base64.b64decode(raw))
        page.goto(f'http://127.0.0.1:{server.server_port}/performance/compare.html')
        for file in ['faces','body','angles','expressions','features','anatomy']:
            data=page.evaluate('args=>sheet(...args)',[file,tag,previous])
            (out/(file+'.png')).write_bytes(base64.b64decode(data))
            if file in ('features', 'anatomy'):
                board = cv2.imread(str(out/(file+'.png')), cv2.IMREAD_GRAYSCALE)
                errors = {}
                for name, boxes in page.evaluate('window.featureCrops').items():
                    art, old, new = [board[y:y+h, x:x+w] for x,y,w,h in boxes]
                    errors[name] = {
                        key: round(float(cv2.absdiff(art, image).mean()), 2)
                        for key, image in [('previous', old), ('updated', new)]
                    }
                filename = 'feature-mae.json' if file == 'features' else 'anatomy-mae.json'
                (out/filename).write_text(json.dumps(errors, indent=2))
        browser.close()
    (out/'metrics.json').write_text(json.dumps(report,indent=2))
    print(report)
if __name__=='__main__':run(*sys.argv[1:])

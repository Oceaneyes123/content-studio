from pathlib import Path
import subprocess
import cv2
import numpy as np

folder = Path(__file__).resolve().parents[3] / 'productions/unwritten-stories/performance-tests'
clips = {'face':'Gaze and reaction','walk':'Walk and settle','seat':'Stand and sit',
         'press':'Switch contact','drawer':'Drawer slide','door':'Door swing',
         'book':'Two-hand lift','pass':'Transfer','duo':'Speaker and listener'}
rows = []
cmd = 'ffmpeg -loglevel error -y -f rawvideo -pix_fmt bgr24 -s 960x540 -r 30 -i - -c:v libx264 -preset fast -crf 16 -movflags faststart -pix_fmt yuv420p'.split()
with subprocess.Popen(cmd+[str(folder/'performance-review.mp4')],stdin=subprocess.PIPE) as ff:
    for index,(name,title) in enumerate(clips.items(),1):
        v=cv2.VideoCapture(str(folder/(name+'.mp4')))
        assert v.get(cv2.CAP_PROP_FPS)==30
        row=[]
        for i in range(150):
            ok,frame=v.read()
            assert ok and frame.shape==(540,960,3)
            if i in [8,47,73,116]:
                row.append(cv2.resize(frame,(288,162),interpolation=cv2.INTER_AREA))
            text=f'{index:02}   /   {title}'
            font=cv2.FONT_HERSHEY_SIMPLEX
            cv2.rectangle(frame,(16,16),(42+cv2.getTextSize(text,font,.55,1)[0][0],52),(31,20,8),-1)
            cv2.rectangle(frame,(16,16),(19,52),(124,193,241),-1)
            cv2.putText(frame,text,(30,40),font,.55,(220,243,255),1,cv2.LINE_AA)
            ff.stdin.write(frame.tobytes())
        assert not v.read()[0]
        v.release()
        rows.append(np.hstack(row))
    ff.stdin.close()
    assert ff.wait()==0
cv2.imwrite(str(folder/'motion-sheet.jpg'),np.vstack(rows))

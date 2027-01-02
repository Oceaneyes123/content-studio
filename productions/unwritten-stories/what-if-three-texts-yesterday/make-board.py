"""Deterministic, provisional timeline authoring from one spoken unit per source row."""
from pathlib import Path
import json, re
p=Path(__file__).parent
source=(p/'board-source.txt').read_text().splitlines()
cycles=[]; group=[]
for line in source:
    if line.startswith('#'):
        if group: cycles.append(group)
        group=[]
    elif line.strip():
        loc,action,text=line.split('|',2)
        group.append((loc,action,text))
cycles.append(group)
action_specs={
'due':('notice','focused','rub notice / check deadline','MOTIVATED_MOVE',55),
'phone':('phone','focused','raise or inspect phone; gaze follows screen','MOTIVATED_MOVE',60),
'send':('phone','focused','thumb taps send arrow and stays at edge','MOTIVATED_MOVE',70),
'rewind':('clock','surprised','light flicker; clock reverses and match-cut context','MOTIVATED_MOVE',45),
'cash':('phone','surprised','bank balance visible; hand tightens on phone','LOCKED_EVIDENCE',65),
'shock':('hero','surprised','head pulls back; eyebrows rise; look at source','MOTIVATED_MOVE',65),
'slots':('phone','focused','three persistent message slots display state','LOCKED_EVIDENCE',60),
'wallet':('wallet','sad','open almost empty wallet; lower head','MOTIVATED_MOVE',65),
'bill':('notice','focused','finger holds notice while paper tilts','MOTIVATED_MOVE',55),
'brother':('noah','neutral','Noah approaches or gestures toward brother','MOTIVATED_MOVE',40),
'interview':('letter','happy','interview folder or offer revealed with actor','MOTIVATED_MOVE',48),
'talk':('two','focused','perform conversational hand and head gesture','SUBTLE_DRIFT',50),
'photo':('photo','sad','photo in foreground; pause and look at familiar faces','MOTIVATED_MOVE',55),
'alarm':('door','neutral','exit threshold; rack from actor to open door','MOTIVATED_MOVE',35),
'alert':('phone','surprised','screen wakes; shoulders tense; attention turns','MOTIVATED_MOVE',55),
'calendar':('phone','focused','calendar date flips to yesterday, inbox remains','MOTIVATED_MOVE',65),
'words':('phone','focused','ten word count highlights as text completes','LOCKED_EVIDENCE',70),
'recall':('hero','sad','head turns as two timeline experiences overlap','MOTIVATED_MOVE',55),
'warn':('phone','focused','read permanent limit or consequential warning','MOTIVATED_MOVE',55),
'news':('phone','focused','article and red suitcase photo scroll into view','MOTIVATED_MOVE',65),
'case':('case','focused','red suitcase physical reveal or transfer','MOTIVATED_MOVE',45),
'stamp':('stamp','surprised','latch opens; stamp collection visible in physical case','MOTIVATED_MOVE',60),
'receipt':('receipt','focused','transaction receipt held in foreground','MOTIVATED_MOVE',55),
'thought':('hero','focused','eyes track receipt then app; lips tighten','MOTIVATED_MOVE',60),
'type':('phone','focused','thumb types into phone, posture leans in','MOTIVATED_MOVE',65),
'msg1':('phone','focused','first complete instruction rests on physical screen','LOCKED_EVIDENCE',65),
'msg2':('phone','focused','second complete instruction rests on physical screen','LOCKED_EVIDENCE',65),
'msg3':('phone','focused','third complete instruction rests on physical screen','LOCKED_EVIDENCE',65),
'bonus':('receipt','surprised','dealer premium deadline on receipt','MOTIVATED_MOVE',55),
'clock':('clock','focused','tilt or rack focus toward actual time','MOTIVATED_MOVE',55),
'walk':('two','neutral','brothers move side by side with linked eyelines','MOTIVATED_MOVE',35),
'queue':('case','focused','walk toward auction counter; wait behind marker','MOTIVATED_MOVE',36),
'pay':('receipt','happy','collector pays; visible suitcase and cash receipt','MOTIVATED_MOVE',45),
'dream':('hero','focused','look toward unpaid notice and imagined balance','MOTIVATED_MOVE',55),
'text':('phone','focused','new text composed; glance toward Noah','MOTIVATED_MOVE',60),
'happy':('hero','happy','actor smiles; body relaxes as attention lifts','MOTIVATED_MOVE',50),
'mop':('table','focused','sleeve or hand sweeps table then movement slows','MOTIVATED_MOVE',45),
'call':('phone','focused','phone rings in right hand; attention waits','MOTIVATED_MOVE',50),
'empty':('noah','sad','track past empty space where brother should be','MOTIVATED_MOVE',40),
'worried':('hero','sad','look toward missing shoes; restlessness escalates','MOTIVATED_MOVE',60),
'hospital':('phone','surprised','hospital notification appears with wristband image','MOTIVATED_MOVE',65),
'bed':('noah','sad','approach brother beside bed in clinical light','MOTIVATED_MOVE',40),
'bandage':('noah','sad','bandage revealed from Noah’s shoulder to wrist','MOTIVATED_MOVE',70),
'say':('noah','sad','Noah addresses protagonist, restrained head and hand movement','SUBTLE_DRIFT',58),
'rain':('two','focused','rain crosses layered foreground; wet route established','MOTIVATED_MOVE',35),
'bike':('bike','sad','empty bicycle beside wet road; interview folder dropped','MOTIVATED_MOVE',45),
'hurt':('noah','sad','brother looks away; letter hangs nearby','MOTIVATED_MOVE',55),
'money':('phone','focused','offer money without covering Noah’s reaction','MOTIVATED_MOVE',50),
'sad':('hero','sad','actor looks downward; breathing and shoulders tighten','SUBTLE_DRIFT',65),
'stand':('door','sad','step away toward corridor doorway','MOTIVATED_MOVE',35),
'delete':('phone','focused','erase drafted text or close app according to state','MOTIVATED_MOVE',60),
'relief':('hero','happy','actor releases breath; shoulders lower; reach table','MOTIVATED_MOVE',50),
'umbrella':('two','happy','shared umbrella covers both brothers','MOTIVATED_MOVE',35),
'hug':('two','happy','gentle hand touches shoulder; brother responds','MOTIVATED_MOVE',45),
'zero':('phone','focused','zero remaining; physical receiver goes dark','LOCKED_EVIDENCE',65),
'door':('door','surprised','door opens; actor turns to threshold','MOTIVATED_MOVE',35),
'coffee':('table','happy','pour tea beside two mugs; settled company','MOTIVATED_MOVE',50),
}
# Shot-specific visual designs for repeated semantic actions, no synthetic title cards.
overrides={
 'By midnight, you need twelve hundred dollars.':('notice','Push toward red $1,200 rent notice beside $40 bank display; worried You reaches toward it.'),
 'Your phone offers three messages to yesterday.':('phone','Rack from You’s raised eyebrows to the screen reading SEND TO YESTERDAY / 3.'),
 'You press SEND.':('phone','Hand descends toward gold SEND control; first opening beat shows slot 1 committing.'),
 'The clock flickers.':('clock','Clock hand jumps backward under a cool light flicker; frame direction stays stable.'),
 'Twelve thousand dollars lands in your account.':('phone','Matched phone angle: display changes from $40 to $12,000 while You watches.'),
 'Two messages left.':('phone','Three-slot receipt with first slot darkened and count 2.'),
 'Your forty dollars becomes twelve thousand.':('phone','Match the opening receipt exactly: same first message transaction, not another send.'),
 'Your bank account jumps to eighteen thousand dollars.':('phone','Cash receipt becomes $18,000 with two slots marked sent, one open.'),
 'You laugh so loudly you spill your drink.':('table','You throws shoulders back, knocks mug sideways; visible small tea spill on table.'),
 'His chair is empty.':('noah','Empty chair and untouched mug in foreground; You checks door.'),
 'His shoes are gone.':('door','Shoe rack empty at the door; You’s phone held at waist.'),
 'A picture shows a hospital wristband.':('phone','Screen shows pale wristband and HOSPITAL; frame includes You’s frozen face.'),
 'You find your brother in a hospital bed.':('noah','Wide clinical room: Noah with arm sling beside bed; You enters foreground.'),
 'His interview suit hangs from a chair.':('letter','Rack from blazer draped over hospital chair to folded interview appointment.'),
 'Noah looks at you.':('noah','Reverse from You’s shoulder; Noah turns his eyes before speaking.'),
 'He had taken his bicycle in the rain.':('bike','Noah bicycle flashback; wet driveway and wheels in motion, no crash depiction.'),
 'He never reached his interview.':('bike','Empty bicycle lies beside scattered appointment folder; rain falls, no injury detail.'),
 'And every version still involves the suitcase.':('phone','Typed draft evaporates one character group at a time; red suitcase thumbnail lingers.'),
 'He wants another suitcase from the same auction.':('case','Collector beside locked cases holds up phone at shop counter.'),
 'Your wallpaper shows Noah holding his first model bridge.':('photo','Phone wallpaper and physical childhood photo frame; miniature cardboard truss.'),
 'The interview door opening.':('door','Match his hopeful face to opening interview doorway.'),
 'You have to make the last one unmistakable.':('phone','Third blank message slot opens; You squares shoulders and begins typing.'),
 'The fluorescent corridor disappears.':('clock','Clinical light dims into warm home by timed match cut, not a fall.'),
 'And Noah is still not in the kitchen.':('noah','Empty seat echo earlier empty chair, temporarily unresolved.'),
 'It rings once.':('phone','One pulse on call timer; You leans forward.'),
 'Twice.':('phone','Second ring pulse, no new camera geography.'),
 '"Hey, I\'m coming home."':('noah','Noah alive and smiling outdoors, phone held near ear.'),
 'You see your own phone receive all three messages.':('phone','Yesterday’s inbox shows all three numbered messages with newest marked priority.'),
 'The first tells you to buy the suitcase.':('phone','Highlight received message #1 only, all three still present.'),
 'The second tells you to send Noah.':('phone','Highlight received message #2 only; no new send.'),
 'The third tells you to ignore both.':('phone','Highlight overriding #3; first two crossed out as instructions, not messages.'),
 'You put your phone into your pocket.':('hero','Phone lowers out of sight against jacket pocket, no new message.'),
 'An apprenticeship offer.':('letter','Noah turns physical acceptance envelope toward You; large OFFER heading.'),
 'The app closes.':('phone','Zero-slot app fades to ordinary black phone screen.'),
 'Noah steps inside carrying two bags of groceries.':('door','Noah enters through home door holding two brown bags, matching warm light.'),
 'He takes out his apprenticeship letter.':('letter','Noah places offer on table next to unpaid notice.'),
 'You have forty dollars, not twelve hundred.':('notice','Tilt from $40 on phone to red $1,200 on notice; no fantasy cash.'),
 'The landlord agrees to discuss a plan tomorrow.':('phone','Call answered; physical notice remains UNPAID, phone reads DISCUSS TOMORROW.'),
 'You set the phone under Dad\'s photograph.':('photo','Lower exhausted phone beside Dad’s framed photo and open empty mug.'),
 'He pours two fresh cups of tea.':('table','Noah tilts teapot; two cups fill at kitchen table as You watches.'),
 'The kitchen suddenly feels full again.':('two','Wide echo of opening’s empty cups, now brothers and steaming tea together.'),
 'The last one brings your brother back.':('two','Hold their shared relaxed posture; counter remains zero, no money restored.'),
}
fx_slots=3; balance=40; sent=[]; start=0; shots=[]; cycle_ends=[]
messages={1:'Buy red suitcase at library auction before noon. Keep receipt.',
          2:'Send Noah for suitcase. Meet collector downtown before eleven today.',
          3:'Skip auction. Ignore both texts. Walk Noah to his interview.'}
def state():
  return {'sent':sent.copy(),'remaining':3-len(sent),'bankBalance':balance,'rentDue':1200,'noah':'injured' if sent==[1,2] else 'safe'}
def sec(v): return round(v*60/165,6)
for c,lines in enumerate(cycles,1):
  for loc,action,text in lines:
    id=f'S{len(shots)+1:03}'; before=state(); event=None
    if c==1 and text=='You press SEND.':
      sent=[1];balance=12000;event='SEND_1_COLD_OPEN'
    elif text=='Ten minutes earlier, your life looks different.':
      sent=[];balance=40;event='REWIND_TO_BEFORE_SEND'
    elif text=='You press the arrow.':
      sent=[1];balance=12000;event='REPLAY_SEND_1_SAME_TRANSACTION'
    elif text=='You send your second text.':
      sent=[1,2];balance=18000;event='SEND_2'
    elif c==3 and text=='You press SEND.':
      sent=[1,2,3];balance=40;event='SEND_3_OVERRIDE_FIRST_TWO'
    after=state()
    focus,expr,description,motion,lens=action_specs[action]
    if text in overrides: focus,description=overrides[text]
    # Narration sentence is the unique blocking cue; pair it with the reusable action.
    shot={'id':id,'cycle':c,'location':loc,'action':action,'text':text,'wordRange':[start,start+len(text.split())],
          'startSec':sec(start),'endSec':sec(start+len(text.split())),'camera':{'mode':motion,'lensMm':lens,'focus':focus,'variant':(len(shots)%5),'direction':description},
          'staging':description,'emotion':expr,'economy':{'before':before,'after':after,'event':event},'audio':{'cueId':f'FX_{id}_{action.upper()}','placeholder':True},'transition':'matched-action continuation' if len(text.split())<=3 else 'motivated cut'}
    shots.append(shot);start+=len(text.split())
  cycle_ends.append(sec(start))
data={'schemaVersion':1,'title':'What If You Could Send 3 Texts to Yesterday?','status':'provisional_board_no_audio','wpm':165,
      'wordCount':start,'durationSec':sec(start),'shotCount':len(shots),'cycleEndsSec':cycle_ends,'messages':messages,'shots':shots}
(p/'board.json').write_text(json.dumps(data,ensure_ascii=False,indent=2)+'\n')
(p/'SCRIPT.md').write_text('# '+data['title']+'\n\n## Narration\n\n'+'\n\n'.join('\n\n'.join(x[2] for x in block) for block in cycles)+'\n')
rows=['# Storyboard','',f'{len(shots)} shots · {start} words · {sec(start):.2f}s at 165 WPM. Timing is provisional. Each sentence/complete 10-word message is a separate authored shot.','',
      '| Shot / Cycle | Time (s) | Words | Spoken narration | Set · Mode/lens | Staging | Remaining / Balance |','|---|---|---|---|---|---|---|']
for r in shots:
 a=r['economy']['after'];cam=r['camera'];rows.append(f"| {r['id']} / {r['cycle']} | {r['startSec']:.2f}–{r['endSec']:.2f} | {'–'.join(map(str,r['wordRange']))} | {r['text']} | {r['location']} · {cam['mode']} {cam['lensMm']}mm | {r['staging']} | {a['remaining']} / ${a['bankBalance']:,} |")
(p/'BOARD.md').write_text('\n'.join(rows)+'\n')
print(start,len(shots),sec(start),cycle_ends)

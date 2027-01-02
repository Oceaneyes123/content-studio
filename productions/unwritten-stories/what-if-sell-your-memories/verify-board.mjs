import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read = name => readFileSync(new URL(name, import.meta.url), 'utf8');
const board = JSON.parse(read('board.json'));
const narration = read('SCRIPT.md').split(/## Narration\r?\n/)[1].trim();
const normalize = s => s.replace(/\s+/g,' ').trim();
const shots = board.shots;
assert.equal(board.status,'provisional_board_no_audio');
assert.equal(shots.length,188);
assert.equal(board.shotCount,shots.length);
assert.equal(normalize(shots.map(s=>s.text).join(' ')),normalize(narration));
assert.equal(new Set(shots.map(s=>s.id)).size,shots.length);
assert.equal(new Set(shots.map(s=>s.audio.cueId)).size,shots.length);
assert.equal(new Set(shots.map(s=>s.staging)).size,shots.length);
let word=0, sec=0, before={sold:[],remaining:6,earned:0,bankBalance:0,paidToBank:0};
const unique=new Set(); const modes=['MOTIVATED_MOVE','SUBTLE_DRIFT','LOCKED_EVIDENCE','SHOCK_HOLD'];
for (const [i,s] of shots.entries()){
 assert.equal(s.id,`S${String(i+1).padStart(3,'0')}`);
 assert.deepEqual(s.wordRange,[word,word+s.text.split(/\s+/).length]);
 assert.equal(s.startSec,sec); assert.ok(s.endSec>sec);
 assert.ok(Math.abs(s.startSec-word*60/board.wpm)<1e-5);
 word=s.wordRange[1]; sec=s.endSec;
 assert.ok(Math.abs(sec-word*60/board.wpm)<1e-5);
 assert.ok(modes.includes(s.camera.mode)); assert.ok(board.sets[s.location]);
 assert.deepEqual(s.economy.before,before);
 const {sold,remaining,earned,bankBalance,paidToBank}=s.economy.after;
 assert.equal(sold.length,new Set(sold).size);assert.equal(remaining,6-sold.length);assert.equal(earned,sold.length*1000);assert.equal(bankBalance,earned-paidToBank);
 if (s.economy.event?.startsWith('SELL_')&&s.id!=='S003') unique.add(s.economy.event.slice(5));
 if (s.economy.event==='REPLAY_SAME_TX_breakfast') unique.add('breakfast');
 if (s.economy.event==='REWIND_COLD_OPEN_SAME_TRANSACTION')assert.equal(earned,0);
 before=s.economy.after;
}
assert.equal(word,board.wordCount); assert.equal(sec,board.durationSec);
assert.equal(unique.size,6);assert.equal(before.earned,6000);assert.equal(before.remaining,0);assert.equal(before.paidToBank,6000);assert.equal(before.bankBalance,0);
const revealed=shots.filter(s=>/take care of her/i.test(s.text));assert.equal(revealed[0].id,'S143');
for(let c=1;c<=4;c++){const cycle=shots.filter(s=>s.cycle===c);assert.ok(cycle.length>0);const d=cycle.at(-1).endSec-cycle[0].startSec;assert.ok(d>=60&&d<=120);}
assert.ok(shots[2].endSec<=10);
assert.equal(shots.filter(s=>s.camera.mode==='LOCKED_EVIDENCE').length,11);
console.log(`Verified ${shots.length} sentence shots, ${word} exact spoken words, ${sec.toFixed(2)}s and six unique memory sales. Timing is provisional; visual and audio review not represented by this test.`);

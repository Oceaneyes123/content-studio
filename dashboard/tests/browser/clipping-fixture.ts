import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { db } from "../../src/server/db";

async function seed() {
  const root = process.env.CLIPPING_MEDIA_ROOT;
  if (!root || !process.env.CONTENT_STUDIO_DB) throw new Error("Set test-only media and database paths.");
  await mkdir(root, { recursive: true });
  const wordsPath = join(root, "context-words.json");
  const words = ["I", "never", "recommend", "this", "product", "for", "everyone", "but", "some", "people", "benefit"].map((word,index)=>({word,index,startMs:index*1000,endMs:(index+1)*1000}));
  await writeFile(wordsPath,JSON.stringify({words}));
  await db.clippingSource.create({data:{id:"context-fixture-source",title:"Fictional context example",rightsAttested:true,localFilePath:join(root,"fictional.mp4"),fileSha256:"context-fixture-hash",durationMs:11000}});
  await db.clippingTranscript.create({data:{id:"context-fixture-transcript",sourceId:"context-fixture-source",version:1,audioSha256:"fixture",asrModel:"fixture",computeType:"fixture",language:"en",wordCount:words.length,wordsJsonPath:wordsPath,segmentsJsonPath:wordsPath}});
  await db.clipProject.create({data:{id:"context-fixture-clip",sourceId:"context-fixture-source",transcriptVersionId:"context-fixture-transcript",title:"Context fixture",startMs:2000,endMs:8000,segmentsJson:[{inMs:2000,outMs:8000}],suggestedTitle:"Context fixture",humanMeaningVerified:false}});
}
seed().finally(()=>db.$disconnect()).catch(e=>{console.error(e);process.exitCode=1});

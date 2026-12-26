import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";
import { PrismaClient } from "../../src/generated/prisma/client";
import { databaseUrl } from "../../src/server/database-path";
const db=new PrismaClient({adapter:new PrismaBetterSqlite3({url:databaseUrl})});
async function main() {
  await db.channel.create({data:{id:"unwritten-stories",name:"Synthetic channel",color:"#123456"}});
  await db.contentFormat.create({data:{id:"synthetic-format",name:"Synthetic format"}});
  await db.production.create({data:{id:"scene-test",title:"Synthetic production",channelId:"unwritten-stories",formatId:"synthetic-format",platform:"YouTube"}});
  await db.analyticsConnection.create({data:{channelId:"unwritten-stories",youtubeChannelId:"synthetic",credentialRef:"synthetic",verifiedAt:new Date(),reportEnd:"2025-01-31"}});
  await db.youTubeVideo.create({data:{connectionId:"unwritten-stories",videoId:"episode0001",title:"Synthetic episode",publishedAt:new Date("2025-01-01T00:00:00Z"),durationSeconds:100,privacyStatus:"public",productionLink:{create:{productionId:"scene-test"}},analysis:{create:{retention:{start:"2025-01-01",end:"2025-01-31",samples:[{elapsedRatio:.29,watchRatio:1.2},{elapsedRatio:.3,watchRatio:1.1},{elapsedRatio:.31,watchRatio:1}]}}}}});
}
main().finally(()=>db.$disconnect());

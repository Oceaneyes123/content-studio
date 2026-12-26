import { expect, test } from "@playwright/test";
const manifest={schemaVersion:1,productionId:"scene-test",videoId:"episode0001",revision:"cut-1",timingBasis:"published-cut",durationSeconds:100,source:{timingRevision:"timing-1",cameraRevision:"camera-1"},shots:[{id:"a",sceneId:"one",start:0,end:29.5,text:"Synthetic opening",camera:{recipe:"Wide"}},{id:"b",sceneId:"two",start:29.5,end:100,text:"Synthetic line",camera:{recipe:"Close"}}]};
test("confirms a cut and persists local notes on both routes",async({page})=>{
  await page.goto("/productions/scene-test?tab=publishing");
  await page.getByLabel("Published-cut manifest (JSON)").setInputFiles({name:"invalid.json",mimeType:"application/json",buffer:Buffer.from("{}")});
  await expect(page.getByRole("alert")).toContainText("invalid");
  await page.getByLabel("Published-cut manifest (JSON)").setInputFiles({name:"cut.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify(manifest))});
  await expect(page.getByRole("heading",{name:"Preview this cut"})).toBeVisible();
  await page.getByLabel(/I reviewed this manifest/).check(); await page.getByRole("button",{name:"Confirm published cut"}).click(); await expect(page.getByRole("status")).toContainText("Published cut confirmed");
  await page.goto("/analytics/episodes/episode0001"); await page.getByText("Retention samples",{exact:true}).click(); await page.getByRole("row").filter({hasText:"110"}).getByRole("link",{name:"Inspect scene"}).click();
  const shot=page.locator("article").filter({has:page.getByRole("heading",{name:/two · Shot b/})}); await expect(shot.getByText("Synthetic line")).toBeVisible(); await shot.getByLabel("New editorial note").fill("Local synthetic note"); await shot.getByRole("button",{name:"Add note"}).click(); await expect(shot.getByRole("status")).toContainText("saved locally");
  await page.setViewportSize({width:390,height:844}); await page.goto("/productions/scene-test?tab=performance&sceneRatio=0.3#scene-inspector"); await page.getByText(/All local editorial notes/).click(); await expect(page.getByLabel("Editorial note for shot b")).toHaveValue("Local synthetic note"); await page.getByLabel("Editorial note for shot b").fill("Updated synthetic note"); await page.getByRole("button",{name:"Update note"}).click(); await expect(page.getByRole("status")).toContainText("saved locally"); page.once("dialog",dialog=>dialog.accept()); await page.getByRole("button",{name:"Delete note"}).click(); await expect(page.getByRole("status")).toContainText("deleted");
  await page.getByLabel("Jump to timestamp in seconds").fill("29.5"); await page.getByRole("button",{name:"Inspect timestamp"}).click(); await expect(page.getByRole("heading",{name:/two · Shot b/})).toBeVisible();
});

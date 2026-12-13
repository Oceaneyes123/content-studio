import {buildSync} from "esbuild";
import {readFileSync} from "node:fs";
import {createRequire} from "node:module";
import path from "node:path";
import ts from "typescript";

export function inspectStyle(plan, files, spec = {}) {
  const errors = [], warnings = [];
  const sets = new Set(plan.shots.map(s => s.setId));
  const cast = plan.actors.filter(a => sets.has(a.setId));
  let composer = false;
  for (const [file, source] of Object.entries(files)) {
    const tree = ts.createSourceFile(file, source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
    const layers = new Set();
    function visit(node) {
      if (ts.isJsxOpeningElement(node) || ts.isJsxSelfClosingElement(node)) {
        const tag = node.tagName.getText(tree);
        if (tag === "StudioSceneComposer") composer = true;
        if (/^(svg|canvas|img|video|AbsoluteFill|div)$/.test(tag)) layers.add(tag);
      }
      ts.forEachChild(node, visit);
    }
    visit(tree);
    if (layers.size) warnings.push(file + ": review " + [...layers].join(", ") +
      " for full-screen coverage or substitute characters. Inserts and diagrams are allowed.");
  }
  if (!composer) errors.push("Missing StudioSceneComposer in the episode or its local components.");
  if (!cast.length) {
    if (typeof spec.castFreeReason === "string" && spec.castFreeReason.trim())
      warnings.push("Verify a genuinely cast-free story: " + spec.castFreeReason);
    else errors.push("No engine actors in active sets. Use shared rigs or document a prop-only story in episode.json castFreeReason.");
  } else if (!cast.some(a => a.beats.length || a.waypoints?.length)) {
    warnings.push("No acting beats or movement. Inspect the cast in motion.");
  }
  if (!plan.shots.some(s => s.keys?.length > 1 || s.camPosEnd || s.follow))
    warnings.push("No authored camera arrivals detected. Review intentional holds and framing.");
  return {errors,warnings};
}

export function checkStyle(folder, spec) {
  const entry = path.join(folder,"episode.tsx");
  // Evaluate local plans so generated tracks and spread properties are checked too.
  const bundle = buildSync({entryPoints:[path.join(folder,"PLAN.ts")], platform:"node",
    packages:"external", bundle:true, write:false, format:"cjs"});
  const mod = {exports:{}};
  new Function("module","exports","require",bundle.outputFiles[0].text)(mod,mod.exports,createRequire(entry));
  const {metafile} = buildSync({entryPoints:[entry],bundle:true,write:false,metafile:true,
    packages:"external",external:["../../engine","../../engine/*"],jsx:"automatic"});
  const files = Object.fromEntries(Object.keys(metafile.inputs)
    .filter(f=>/\.[jt]sx?$/.test(f) && !path.resolve(f).startsWith(path.resolve("src/engine")+path.sep))
    .map(f=>[f,readFileSync(f,"utf8")]));
  const {errors,warnings} = inspectStyle(mod.exports.plan, files, spec);
  for (const message of warnings) console.warn("Style review:",message);
  if (errors.length) throw Error(errors.join("\n"));
  console.log("Style structure passed. Review cast, contacts, sets, lighting and camera in Studio.");
}

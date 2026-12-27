import { cp, mkdir, readFile, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const [episode, destination] = process.argv.slice(2);
if (!episode || !destination || !process.env.ESBUILD_MODULE) {
  throw new Error("Usage: ESBUILD_MODULE=/path/to/esbuild/lib/main.js node prepare-hyperframes.mjs EPISODE_DIR EMPTY_OUTPUT_DIR");
}
const { build } = await import(pathToFileURL(resolve(process.env.ESBUILD_MODULE)));
await mkdir(destination);
let scriptName = "SCRIPT.md";
const script = await readFile(resolve(episode, scriptName), "utf8").catch(error => {
  if (error.code !== "ENOENT") throw error;
  scriptName = "SCRIPT.reconstructed.md";
  return readFile(resolve(episode, scriptName), "utf8");
});
const narration = script.split("## Narration\n\n")[1];
const words = narration?.match(/[\p{L}\p{N}]+(?:[’'-][\p{L}\p{N}]+)*/gu);
if (!words?.length) throw new Error("The episode needs a narration section.");
const duration = words.length * 60 / 165;
const index = await readFile(resolve(episode, "index.html"), "utf8");
const moduleEntry = index.match(/<script type="module" src="\.\/([a-z0-9-]+\.js)"><\/script>/i);
if (!moduleEntry) throw new Error("The episode index needs a local module entry.");
const html = index
  .replace(moduleEntry[0], '<script type="module" src="./worlds.js"></script>')
  .replace(/<script type="importmap">.*?<\/script>\s*/s, "")
  .replace("../_silent-preview/player.css", "./player.css")
  .replace("</head>", "<script>window.__timelines = window.__timelines || {};</script>\n</head>")
  .replace("<body>", '<body class="composition">')
  .replace('data-start="0"', 'data-start="0" data-duration="' + duration + '"');
await writeFile(resolve(destination, "index.html"), html);
await writeFile(resolve(destination, scriptName), script);
await cp(new URL("./player.css", import.meta.url), resolve(destination, "player.css"));
await build({
  entryPoints: [resolve(episode, moduleEntry[1])],
  outfile: resolve(destination, "worlds.js"),
  bundle: true,
  nodePaths: [fileURLToPath(new URL("../../../channels/unwritten-stories/node_modules/", import.meta.url))],
  format: "esm",
  target: "es2022",
});
console.log("Prepared HyperFrames composition at " + resolve(destination));

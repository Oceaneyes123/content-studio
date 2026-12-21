import {buildSync} from 'esbuild';
import {writeFileSync,mkdirSync} from 'node:fs';
const accessories=process.argv.includes('--accessories');
const motion=process.argv.includes('--motion');
const output=motion?'out/hair-motion.html':accessories?'out/accessories.html':'out/hair.html';
const js=buildSync({define:{ACCESSORIES:String(accessories)},entryPoints:[motion?'src/characters/hair/motion-review.js':'src/characters/hair/review.js'],bundle:true,minify:true,write:false}).outputFiles[0].text;
mkdirSync('out',{recursive:true});
writeFileSync(output,'<!doctype html><meta charset="utf-8"><body><script>'+js.replaceAll('</script','<\\/script')+'</script>');

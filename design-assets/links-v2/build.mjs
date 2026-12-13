import {fingerprint} from './fingerprint.mjs';
import {createHash} from 'node:crypto';
import fs from 'node:fs';
import {build} from 'esbuild';
import qr from 'qrcode-generator';
import {fileURLToPath} from 'node:url';
process.chdir(fileURLToPath(new URL('.',import.meta.url)));
import {tipIcons} from './icons.mjs';
import {pairings} from './pairing.mjs';
import {searches} from './queries.mjs';
import sharp from 'sharp';
const read = f=>fs.readFileSync(f,'utf8').trim();
const thumbs=new Map();
for(const name of fs.readdirSync('.').filter(f=>f.endsWith('.webp'))){
  thumbs.set(name,await sharp(name).resize({width:368,withoutEnlargement:true}).webp({quality:84}).toBuffer());
}
const embed = (f,t)=>'data:'+t+';base64,'+(thumbs.get(f)||fs.readFileSync(f)).toString('base64');
const code=qr(0,'M');
code.addData('https://samistudio.nl/links/');
code.make();
// The full search library lives on /x-search/. Ship only the three shortcuts.
const library=Object.values(searches).flat();
const presets=['rocket','layout','browser'].map((id,i)=>{
  const [name,,phrase]=library.find(item=>item[3]===id);
  return [['Founders','Designers','Web devs'][i],name,phrase];
});
const app=await build({define:{TIP_SLOTS:JSON.stringify(pairings(tipIcons)),SEARCH_PRESETS:JSON.stringify(presets)},absWorkingDir:process.cwd(),entryPoints:['app.mjs'],bundle:true,minify:true,write:false,format:'iife',target:'es2020'});
const version=createHash('sha256').update(fs.readFileSync('../../links/og-image.jpg')).digest('hex').slice(0,8);
const html=read('page.html')
  .replace('<head>','<head>\n<meta name="studio-source" content="'+fingerprint()+'">')
  .replaceAll('@shareImage','https://samistudio.nl/links/og-image.jpg?v='+version)
  .replace('@count',String(library.length))
  .replace('@css',()=>read('page.css'))
  .replace('@js',()=>app.outputFiles[0].text)
  .replace('@code',()=>code.createSvgTag({cellSize:6,margin:24,scalable:true}))
  .replace(/@icon\(([\w-]+)\)/g,(_,name)=>read(fileURLToPath(import.meta.resolve('lucide-static').split('dist/')[0])+'icons/'+name+'.svg').replace('<svg','<svg aria-hidden="true" focusable="false"'))
  .replace(/@asset\(([\w.-]+)\)/g,(_,name)=>embed(name,{'woff2':'font/woff2','jpg':'image/jpeg','webp':'image/webp','svg':'image/svg+xml'}[name.split('.').pop()]));
fs.writeFileSync(process.argv[2]||'../../links/index.html',html);

import { cp, mkdir, readdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { build } from 'esbuild';

async function collect(root, directory='') {
  const entries=await readdir(join(root,directory),{withFileTypes:true});
  const files=await Promise.all(entries.map(async entry=>{
    const file=join(directory,entry.name);
    return entry.isDirectory()?collect(root,file):[[file,(await readFile(join(root,file))).toString('base64')]];
  }));
  return files.flat();
}
await mkdir('dist/server',{recursive:true});
await mkdir('dist/.openai',{recursive:true});
const assets=Object.fromEntries(await collect('public'));
await build({
  entryPoints:['worker/index.mjs'],
  outfile:'dist/server/index.js',
  bundle:true,
  format:'esm',
  platform:'browser',
  target:'es2022',
  plugins:[{name:'site-assets',setup(plugin){
    plugin.onResolve({filter:/^genius-assets$/},()=>({path:'assets',namespace:'site-assets'}));
    plugin.onLoad({filter:/./,namespace:'site-assets'},()=>({contents:JSON.stringify(assets),loader:'json'}));
  }}]
});
await cp('.openai/hosting.json','dist/.openai/hosting.json');
await cp('drizzle','dist/drizzle',{recursive:true});
await writeFile('dist/server/wrangler.json',JSON.stringify({
  name:'genius-energy-local',main:'index.js',compatibility_date:'2025-10-01',
  d1_databases:[{binding:'DB',database_name:'genius-energy-local',database_id:'00000000-0000-4000-8000-000000000000'}]
},null,2));

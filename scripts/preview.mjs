import { createServer } from 'node:http';
import { DatabaseSync } from 'node:sqlite';
import { readFile } from 'node:fs/promises';
import worker from '../dist/server/index.js';

export async function siteSchema() {
  const files=['0000_initial','0001_after_sales','0002_orders','0003_product_terms','0004_bachs_checkout'];
  return (await Promise.all(files.map(name=>readFile(new URL('../drizzle/'+name+'.sql',import.meta.url),'utf-8')))).join('\n');
}
export function memoryBucket() {
  const stored=new Map();
  return {async put(key,bytes){stored.set(key,bytes.slice());},async get(key){const body=stored.get(key);return body?{body}:null;},async delete(key){stored.delete(key);}};
}
export function memoryDatabase(migration) {
  const sql=new DatabaseSync(':memory:');
  sql.exec('PRAGMA foreign_keys=ON');
  sql.exec(migration);
  const prepare=(statement,...args)=>({
    bind:(...params)=>prepare(statement,...params),
    first:async()=>sql.prepare(statement).get(...args)??null,
    all:async()=>({results:sql.prepare(statement).all(...args)}),
    run:async()=>sql.prepare(statement).run(...args)
  });
  return {prepare,async batch(statements){
    sql.exec('BEGIN');
    try {
      const result=await Promise.all(statements.map(statement=>statement.run()));
      sql.exec('COMMIT');
      return result;
    } catch(error) {
      sql.exec('ROLLBACK');
      throw error;
    }
  }};
}

if(process.argv[1]&&new URL(import.meta.url).pathname===process.argv[1]){
  const DB=memoryDatabase(await siteSchema());
  const OWNER_FILES=memoryBucket();
  const port=Number(process.env.PORT||4173);
  createServer(async(req,res)=>{
    try {
      const withBody=!['GET','HEAD'].includes(req.method);
      const request=new Request('http://localhost:'+port+req.url,{method:req.method,headers:req.headers,...(withBody?{body:req,duplex:'half'}:{})});
      const response=await worker.fetch(request,{DB,OWNER_FILES});
      res.writeHead(response.status,Object.fromEntries(response.headers));
      res.end(Buffer.from(await response.arrayBuffer()));
    } catch(error) {
      console.error(error);
      res.writeHead(500);res.end('Preview request failed.');
    }
  }).listen(port,'0.0.0.0',()=>console.log('Genius Energy Sites preview on port '+port));
}

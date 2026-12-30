// Server pengembangan lokal; sesi bersama hanya berada di memori dan hilang saat server berhenti.
import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHandler} from './api/session.js';
const base=fileURLToPath(new URL('./public/',import.meta.url));
const sessions=new Map();
const store={async get(k){return structuredClone(sessions.get(k)||null)},async create(k,v){if(sessions.has(k))return false;sessions.set(k,structuredClone(v));return true},async compareSet(k,ver,v){if(sessions.get(k)?.version!==ver)return false;sessions.set(k,structuredClone(v));return true}};
const api=createHandler(store);
const MIME={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json'};
const server=http.createServer(async(req,res)=>{
 try{const p=new URL(req.url,'http://localhost').pathname;if(p==='/api/session')return await api(req,res);const file=path.resolve(base,'.'+(p==='/'?'/index.html':decodeURIComponent(p)));if(!file.startsWith(base)){res.statusCode=403;res.end('Forbidden');return}const data=await fs.readFile(file);res.setHeader('Content-Type',MIME[path.extname(file)]||'application/octet-stream');res.end(data)}
 catch{res.statusCode=404;res.end('Not found')}
});
const host=process.env.HOST||'127.0.0.1',port=Number(process.env.PORT||3000);
server.listen(port,host,()=>console.log('Demo Posyandu: http://'+host+':'+port));

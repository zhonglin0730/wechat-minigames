import {createServer} from 'node:http';
import {readFile,stat} from 'node:fs/promises';
import {resolve,relative,extname,isAbsolute} from 'node:path';
const root=resolve(import.meta.dirname,'../dist');
const at=process.argv.indexOf('--port'),port=at>=0?Number(process.argv[at+1]):5190;
if(!Number.isInteger(port)||port<1024||port>65535)throw Error('Invalid port');
await stat(resolve(root,'index.html'));
const mime={'.html':'text/html; charset=utf-8','.js':'application/javascript; charset=utf-8','.webp':'image/webp','.mp3':'audio/mpeg','.png':'image/png','.json':'application/json'};
createServer(async(req,res)=>{
 try{
  const url=new URL(req.url,'http://127.0.0.1'),path=resolve(root,'.'+decodeURIComponent(url.pathname==='/'?'/index.html':url.pathname));
  const rel=relative(root,path);if(rel.startsWith('..')||isAbsolute(rel)){res.writeHead(403);res.end();return;}
  const body=await readFile(path);res.writeHead(200,{'Content-Type':mime[extname(path)]??'application/octet-stream','Cache-Control':'no-store'});res.end(body);
 }catch(error){res.writeHead(error.code==='ENOENT'?404:500);res.end('Not found');}
}).listen(port,'127.0.0.1',()=>console.log('连个猫猫：http://127.0.0.1:'+port));


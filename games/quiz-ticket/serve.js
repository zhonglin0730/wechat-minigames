'use strict';
const http=require('node:http'), fs=require('node:fs'), path=require('node:path');
const port=Number(process.env.QUIZ_TICKET_PORT || 5196);
http.createServer((req,res)=>{
  if(!['/','/play.html'].includes(req.url.split('?')[0])){
    res.writeHead(404);res.end();return;
  }
  res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'});
  fs.createReadStream(path.join(__dirname,'play.html')).pipe(res);
}).listen(port,'127.0.0.1',()=>console.log('开卷上场 http://127.0.0.1:'+port));

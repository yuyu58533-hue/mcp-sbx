const http=require('http');
const PORT=process.env.PORT||8080, TOKEN=process.env.TOKEN||'';
const tools=[
 {name:'ping',description:'Check server is alive',inputSchema:{type:'object',properties:{}}},
 {name:'now',description:'Current time in Asia/Shanghai and UTC',inputSchema:{type:'object',properties:{}}},
 {name:'echo',description:'Echo back text',inputSchema:{type:'object',properties:{text:{type:'string'}},required:['text']}}
];
function call(name,args={}){
 if(name==='ping')return 'pong '+new Date().toISOString();
 if(name==='now')return JSON.stringify({utc:new Date().toISOString(),shanghai:new Date().toLocaleString('zh-CN',{timeZone:'Asia/Shanghai'})});
 if(name==='echo')return String(args.text||'');
 throw new Error('unknown tool '+name);
}
const srv=http.createServer((req,res)=>{
 const u=new URL(req.url,'http://x');
 if(u.pathname==='/'){res.writeHead(200,{'content-type':'text/plain'});return res.end('hello');}
 if(u.pathname==='/health'){res.writeHead(200,{'content-type':'application/json'});return res.end(JSON.stringify({ok:true,time:new Date().toISOString()}));}
 if(u.pathname==='/mcp'){
  if(TOKEN && req.headers.authorization!=='Bearer '+TOKEN){res.writeHead(401);return res.end('unauthorized');}
  if(req.method!=='POST'){res.writeHead(405);return res.end();}
  let b='';req.on('data',c=>b+=c);req.on('end',()=>{
   let m;try{m=JSON.parse(b)}catch{res.writeHead(400);return res.end();}
   const reply=(result)=>{res.writeHead(200,{'content-type':'application/json'});res.end(JSON.stringify({jsonrpc:'2.0',id:m.id??null,result}));};
   if(m.method==='initialize')return reply({protocolVersion:'2025-03-26',capabilities:{tools:{}},serverInfo:{name:'mcp-sbx',version:'1.0.0'}});
   if(m.method==='notifications/initialized'){res.writeHead(202);return res.end();}
   if(m.method==='tools/list')return reply({tools});
   if(m.method==='tools/call'){try{return reply({content:[{type:'text',text:call(m.params.name,m.params.arguments)}]});}catch(e){return reply({content:[{type:'text',text:String(e.message)}],isError:true});}}
   if(m.method==='ping')return reply({});
   res.writeHead(200,{'content-type':'application/json'});res.end(JSON.stringify({jsonrpc:'2.0',id:m.id??null,error:{code:-32601,message:'method not found'}}));
  });return;
 }
 res.writeHead(404);res.end();
});
srv.listen(PORT,()=>console.log('listening',PORT));

import { createServer } from 'node:http';
import { readFileSync,existsSync,statSync } from 'node:fs';
import { resolve,sep,extname } from 'node:path';
if(!existsSync('dist/index.html')) await import('./build.mjs');
const root=resolve('dist');
const handleRequest=(req,res)=>{
  let path;try{path=resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname));}catch{res.writeHead(400).end();return;}
  if(path!==root&&!path.startsWith(root+sep)){res.writeHead(403).end();return;}
  if(existsSync(path)&&statSync(path).isDirectory())path=resolve(path,'index.html');
  if(!existsSync(path)){res.writeHead(404,{'Content-Type':'text/html; charset=utf-8'}).end(readFileSync(resolve(root,'404/index.html')));return;}
  const types={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.json':'application/json; charset=utf-8','.pdf':'application/pdf','.md':'text/markdown; charset=utf-8'};
  res.writeHead(200,{'Content-Type':types[extname(path)]||'application/octet-stream','X-Content-Type-Options':'nosniff'}).end(readFileSync(path));
};
const requestedPort=Number(process.env.PORT||4321);
if(!Number.isInteger(requestedPort)||requestedPort<1||requestedPort>65535){
  console.error('PORT ha de ser un enter entre 1 i 65535.');
  process.exitCode=1;
}else{
  const servers=new Set();
  async function listen(host,port){
    const server=createServer(handleRequest);
    await new Promise((resolve,reject)=>{
      server.once('error',reject);
      server.listen(port,host,()=>{server.removeListener('error',reject);resolve();});
    });
    servers.add(server);
    server.on('error',error=>console.error(`Error del servidor: ${error.message}`));
    return server;
  }
  function closeServers(){return Promise.all([...servers].map(server=>new Promise(resolve=>server.close(resolve)))).then(()=>servers.clear());}
  try{
    for(let port=requestedPort;port<=Math.min(requestedPort+20,65535);port++){
      try{
        await listen('127.0.0.1',port);
        try{await listen('::1',port);}catch(error){
          if(!['EAFNOSUPPORT','EADDRNOTAVAIL','EPROTONOSUPPORT'].includes(error.code))throw error;
        }
        console.log(`GETIpèdia · http://127.0.0.1:${port}/`);
        if(servers.size===2)console.log(`També disponible a http://localhost:${port}/`);
        break;
      }catch(error){
        await closeServers();
        if(error.code!=='EADDRINUSE'||port===Math.min(requestedPort+20,65535))throw error;
        console.log(`El port ${port} està ocupat; provant el ${port+1}…`);
      }
    }
    for(const signal of ['SIGINT','SIGTERM'])process.once(signal,()=>{void closeServers();});
  }catch(error){
    console.error(`No s'ha pogut iniciar GETIpèdia: ${error.message}`);
    process.exitCode=1;
  }
}

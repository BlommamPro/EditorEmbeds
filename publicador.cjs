const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const crypto = require('node:crypto');
const {spawn, spawnSync} = require('node:child_process');
const file = path.join(__dirname,'anuncio.json');
const home = path.join(process.env.LOCALAPPDATA,'SuggestionsPublicador');
const secret = path.join(home,'destino.dpapi');
const history = path.join(home,'historial.jsonl');
const read = () => fs.existsSync(file)
  ? JSON.parse(fs.readFileSync(file,'utf8').replace(/^\uFEFF/,''))
  : {embeds:[{title:'Nuevo anuncio',color:5793266}],components:[]};
const check = (ok,msg) => { if(!ok) throw new Error(msg) };
const encode = data => JSON.stringify(data,null,2)+'\n';
const hash = data => crypto.createHash('sha256').update(JSON.stringify(data)).digest('hex');
function protect(input, decrypt=false) {
  const operation = decrypt
    ? '$s=ConvertTo-SecureString $v; [Net.NetworkCredential]::new("",$s).Password'
    : 'ConvertFrom-SecureString (ConvertTo-SecureString $v -AsPlainText -Force)';
  const ps=path.join(process.env.SystemRoot,'System32','WindowsPowerShell','v1.0');
  const p=spawnSync(path.join(ps,'powershell.exe'),['-NoProfile','-NonInteractive','-Command',
    '$ErrorActionPreference="Stop"; $v=[Console]::In.ReadToEnd(); '+operation],
    {input,encoding:'utf8',windowsHide:true,timeout:12000,env:{...process.env,PSModulePath:path.join(ps,'Modules')}});
  check(p.status===0 && p.stdout.trim(),'Windows no pudo proteger o recuperar la clave.');
  return p.stdout.trim();
}
function endpoint(url) {
  check(/^https:\/\/discord\.com\/api\/webhooks\/\d{15,22}\/[A-Za-z0-9._-]{30,200}$/.test(url),
    'Usa la URL original de un webhook de discord.com, sin parámetros.');
  return url;
}
function destination(){
  if(!fs.existsSync(secret)) return null;
  const {name,channel}=JSON.parse(fs.readFileSync(secret,'utf8'));
  return {name,channel};
}
async function discord(url,body) {
  let response;
  try {
    response=await fetch(endpoint(url)+(body?'?wait=true&with_components=true':''),{
      method:body?'POST':'GET',redirect:'error',signal:AbortSignal.timeout(15000),
      headers:{'Content-Type':'application/json'},body:body?JSON.stringify(body):undefined
    });
  } catch {
    throw Error(body?'Sin confirmación. Revisa Discord antes de repetir.':'No se pudo conectar a Discord.');
  }
  check(response.ok,'Discord respondió con HTTP '+response.status+'. Revisa el webhook y el anuncio.');
  return response.json();
}
async function setup(value){
  const url=endpoint(value.trim());
  const hook=await discord(url);
  check(hook.type===1 && hook.channel_id && hook.guild_id,'Se necesita un webhook de canal.');
  fs.mkdirSync(home,{recursive:true});
  fs.writeFileSync(secret,encode({name:hook.name,channel:hook.channel_id,key:protect(url)}));
  return destination();
}
const V2=require('./v2.js');
const {inspect,normalize}=require('./modelo.js');
const library=path.join(home,'plantillas.json');
const templates=()=>fs.existsSync(library)?JSON.parse(fs.readFileSync(library,'utf8')):[];
const log=()=>fs.existsSync(history)?fs.readFileSync(history,'utf8').trim().split(/\r?\n/).filter(Boolean).map(x=>JSON.parse(x)).reverse().slice(0,60):[];
function persist(f,data){
 fs.mkdirSync(home,{recursive:true});
 const tmp=f+'.'+crypto.randomUUID()+'.tmp';
 fs.writeFileSync(tmp,encode(data));fs.renameSync(tmp,f)
}
async function publish(version,channel,message){
 const raw=read(),{data,errors}=inspect(raw);
 check(hash(raw)===version,'Recarga la página, el borrador cambió.');
 check(!errors.length,errors[0]);
 check(channel&&destination()?.channel===channel,'Verifica el canal de destino.');
 const url=endpoint(protect(JSON.parse(fs.readFileSync(secret,'utf8')).key,true));
 const hook=await discord(url);
 check(hook.channel_id===channel,'El webhook cambió de canal.');
 if(message){
  const existing=await fetch(url+'/messages/'+message,{method:'GET',redirect:'error',signal:AbortSignal.timeout(12000)});
  check(existing.ok,'No se encontró el mensaje en este webhook.');
  check(V2.active(await existing.json())===V2.active(data),'El formato del mensaje no coincide. Publica una copia nueva.');
 }
 const id=hash([channel,hash(data),message||'']);
 const lock=path.join(home,id+'.lock');
 if(message)check(/^\d{15,22}$/.test(message),'ID de mensaje inválido.');
 try{fs.writeFileSync(lock,'pending',{flag:'wx'})}catch{throw Error('Esta versión ya se envió o está pendiente. Revisa Discord.')}
 let result;
 try {
  if(message){
   if(!V2.active(data))data.content=data.content||'';delete data.username;delete data.avatar_url;
   const response=await fetch(url+'/messages/'+message+'?with_components=true',{method:'PATCH',redirect:'error',signal:AbortSignal.timeout(15000),headers:{'Content-Type':'application/json'},body:JSON.stringify(data)});
   check(response.ok,'Discord respondió con HTTP '+response.status+'. Comprueba que el mensaje pertenece a este webhook.');
   result=await response.json()
  }else result=await discord(url,data);
 }catch(e){
  if(/^Discord respondió con HTTP 4/.test(e.message))fs.unlinkSync(lock);
  throw Error(e.message.startsWith('Discord respondió')?e.message:'Sin confirmación. Revisa el canal antes de volver a enviar.')
 }
 check(result?.id&&result.channel_id===channel,'Comprueba el envío en Discord.');
 const link='https://discord.com/channels/'+hook.guild_id+'/'+channel+'/'+result.id;
 const entry={date:new Date(),link,title:V2.title(data),data};
 fs.writeFileSync(lock,link);
 fs.appendFileSync(history,JSON.stringify(entry)+'\n');
 return {link}
}
async function api(route,x){
 if(route==='/example')return require('./Ejemplo-V2.json');
 if(route==='/state'){const data=read();return {data,version:hash(data),destination:destination(),templates:templates(),history:log()}}
 if(route==='/setup')return setup(x.url);
 if(route==='/save'){
  check(hash(read())===x.version,'Hay cambios en otro editor. Exporta el JSON antes de recargar.');
  const data=normalize(x.data);persist(file,data);return {version:hash(data)}
 }
 if(route==='/template'){
  const list=templates();
  if(x.remove)persist(library,list.filter(t=>t.id!==x.remove));
  else{
   check(x.name?.trim()&&x.name.length<=80,'Elige un nombre de hasta 80 caracteres.');
   list.unshift({id:crypto.randomUUID(),name:x.name,data:normalize(x.data)});persist(library,list)
  }
  return templates()
 }
 if(route==='/send')return publish(x.version,x.channel,x.message);
 throw Error('Ruta no disponible.')
}
function serve(){
 const token=crypto.randomBytes(32).toString('hex');
 const files=new Map([['/','editor.html'],['/estilo.css','estilo.css'],['/modelo.js','modelo.js'],['/v2.js','v2.js'],['/bloques.js','bloques.js'],['/editor.js','editor.js']]);
 let host;
 const server=http.createServer(async(req,res)=>{
  res.setHeader('Cache-Control','no-store');
  res.setHeader('Referrer-Policy','no-referrer');
  res.setHeader('Content-Security-Policy',"default-src 'self'; frame-ancestors 'none'; object-src 'none'; base-uri 'none'; img-src https:; style-src 'self' 'unsafe-inline'");
  if(req.headers.host!==host)return res.writeHead(403).end();
  if(req.method==='GET'&&files.has(req.url)){
   const filename=files.get(req.url);
   const type=filename.endsWith('.js')?'text/javascript':filename.endsWith('.css')?'text/css':'text/html';
   return res.writeHead(200,{'Content-Type':type+'; charset=utf-8'}).end(fs.readFileSync(path.join(__dirname,filename)))
  }
  if(req.method!=='POST'||req.headers.origin!=='http://'+host||req.headers.authorization!==token)return res.writeHead(403).end();
  res.setHeader('Content-Type','application/json');
  try{
   let str='';req.setEncoding('utf8');
   for await(const part of req){str+=part;check(str.length<300000,'JSON demasiado grande.')}
   const output=await api(req.url,JSON.parse(str));
   res.end(JSON.stringify(output))
  }catch(e){res.statusCode=400;res.end(JSON.stringify({error:e.message.includes('webhooks/')?'Revisa la URL.':e.message}))}
 });
 server.listen(0,'127.0.0.1',()=>{
  host='127.0.0.1:'+server.address().port;
  console.log('Editor de embeds en tu PC. Cierra esta ventana para detenerlo.');
  spawn('explorer.exe',['http://'+host+'/#'+token],{windowsHide:true})
 })
}
module.exports={api,hash,read,protect,publish};
if(require.main===module){
 const [mode,version,channel]=process.argv.slice(2);
 if(!mode)serve();
 else if(mode==='--check'){const d=read();console.log({title:V2.title(d),errors:inspect(d).errors,version:hash(d),destination:destination()})}
 else if(mode==='--send')publish(version,channel).then(console.log).catch(e=>{console.error(e.message);process.exitCode=1});
 else throw Error('Usa --check o --send VERSION CANAL')
}


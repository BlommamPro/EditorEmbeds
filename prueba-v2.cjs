const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=fs.mkdtempSync(path.join(require('node:os').tmpdir(),'prueba-v2-'));
process.env.LOCALAPPDATA=root;
for(const file of ['publicador.cjs','v2.js','modelo.js','Ejemplo-V2.json'])fs.copyFileSync(path.join(__dirname,file),path.join(root,file));
const {api,hash,publish}=require(path.join(root,'publicador.cjs'));
const V2=require('./v2.js'),{inspect}=require('./modelo.js');
const d=require('./Ejemplo-V2.json');
const channel='123456789012345678',id='987654321098765432';
const url='https://discord.com/api/webhooks/'+channel+'/'+'x'.repeat(60);
const source={embeds:[{title:'Título',description:'Contenido',color:123}]};
assert.equal(inspect(V2.convert(source)).errors.length,0);
assert.equal(inspect(d).errors.length,0);
assert.ok(inspect({...d,components:Array(41).fill(V2.txt('X'))}).errors.length);
assert.ok(inspect({...d,components:[V2.txt('X'.repeat(4001))]}).errors.length);
assert.throws(()=>inspect({...d,content:'clásico'}));
assert.throws(()=>inspect({...d,components:[{type:1,components:[{type:2,style:1}]}]}));
fs.writeFileSync(path.join(root,'anuncio.json'),JSON.stringify(source));
const methods=[];
global.fetch=async (u,opt)=>{
 assert.ok(u.startsWith(url));
 if(opt.body){
  methods.push(opt.method);
  const body=JSON.parse(opt.body);
  assert.equal(body.flags,32768);
  assert.ok(!('content' in body||'embeds' in body));
  assert.ok(u.includes('with_components=true'));
  assert.deepEqual(body.allowed_mentions.parse,[]);
 }
 return {ok:true,json:async()=>({id,type:1,flags:32768,name:'Prueba',channel_id:channel,guild_id:'123'})}
};
(async()=>{
 await api('/setup',{url});
 const {version}=await api('/save',{version:hash(source),data:d});
 await publish(version,channel);
 await publish(version,channel,id);
 assert.deepEqual(methods,['POST','PATCH']);
 assert.equal((await api('/state')).history.length,2);
 console.log('OK V2 · conversión, límites, borrador, envío, edición e historial simulados.')
})().catch(e=>{console.error(e.message);process.exitCode=1})

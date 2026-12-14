const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=fs.mkdtempSync(path.join(require('node:os').tmpdir(),'estudio-test-'));
process.env.LOCALAPPDATA=root;
const {api,publish,hash,read}=require('./publicador.cjs');
const {inspect}=require('./modelo.js');
const raw=read(),version=hash(raw);
assert.equal(inspect(raw).errors.length,0);
assert.ok(inspect({embeds:Array(11).fill({title:'a'})}).errors.length);
assert.ok(inspect({embeds:Array(2).fill({description:'a'.repeat(3001)})}).errors.length);
assert.equal(inspect({content:'Mensaje sin embed'}).errors.length,0);
assert.throws(()=>inspect({components:[{type:1,components:[{type:2,style:1}]}]}));
const channel='123456789012345678',id='987654321098765432';
const url='https://discord.com/api/webhooks/'+channel+'/'+'x'.repeat(60);
let sent=0;
global.fetch=async (u,opt)=>{
 assert.ok(u.startsWith(url));
 if(opt.body){sent++;assert.deepEqual(JSON.parse(opt.body).allowed_mentions.parse,[])}
 return {ok:true,json:async()=>({id,type:1,name:'Prueba',channel_id:channel,guild_id:'123'})}
};
(async()=>{
 await api('/setup',{url});
 assert.ok(!JSON.stringify(await api('/state')).includes(url));
 assert.equal((await api('/template',{name:'Test',data:raw})).length,1);
 await assert.rejects(publish('changed',channel));
 await assert.rejects(publish(version,'999'));
 await publish(version,channel);
 await assert.rejects(publish(version,channel));
 await publish(version,channel,id);
 assert.equal(sent,2);assert.equal((await api('/state')).history.length,2);
 console.log('OK modelo, cifrado, plantillas, duplicados, envío, edición e historial simulados.')
})().catch(e=>{console.error(e.message);process.exitCode=1})

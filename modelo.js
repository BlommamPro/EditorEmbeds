'use strict';
const Modelo=(()=>{
 const blocks=typeof module!=='undefined'?require('./v2.js'):V2;
 const fields=(o,keys)=>Object.fromEntries(keys.filter(k=>o?.[k]!==undefined&&o[k]!==''&&o[k]!=null).map(k=>[k,o[k]]));
 const link=(s)=>{try{const u=new URL(s);return ['https:','http:'].includes(u.protocol)&&!u.username&&!u.password&&s.length<=2048}catch{return false}};
 function normalize(d){
  if(blocks.active(d))return blocks.normalize(d);
  if(!d||typeof d!=='object'||Array.isArray(d))throw Error('Usa un objeto JSON de mensaje.');
  if(d.flags&32768||d.components?.some(r=>r.type!==1||r.components.some(b=>b.type!==2||b.style!==5)))throw Error('Solo se admiten embeds clásicos y botones de enlace.');
  if(d.attachments?.length||d.files?.length)throw Error('Usa enlaces públicos para las imágenes y archivos.');
  const data=fields(d,['content','username','avatar_url']);
  data.embeds=(d.embeds||[]).map(e=>{
   const a=fields(e,['title','url','description','color','timestamp']);
   for(const [k,keys] of Object.entries({author:['name','url','icon_url'],footer:['text','icon_url'],thumbnail:['url'],image:['url']})){
    const sub=fields(e[k],keys);if(Object.keys(sub).length)a[k]=sub;
   }
   if(e.fields?.length)a.fields=e.fields.map(f=>({name:f.name??'',value:f.value??'',inline:!!f.inline}));
   return a;
  });
  data.components=(d.components||[]).map(r=>({type:1,components:r.components.map(b=>{
   const out={type:2,style:5,...fields(b,['label','url','disabled'])};
   if(b.emoji)out.emoji=fields(b.emoji,['name','id','animated']);return out
  })}));
  data.allowed_mentions={parse:[]};
  if(/discord(?:app)?\.com\/api\/(?:v\d+\/)?webhooks\/\d+\//i.test(JSON.stringify(data)))throw Error('No incluyas la URL de un webhook en el anuncio.');
  return data
 }
 function inspect(input){
  if(blocks.active(input))return blocks.inspect(input,link);
  const data=normalize(input),errors=[];let total=0;
  const require=(v,m)=>{if(!v)errors.push(m)};
  const str=(v,max,name,mandatory=false,count=true)=>{
   if(v==null&&!mandatory)return;
   require(typeof v==='string'&&(!mandatory||!!v.trim())&&v.length<=max,name+' · '+(mandatory?'obligatorio, ':'')+'máximo '+max);
   if(count)total+=v?.length||0
  };
  const url=(v,n)=>{if(v)require(link(v),n+' · URL no válida')};
  str(data.content,2000,'Mensaje',false,false);str(data.username,80,'Nombre',false,false);url(data.avatar_url,'Avatar');
  require(data.content?.trim()||data.embeds.length||data.components.length,'Añade contenido para publicar.');
  require(data.embeds.length<=10,'Máximo 10 embeds.');
  data.embeds.forEach((e,i)=>{
   const n='Embed '+(i+1)+' · ';
   require(e.title||e.description||e.fields?.length||e.image||e.thumbnail||e.author?.name||e.footer?.text,n+'está vacío');
   str(e.title,256,n+'título');str(e.description,4096,n+'descripción');
   if(e.author)str(e.author.name,256,n+'autor',true);
   if(e.footer)str(e.footer.text,2048,n+'pie',true);
   if(e.color!=null)require(Number.isInteger(e.color)&&e.color>=0&&e.color<=16777215,n+'color inválido');
   if(e.timestamp)require(Number.isFinite(Date.parse(e.timestamp)),n+'fecha inválida');
   for(const v of [e.url,e.author?.icon_url,e.author?.url,e.footer?.icon_url,e.image?.url,e.thumbnail?.url])url(v,n+'enlace');
   require((e.fields?.length||0)<=25,n+'máximo 25 campos');
   e.fields?.forEach((f,j)=>{str(f.name,256,n+'campo '+(j+1),true);str(f.value,1024,n+'valor '+(j+1),true)})
  });
  require(total<=6000,'Máximo 6000 caracteres entre todos los embeds.');
  require(data.components.length<=5,'Máximo 5 filas.');
  data.components.forEach((r,i)=>{
   require(r.components.length>0&&r.components.length<=5,'Usa de 1 a 5 botones por fila.');
   r.components.forEach(b=>{
    str(b.label,80,'Botón',!b.emoji?.name,false);
    require(link(b.url)&&b.url.length<=512,'Fila '+(i+1)+' · falta una URL válida');
    if(b.emoji?.id)require(/^\d{15,22}$/.test(b.emoji.id),'ID de emoji inválido')
   })
  });
  return {data,total,errors}
 }
 return {normalize,inspect,link}
})();
if(typeof module!=='undefined')module.exports=Modelo;


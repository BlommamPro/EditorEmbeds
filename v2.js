'use strict';
const V2=(()=>{
 const active=d=>!!(d?.flags&32768);
 const txt=content=>({type:10,content});
 const gallery=url=>({type:12,items:[{media:{url}}]});
 const button=()=>({type:2,style:5,label:'Abrir enlace',url:''});
 const ensure=(x,msg)=>{if(!x)throw Error(msg)};
 function convert(d){
  const components=[];
  if(d.content)components.push(txt(d.content));
  for(const e of d.embeds||[]){
   const list=[];
   const linked=(s,url)=>url?'['+s+']('+url+')':s;
   if(e.author?.name)list.push(txt('**'+linked(e.author.name,e.author.url)+'**'));
   const head=[e.title?'## '+linked(e.title,e.url):'',e.description].filter(Boolean).map(txt);
   if(e.thumbnail?.url&&head.length)list.push({type:9,components:head,accessory:{type:11,media:{url:e.thumbnail.url}}});
   else{list.push(...head);if(e.thumbnail?.url)list.push(gallery(e.thumbnail.url))}
   if(e.fields?.length){
    if(list.length)list.push({type:14,divider:true,spacing:1});
    for(const f of e.fields)list.push(txt('**'+f.name+'**\n'+f.value))
   }
   if(e.image?.url)list.push(gallery(e.image.url));
   const footer=[e.footer?.text,e.timestamp?'<t:'+Math.floor(Date.parse(e.timestamp)/1000)+':f>':''].filter(Boolean);
   if(footer.length)list.push(txt('-# '+footer.join(' · ')));
   components.push({type:17,accent_color:e.color,components:list})
  }
  components.push(...structuredClone(d.components||[]));
  if(!components.length)components.push(txt('## Nuevo mensaje'));
  return normalize({flags:32768,username:d.username,avatar_url:d.avatar_url,components})
 }
 function normalize(d){
  ensure(!d.content&&!d.embeds?.length&&!d.files?.length&&!d.attachments?.length&&!d.poll,'V2 no admite contenido clásico ni archivos adjuntos.');
  const str=v=>{ensure(v==null||typeof v==='string','El texto debe ser una cadena.');return v||''};
  const array=a=>{ensure(Array.isArray(a),'Falta una lista de componentes.');return a};
  function media(x){
   const item={media:{url:str(x.media?.url)}};
   if(x.description)item.description=str(x.description);
   if(x.spoiler)item.spoiler=true;
   return item
  }
  function clean(c,allowed){
   const type=c?.type;
   ensure(allowed.includes(type),'Componente no admitido en esta posición: '+type);
   const group=types=>array(c.components).map(x=>clean(x,types));
   switch(type){
    case 17:return {type,...(c.accent_color!=null?{accent_color:c.accent_color}:{}),spoiler:!!c.spoiler,components:group([1,9,10,12,14])};
    case 10:return {type,content:str(c.content)};
    case 14:return {type,divider:c.divider!==false,spacing:c.spacing??1};
    case 12:return {type,items:array(c.items).map(media)};
    case 11:return {type,...media(c)};
    case 9:return {type,components:group([10]),accessory:clean(c.accessory,[2,11])};
    case 1:return {type,components:group([2])};
    case 2:{
     ensure(c.style===5,'El webhook solo admite botones de enlace.');
     const b={type,style:5,url:str(c.url),disabled:!!c.disabled};
     if(c.label)b.label=str(c.label);
     if(c.emoji?.name||c.emoji?.id)b.emoji={...(c.emoji.id?{id:str(c.emoji.id)}:{}),...(c.emoji.name?{name:str(c.emoji.name)}:{}),animated:!!c.emoji.animated};
     return b
    }
   }
  }
  const out={flags:32768,components:array(d.components).map(x=>clean(x,[1,9,10,12,14,17])),allowed_mentions:{parse:[]}};
  if(d.username)out.username=str(d.username);
  if(d.avatar_url)out.avatar_url=str(d.avatar_url);
  ensure(!/discord(?:app)?\.com\/api\/(?:v\d+\/)?webhooks\/\d+\//i.test(JSON.stringify(out)),'No incluyas el webhook en el anuncio.');
  return out
 }
 function inspect(input,link){
  const data=normalize(input),errors=[];let total=0,count=0;
  const test=(value,msg)=>{if(!value)errors.push(msg)};
  const media=x=>{
   test(link(x.media.url)&&x.media.url.startsWith('https://'),'Añade una URL HTTPS a cada imagen.');
   test((x.description?.length||0)<=1024,'Descripción de imagen demasiado larga.')
  };
  function visit(c){
   count++;
   if(c.type===10){total+=c.content.length;test(c.content.trim(),'Hay un bloque de texto vacío.')}
   if(c.type===17){
    test(c.components.length,'Añade bloques al contenedor.');
    test(c.accent_color==null||(Number.isInteger(c.accent_color)&&c.accent_color>=0&&c.accent_color<=16777215),'Color no válido.')
   }
   if(c.type===9){test(c.components.length>=1&&c.components.length<=3,'Cada sección necesita entre 1 y 3 textos.');visit(c.accessory)}
   if(c.type===11)media(c);
   if(c.type===12){test(c.items.length>=1&&c.items.length<=10,'Una galería admite de 1 a 10 imágenes.');c.items.forEach(media)}
   if(c.type===14)test([1,2].includes(c.spacing),'Separación no válida.');
   if(c.type===1)test(c.components.length>=1&&c.components.length<=5,'Cada fila admite de 1 a 5 botones.');
   if(c.type===2){
    test(link(c.url)&&c.url.length<=512,'Añade una URL válida al botón.');
    test((c.label?.trim()||c.emoji?.name||c.emoji?.id)&&(c.label?.length||0)<=80,'Revisa el texto del botón.');
    if(c.emoji?.id)test(/^\d{15,22}$/.test(c.emoji.id),'Revisa el ID del emoji.')
   }
   c.components?.forEach(visit);
  }
  if(data.avatar_url)test(link(data.avatar_url),'URL de avatar no válida.');
  test((data.username?.length||0)<=80,'Nombre demasiado largo.');
  data.components.forEach(visit);
  test(count>0&&count<=40,'V2 admite entre 1 y 40 componentes, incluidos los internos.');
  test(total<=4000,'El texto de V2 supera los 4000 caracteres.');
  return {data,total,count,errors}
 }
 function title(d){
  const first=a=>a?.map(x=>x.content||first(x.components)).find(Boolean);
  return (d.embeds?.[0]?.title||d.content||first(d.components)||'Mensaje').split('\n')[0].replace(/^#+ /,'').slice(0,80)
 }
 return {active,convert,normalize,inspect,title,txt,button,gallery}
})();
if(typeof module!=='undefined')module.exports=V2;


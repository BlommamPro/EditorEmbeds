'use strict';
const $=id=>document.getElementById(id);
const token=location.hash.slice(1)||sessionStorage.embedToken;
sessionStorage.embedToken=token;history.replaceState(null,'','/');
let d,version,dest,templates,records,dirty=false,busy=false;
const undo=[],redo=[],opened=new Map();
const el=(p,tag,text='',cls='')=>{const n=document.createElement(tag);n.className=cls;n.textContent=text;p.append(n);return n};
function status(msg,bad=false){$('status').textContent=msg;$('status').className=bad?'bad':''}
async function api(route,x={}){
 const r=await fetch('/'+route,{method:'POST',headers:{Authorization:token,'Content-Type':'application/json'},body:JSON.stringify(x)});
 if(r.status===403)throw Error('Abre el editor desde Abrir.cmd');
 const j=await r.json();if(!r.ok)throw Error(j.error);return j
}
function run(fn){return async ev=>{
 if(busy)return;
 try{
  const task=fn(ev);
  if(task?.then){busy=true;$('body').inert=true;$('actions').inert=true;document.querySelector('.workspace').inert=true;await task}
 }catch(e){if($('modal').open)$('error').textContent=e.message;else status(e.message,true)}
 finally{busy=false;$('body').inert=false;$('actions').inert=false;document.querySelector('.workspace').inert=false}
}}
function btn(p,text,fn,cls='',title=''){
 const b=el(p,'button',text,cls);b.onclick=run(fn);if(title)b.title=title;return b
}
function modal(name){
 $('heading').textContent=name;for(const k of ['body','error','actions'])$(k).replaceChildren();
 if(!$('modal').open)$('modal').showModal();return $('body')
}
const close=()=>$('modal').close();
$('close').onclick=close;
function field(p,name,value,oninput,type='text',max=4096,rows=3){
 const l=el(p,'label',name),x=el(l,type==='area'?'textarea':'input');
 if(type==='area')x.rows=rows;else x.type=type;
 x.maxLength=max;x.autocomplete='off';x.value=value??'';
 x.oninput=()=>oninput(x.value);return x
}
function group(p,key,name,open=false){
 const box=el(p,'details');box.open=opened.get(key)??open;
 const summary=el(box,'summary',name);box.ontoggle=()=>{if(box.isConnected)opened.set(key,box.open)};
 return el(box,'div','','inside')
}
function snapshot(){undo.push(JSON.stringify(d));if(undo.length>80)undo.shift();redo.length=0}
function refresh(){dirty=true;preview();status('Cambios sin guardar')}
function change(fn){snapshot();fn();render();refresh()}
function restore(a,b){if(!a.length)return;b.push(JSON.stringify(d));d=JSON.parse(a.pop());render();refresh()}
function input(p,obj,key,name,type='text',limit,rows){
 let first=true;
 const n=field(p,name,obj[key],v=>{if(first)snapshot();first=false;obj[key]=v;refresh()},type,limit,rows);
 if(type==='area'){
  const bar=el(p,'div','','flex tools');
  for(const [caption,wrap,tip] of [['B','**','Negrita'],['I','*','Cursiva'],['U','__','Subrayado'],['S','~~','Tachado'],['</>',String.fromCharCode(96),'Código'],['❯','> ','Cita'],['↗','[','Enlace']]){
   const b=btn(bar,caption,()=>{
    const a=n.selectionStart,z=n.selectionEnd;
    const end=wrap==='> '?'':wrap==='['?'](https://)':wrap;
    const selected=n.value.slice(a,z)||'Texto';
    n.setRangeText(wrap+selected+end,a,z);
    n.focus();n.setSelectionRange(a+wrap.length,a+wrap.length+selected.length);
    n.dispatchEvent(new Event('input'));
   },'mini',tip);
   b.onmousedown=ev=>ev.preventDefault()
  }
 }
 n.onblur=()=>{first=true};
 return n
}
function checkBox(p,label,obj,key){
 const l=el(p,'label'),x=el(l,'input');x.type='checkbox';x.checked=!!obj[key];l.append(label);x.onchange=()=>change(()=>obj[key]=x.checked)
}
function controls(p,list,i,limit,remove){
 const bar=el(p,'div','','flex tools');
 const move=step=>change(()=>{const obj=list.splice(i,1)[0];list.splice(i+step,0,obj)});
 btn(bar,'↑',()=>move(-1),'','Subir').disabled=i===0;
 btn(bar,'↓',()=>move(1),'','Bajar').disabled=i===list.length-1;
 btn(bar,'Duplicar',()=>change(()=>list.splice(i+1,0,structuredClone(list[i])))).disabled=list.length>=limit;
 btn(bar,'Quitar',()=>change(()=>{list.splice(i,1);if(!list.length)remove?.()}),'mini')
}
function render(){
 const p=$('editor');p.replaceChildren();
 modeBar(p);
 const info=group(p,'sender','Identidad del webhook');
 input(info,d,'username','Nombre visible','text',80);
 input(info,d,'avatar_url','Avatar · URL','url');
 if(V2.active(d)){v2Editor(p,d.components);preview();return}
 const content=group(p,'content','Contenido del mensaje',!d.embeds.length||!!d.content);
 input(content,d,'content','Texto fuera de los embeds','area',2000);
 const top=el(p,'div','','row');el(top,'h2','Embeds  ·  '+d.embeds.length+'/10');
 btn(top,'＋ Embed',()=>change(()=>{opened.set('e'+d.embeds.length,true);d.embeds.push({title:'Nuevo embed',color:5793266})})).disabled=d.embeds.length>=10;
 d.embeds.forEach((e,i)=>{
  const id='e'+i,box=group(p,id,(i+1)+'   '+(e.title||'Sin título').slice(0,50),i===0);
  controls(box,d.embeds,i,10);
  const main=group(box,id+'main','Título, descripción y color',true);
  const title=input(main,e,'title','Título','text',256);
  title.addEventListener('input',()=>{box.previousSibling.textContent=(i+1)+'   '+(title.value||'Sin título').slice(0,50)});
  input(main,e,'url','Enlace del título','url');
  input(main,e,'description','Descripción · Markdown','area',4096,5);
  const colors=el(main,'div','','flex');
  const color='#'+(e.color??5793266).toString(16).padStart(6,'0');
  const picker=el(colors,'input');picker.type='color';picker.value=color;
  const hex=el(colors,'input');hex.style.width='112px';hex.value=e.color==null?'':color;hex.placeholder='#5865F2';hex.maxLength=7;
  picker.oninput=()=>{snapshot();e.color=parseInt(picker.value.slice(1),16);hex.value=picker.value;refresh()};
  hex.onchange=()=>{if(!/^#?[a-f0-9]{6}$/i.test(hex.value)){hex.value=color;return status('Usa un color como #5865F2',true)}snapshot();e.color=parseInt(hex.value.replace('#',''),16);picker.value='#'+hex.value.replace('#','');refresh()};
  btn(colors,'Sin color',()=>change(()=>delete e.color),'mini');
  const author=group(box,id+'a','Autor');e.author??={};
  input(author,e.author,'name','Nombre','text',256);input(author,e.author,'url','Enlace','url');input(author,e.author,'icon_url','Icono · URL','url');
  e.fields??=[];
  const fields=group(box,id+'f','Campos  ·  '+e.fields.length+'/25');
  e.fields.forEach((f,n)=>{
   const item=el(fields,'div','','item');controls(item,e.fields,n,25);
   input(item,f,'name','Campo '+(n+1),'text',256);input(item,f,'value','Texto','area',1024);
   checkBox(item,'En línea',f,'inline')
  });
  btn(fields,'＋ Campo',()=>change(()=>e.fields.push({name:'Título',value:'Texto',inline:false}))).disabled=e.fields.length>=25;
  const images=group(box,id+'i','Imágenes');e.thumbnail??={};e.image??={};
  input(images,e.thumbnail,'url','Miniatura · URL','url');input(images,e.image,'url','Imagen principal · URL','url');
  const foot=group(box,id+'t','Pie y fecha');e.footer??={};
  input(foot,e.footer,'text','Pie del embed','text',2048);input(foot,e.footer,'icon_url','Icono · URL','url');
  const date=new Date(e.timestamp);
  const local=Number.isFinite(date.getTime())?new Date(date-date.getTimezoneOffset()*60000).toISOString().slice(0,16):'';
  field(foot,'Fecha y hora local',local,v=>{snapshot();e.timestamp=v?new Date(v).toISOString():'';refresh()},'datetime-local');
  btn(foot,'Usar hora actual',()=>change(()=>e.timestamp=new Date().toISOString()),'mini')
 });
 const buttons=group(p,'buttons','Botones de enlace  ·  '+d.components.length+'/5 filas');
 const fresh=()=>({type:2,style:5,label:'Enlace',url:''});
 d.components.forEach((r,i)=>{
  const row=el(buttons,'div','','item');el(row,'strong','Fila '+(i+1));controls(row,d.components,i,5);
  r.components.forEach((b,n)=>{
   const item=el(row,'div','','item');controls(item,r.components,n,5,()=>d.components.splice(i,1));
   input(item,b,'label','Etiqueta','text',80);input(item,b,'url','Destino · URL','url',512);
   const em=b.emoji;
   field(item,'Emoji o código <:nombre:id>',em?.id?'<'+(em.animated?'a':'')+':'+em.name+':'+em.id+'>':em?.name,v=>{
    const m=v.trim().match(/^<(a?):(\w+):(\d+)>$/);snapshot();
    b.emoji=m?{animated:!!m[1],name:m[2],id:m[3]}:v?{name:v}:undefined;refresh()
   });
   checkBox(item,'Deshabilitado',b,'disabled')
  });
  btn(row,'＋ Botón',()=>change(()=>r.components.push(fresh()))).disabled=r.components.length>=5
 });
 btn(buttons,'＋ Fila de botones',()=>change(()=>d.components.push({type:1,components:[fresh()]}))).disabled=d.components.length>=5;
 preview()
}
function img(p,url,cls,alt=''){
 if(!Modelo.link(url)||!url.startsWith('https://'))return;
 const x=el(p,'img','',cls);x.alt=alt;x.src=url;x.referrerPolicy='no-referrer';
 x.onerror=()=>{if(!alt)x.hidden=true};return x
}
function link(p,url,text,cls=''){
 const a=el(p,Modelo.link(url)?'a':'span',text,cls);
 if(a.tagName==='A'){a.target='_blank';a.rel='noopener noreferrer';a.href=url}
 return a
}
function emoji(p,id,name,animated){
 if(id)img(p,'https://cdn.discordapp.com/emojis/'+id+(animated?'.gif':'.png'),'emoji',':'+name+':');else p.append(name||'')
}
function rich(node,str='',depth=0){
 node.classList.add('rich');
 if(depth>5){node.append(str);return}
 const re=/(<a?:\w+:\d+>|```[\s\S]*?```|`[^`\n]+`|\*\*.+?\*\*|__.+?__|~~.+?~~|\*[^*\n]+?\*|\[[^\]\n]+\]\(https?:\/\/[^\s)]+\)|^> .*$)/gm;
 for(const part of str.split(re)){
  if(!part)continue;
  const m=part.match(/^<(a?):(\w+):(\d+)>$/),a=part.match(/^\[(.+?)\]\((https?:\/\/[^\s)]+)\)$/);
  if(m)emoji(node,m[3],m[2],m[1]);
  else if(a)link(node,a[2],a[1]);
  else if(part.startsWith('> '))rich(el(node,'blockquote'),part.slice(2),depth+1);
  else if(part.startsWith('`')&&part.endsWith('`'))el(node,'code',part.replace(/^`{1,3}|`{1,3}$/g,''));
  else{
   const mark=['**','__','~~','*'].find(s=>part.length>2*s.length&&part.startsWith(s)&&part.endsWith(s));
   if(mark)rich(el(node,{'**':'strong','__':'u','~~':'s','*':'em'}[mark]),part.slice(mark.length,-mark.length),depth+1);
   else node.append(part)
  }
 }
}
function preview(){
 $('undo').disabled=!undo.length;$('redo').disabled=!redo.length;
 const p=$('preview');p.replaceChildren();
 let data;
 try{
  const r=Modelo.inspect(d);data=r.data;
  $('count').textContent=V2.active(data)?r.total+' / 4000 caracteres · '+r.count+' / 40 componentes':r.total+' / 6000 · '+(data.content?.length||0)+' / 2000';
  $('count').title=r.errors.join('\n');$('publish').disabled=!!r.errors.length;
  if(r.errors.length)$('count').textContent=r.errors[0];
 }catch(err){$('publish').disabled=true;$('count').textContent=err.message;return}
 if(!img(p,data.avatar_url,'avatar','●'))el(p,'div','E','avatar');
 const text=el(p,'div');el(text,'span',data.username||dest?.name||'Webhook','name');el(text,'span','APP','badge');
 el(text,'span','hoy a las '+new Date().toLocaleTimeString('es',{hour:'2-digit',minute:'2-digit'}),'time');
 if(V2.active(data)){v2Preview(text,data.components);return}
 if(data.content)rich(el(text,'div'),data.content);
 for(const e of data.embeds){
  const box=el(text,'div','','embed');
  box.style.borderLeft='4px solid '+(e.color==null?'#18191c':'#'+e.color.toString(16).padStart(6,'0'));
  img(box,e.thumbnail?.url,'thumb');
  if(e.author?.name){const a=el(box,'div','','author');img(a,e.author.icon_url,'icon');link(a,e.author.url,e.author.name)}
  if(e.title)rich(link(el(box,'div','','title'),e.url,''),e.title);
  if(e.description)rich(el(box,'div'),e.description);
  if(e.fields?.length){
   const grid=el(box,'div','','grid');
   e.fields.forEach(f=>{const child=el(grid,'div','','field'+(f.inline?' inline':''));rich(el(child,'b'),f.name);rich(el(child,'div'),f.value)})
  }
  img(box,e.image?.url,'banner');
  if(e.footer?.text||e.timestamp){
   const foot=el(box,'div','','foot');img(foot,e.footer?.icon_url,'icon');
   foot.append([e.footer?.text,e.timestamp&&new Date(e.timestamp).toLocaleString('es')].filter(Boolean).join(' • '))
  }
 }
 for(const r of data.components){
  const bar=el(text,'div','','flex');
  for(const b of r.components){
   const a=link(bar,b.disabled?null:b.url,'','link');
   if(b.disabled)a.style.opacity='.45';
   if(b.emoji)emoji(a,b.emoji.id,b.emoji.name,b.emoji.animated);
   a.append(' '+(b.label||'')+' ↗')
  }
 }
}
function setDest(info){dest=info;$('dest').textContent=dest?'●  '+dest.name+'  ·  '+dest.channel+'   ›':'＋  Conectar webhook de Discord'}
function connect(){
 const p=modal('Destino del mensaje');
 el(p,'p','Pega el enlace del webhook de tu canal. Se guarda cifrado con tu cuenta de Windows y no aparece en el JSON.');
 const url=field(p,'URL del webhook','',()=>{},'password');
 btn($('actions'),'Verificar y guardar',async()=>{
  const value=url.value;url.value='';setDest(await api('setup',{url:value}));close();preview();status('Canal verificado. No se ha publicado nada.')
 },'primary')
}
async function save(){
 const r=await api('save',{version,data:Modelo.normalize(d)});version=r.version;dirty=false;status('Guardado en anuncio.json')
}
function replace(data){
 const copy=Modelo.normalize(data);
 if(dirty&&!confirm('¿Reemplazar los cambios sin guardar? Puedes deshacer la acción.'))return;
 opened.clear();change(()=>d=copy);close();document.querySelector('.left').scrollTop=0;
}
function showJson(){
 const p=modal('Importar y exportar JSON');
 const area=el(p,'textarea','','json');area.value=JSON.stringify(Modelo.normalize(d),null,2);
 const file=el(p,'input');file.type='file';file.accept='.json,.txt';file.onchange=run(async()=>{if(file.files[0])area.value=await file.files[0].text()});
 btn($('actions'),'Copiar',async()=>{await navigator.clipboard.writeText(area.value);status('JSON copiado')});
 btn($('actions'),'Descargar',()=>{
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([area.value],{type:'application/json'}));a.download='mensaje.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)
 });
 btn($('actions'),'Aplicar al editor',()=>replace(JSON.parse(area.value)),'primary')
}
function library(){
 const p=modal('Plantillas');
 const name=field(p,'Guardar el diseño actual como',V2.title(d),()=>{},'text',80);
 btn(p,'Guardar plantilla',async()=>{templates=await api('template',{data:d,name:name.value});library()},'primary');
 el(p,'h2','Mis plantillas');
 if(!templates.length)el(p,'small','Guarda una plantilla para reutilizarla en otro anuncio.');
 for(const t of templates){
  const item=el(p,'div','','row');el(item,'span',t.name);btn(item,'Usar',()=>replace(t.data));
  btn(item,'Eliminar',async()=>{if(confirm('¿Eliminar esta plantilla?')){templates=await api('template',{remove:t.id});library()}},'mini')
 }
 el(p,'h2','Puntos de partida');
 btn(p,'Suggestions Bot · V2',async()=>replace(await api('/example')));
 btn(p,'Anuncio V2',()=>replace({flags:32768,username:d.username,avatar_url:d.avatar_url,components:[{type:17,accent_color:8154354,components:[V2.txt('## Novedades'),makeBlock(14),V2.txt('**Actualización**\nDescribe los cambios de tu comunidad.')]}]}));
 for(const [title,description,color] of [['Actualización','**Novedades de esta versión**\n> Describe los cambios principales.',8154354],['Bienvenida','¡Te damos la bienvenida! Consulta las reglas antes de empezar.',5763719],['Mantenimiento','El servicio estará temporalmente en mantenimiento.',16760142]]){
  btn(p,title,()=>replace({username:d.username,avatar_url:d.avatar_url,embeds:[{title,description,color}]}))
 }
}
function showHistory(){
 const p=modal('Historial de publicaciones');
 if(!records.length)el(p,'p','Todavía no has enviado anuncios desde este equipo.');
 for(const r of records){
  const item=el(p,'div','','item');el(item,'strong',r.title);el(item,'div',new Date(r.date).toLocaleString('es'),'time');
  link(item,r.link,'Abrir en Discord ↗');if(r.data)btn(item,'Cargar copia',()=>replace(r.data),'mini');btn(item,'Copiar ID',async()=>{await navigator.clipboard.writeText(r.link.split('/').pop());status('ID copiado')},'mini')
 }
}
function publish(){
 if(!dest)return connect();
 const p=modal('Publicar en Discord');
 el(p,'strong',dest.name);el(p,'p','Canal '+dest.channel+' · '+(V2.active(d)?'Components V2':d.embeds.length+' embeds'));
 const id=field(p,'ID de mensaje existente · vacío para enviar uno nuevo','',()=>{},'text',22);
 el(p,'small','Solo puedes actualizar mensajes del mismo webhook. Al editar se reemplazan el texto, los embeds y los botones. Usa el mismo formato que el mensaje original. La identidad original se conserva.');
 const send=btn($('actions'),'Confirmar envío',async()=>{
  const message=id.value.trim();
  if(message&&!/^\d{15,22}$/.test(message))throw Error('ID inválido.');
  await save();
  const result=await api('send',{channel:dest.channel,version,message});
  const success=modal('Mensaje confirmado');link(success,result.link,'Ver publicación en Discord ↗');
  status('Discord confirmó la publicación');records=(await api('state')).history
 },'primary');
 id.oninput=()=>send.textContent=id.value.trim()?'Confirmar edición':'Confirmar envío'
}
for(const [id,fn] of Object.entries({save,dest:connect,library,history:showHistory,json:showJson,publish,
 nuevo:()=>replace(V2.active(d)?{username:d.username,avatar_url:d.avatar_url,flags:32768,components:[makeBlock(17)]}:{username:d.username,avatar_url:d.avatar_url,embeds:[{color:5793266}]}),
 undo:()=>restore(undo,redo),redo:()=>restore(redo,undo),
 mobile:()=>{$('mobile').textContent=$('stage').classList.toggle('mobile')?'Escritorio':'Móvil'},
 light:()=>{$('light').textContent=$('stage').classList.toggle('light')?'Modo oscuro':'Modo claro'}
}))$(id).onclick=run(fn);
window.onbeforeunload=ev=>{if(dirty){ev.preventDefault();ev.returnValue=''}};
document.onkeydown=ev=>{if(ev.ctrlKey&&ev.key==='s'&&!$('modal').open){ev.preventDefault();run(save)()}};
run(async()=>{
 const st=await api('state');d=Modelo.normalize(st.data);version=st.version;templates=st.templates;records=st.history;
 setDest(st.destination);render();status('Borrador local · '+(dest?'Destino conectado':'Sin webhook'))
})();



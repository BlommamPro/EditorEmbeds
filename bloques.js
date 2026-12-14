'use strict';
const names={17:'Contenedor',10:'Texto',9:'Sección',12:'Galería',14:'Separador',1:'Fila de botones'};
const makeBlock=type=>{
 switch(type){
 case 17:return {type,accent_color:8154354,components:[V2.txt('## Título del anuncio')]};
 case 10:return V2.txt('Nuevo texto');
 case 9:return {type,components:[V2.txt('### Nueva sección')],accessory:{type:11,media:{url:''}}};
 case 12:return V2.gallery('');
 case 14:return {type,spacing:1,divider:true};
 case 1:return {type,components:[V2.button()]}
 }
};
function modeBar(p){
 const is=V2.active(d),bar=el(p,'div','','mode');
 btn(bar,'Embed clásico',()=>{
  if(!is)return;
  const m=modal('Volver al formato clásico');
  el(m,'p','Puedes abrir el último borrador clásico de esta sesión o empezar otro. Guarda una plantilla si quieres conservar estos bloques.');
  if(classicCopy)btn($('actions'),'Recuperar clásico',()=>replace(classicCopy));
  btn($('actions'),'Clásico nuevo',()=>replace({username:d.username,avatar_url:d.avatar_url,embeds:[{color:5793266}]}))
 },is?'':'active');
 btn(bar,'Components V2',()=>{
  if(is)return;
  const m=modal('Crear mensaje V2');
  el(m,'p','Convierte el mensaje actual en bloques editables. Los campos en línea pasan a texto y los iconos de autor y pie se omiten. Tu archivo no cambia hasta guardar.');
  const start=data=>{classicCopy=structuredClone(d);replace(data)};
  btn($('actions'),'Desde cero',()=>start({flags:32768,username:d.username,avatar_url:d.avatar_url,components:[makeBlock(17)]}));
  btn($('actions'),'Convertir a V2',()=>start(V2.convert(Modelo.normalize(d))),'primary')
 },is?'active':'')
}
let classicCopy,drag;
function moveGrip(parent,list,i){
 const grip=el(parent,'span','⠿','grip');grip.title='Arrastra para ordenar en esta lista';grip.draggable=true;
 grip.ondragstart=ev=>{drag={list,i};ev.dataTransfer.setData('text/plain',String(i));ev.stopPropagation()};
 grip.ondragend=()=>{drag=null;document.querySelectorAll('.over').forEach(n=>n.classList.remove('over'))};
 const item=parent.closest('details,.item');
 item.addEventListener('dragover',ev=>{if(drag?.list===list){ev.preventDefault();ev.stopPropagation();item.classList.add('over')}});
 item.ondragleave=()=>item.classList.remove('over');
 item.ondrop=ev=>{
  if(drag?.list!==list)return;
  ev.preventDefault();ev.stopPropagation();item.classList.remove('over');
  const from=drag.i;drag=null;
  if(from!==i)change(()=>list.splice(i,0,list.splice(from,1)[0]))
 }
}
function editMedia(p,x){
 input(p,x.media,'url','URL pública · HTTPS','url',2048);
 input(p,x,'description','Descripción accesible','text',1024);
 checkBox(p,'Ocultar como spoiler',x,'spoiler')
}
function editLink(p,b){
 input(p,b,'label','Etiqueta','text',80);input(p,b,'url','Enlace','url',512);
 const em=b.emoji;
 field(p,'Emoji o código <:nombre:id>',em?.id?'<'+(em.animated?'a':'')+':'+(em.name||'emoji')+':'+em.id+'>':em?.name,v=>{
  const m=v.trim().match(/^<(a?):(\w+):(\d+)>$/);snapshot();
  b.emoji=m?{animated:!!m[1],name:m[2],id:m[3]}:v?{name:v}:undefined;refresh()
 });
 checkBox(p,'Deshabilitado',b,'disabled')
}
const selectedButton=new WeakMap();
function buttonRow(box,list,i,key){
 const row=list[i],items=row.components;
 const active=selectedButton.get(row);
 const n=Math.max(0,items.indexOf(active)),item=items[n];
 const strip=el(box,'div','','palette');
 items.forEach((b,index)=>{
  const tab=btn(strip,b.label||b.emoji?.name||'Botón '+(index+1),()=>{
   selectedButton.set(row,b);render()
  },index===n?'primary':'','Editar botón '+(index+1));
  tab.style.maxWidth='100%';tab.style.overflowWrap='anywhere';
  tab.setAttribute('aria-pressed',String(index===n))
 });
 btn(strip,items.length?'＋ Al lado':'＋ Primer botón',()=>change(()=>{
  const fresh=V2.button();
  items.splice(n+1,0,fresh);selectedButton.set(row,fresh)
 })).disabled=items.length>=5;
 el(box,'small',items.length+'/5 botones · Selecciona uno para editarlo o moverlo.');
 if(!item)return;
 const tools=el(box,'div','','flex tools');
 function shift(step){
  change(()=>{items.splice(n,1);items.splice(n+step,0,item);selectedButton.set(row,item)})
 }
 btn(tools,'←',()=>shift(-1),'','Mover a la izquierda').disabled=n===0;
 btn(tools,'→',()=>shift(1),'','Mover a la derecha').disabled=n===items.length-1;
 btn(tools,'Duplicar',()=>change(()=>{
  const copy=structuredClone(item);items.splice(n+1,0,copy);selectedButton.set(row,copy)
 })).disabled=items.length>=5;
 btn(tools,'Quitar',()=>change(()=>{
  items.splice(n,1);if(!items.length)list.splice(i,1)
 }),'mini');
 const rows=list.filter(x=>x.type===1);
 if(items.length>1||rows.length>1){
  const move=el(box,'select');move.setAttribute('aria-label','Mover botón a otra fila');
  el(move,'option','Mover botón a…').value='';
  if(items.length>1)el(move,'option','Nueva fila debajo').value='new';
  rows.forEach((other,j)=>{
   if(other===row)return;
   const opt=el(move,'option','Fila '+(j+1)+' · '+(other.components[0]?.label||'Sin etiqueta')+' ('+other.components.length+'/5)');
   opt.value=String(j);opt.disabled=other.components.length>=5
  });
  move.onchange=()=>{
   if(!move.value)return;
   const fresh=move.value==='new';
   const target=fresh?{type:1,components:[]}:rows[Number(move.value)];
   if(!target||target.components.length>=5)return;
   change(()=>{
    if(fresh)list.splice(i+1,0,target);
    items.splice(n,1);if(!items.length)list.splice(i,1);
    target.components.push(item);selectedButton.set(target,item);
    opened.set(key+list.indexOf(target),true)
   })
  }
 }
 const part=el(box,'div','','item');
 editLink(part,item);
 part.querySelector('input').addEventListener('input',()=>{
  strip.children[n].textContent=item.label||item.emoji?.name||'Botón '+(n+1)
 })
}
function v2Editor(p,list,key='v'){
 const top=el(p,'div','','row');
 el(top,'h2',key==='v'?'Bloques del mensaje':'Dentro del contenedor');
 function palette(parent){
  const bar=el(parent,'div','','palette');
  for(const type of (key==='v'?[17,10,9,14,12,1]:[10,9,14,12,1])){
   btn(bar,'＋ '+names[type],()=>{
    const index=list.length;opened.set(key+index,true);
    change(()=>list.push(makeBlock(type)));
    document.getElementById('block'+key+index)?.scrollIntoView({block:'nearest'})
   })
  }
 }
 palette(p);
 list.forEach((c,i)=>{
  const id=key+i,caption=c.type===10?' · '+c.content.slice(0,34):c.type===1?' · '+c.components.length+'/5':'';
  const box=group(p,id,names[c.type]+caption,c.type===17||list.length===1);
  box.parentElement.id='block'+id;
  moveGrip(box.previousSibling,list,i);
  controls(box,list,i,40);
  if(c.type===10)input(box,c,'content','Texto · Markdown','area',4000,4);
  if(c.type===17){
   const colors=el(box,'div','','flex');
   const picker=el(colors,'input');picker.type='color';picker.value='#'+(c.accent_color??8154354).toString(16).padStart(6,'0');
   const hex=el(colors,'input');hex.style.width='110px';hex.placeholder='#7C6CF2';hex.maxLength=7;hex.value=c.accent_color==null?'':picker.value;
   picker.oninput=()=>{snapshot();c.accent_color=parseInt(picker.value.slice(1),16);hex.value=picker.value;refresh()};
   hex.onchange=()=>{if(!/^#?[a-f0-9]{6}$/i.test(hex.value)){hex.value=picker.value;return status('Color inválido',true)}change(()=>c.accent_color=parseInt(hex.value.replace('#',''),16))};
   btn(colors,'Sin color',()=>change(()=>delete c.accent_color),'mini');
   checkBox(box,'Ocultar como spoiler',c,'spoiler');
   v2Editor(box,c.components,id+'-')
  }
  if(c.type===14){
   checkBox(box,'Mostrar línea',c,'divider');
   btn(box,c.spacing===2?'Espaciado amplio':'Espaciado corto',()=>change(()=>c.spacing=c.spacing===2?1:2))
  }
  if(c.type===9){
   c.components.forEach((part,n)=>{
    const item=el(box,'div','','item');input(item,part,'content','Texto '+(n+1),'area',4000);
    if(c.components.length>1)controls(item,c.components,n,3)
   });
   btn(box,'＋ Texto de sección',()=>change(()=>c.components.push(V2.txt('Texto')))).disabled=c.components.length>=3;
   const thumb=c.accessory.type===11;
   el(box,'h2',thumb?'Miniatura lateral':'Botón lateral');
   btn(box,thumb?'Cambiar a botón':'Cambiar a miniatura',()=>change(()=>c.accessory=thumb?V2.button():{type:11,media:{url:''}}),'mini');
   if(thumb)editMedia(box,c.accessory);else editLink(box,c.accessory)
  }
  if(c.type===1)buttonRow(box,list,i,key);
  if(c.type===12){
   const items=c.items,max=10;
   items.forEach((item,n)=>{
    const part=el(box,'div','','item');
    const head=el(part,'div','Imagen '+(n+1),'row');moveGrip(head,items,n);
    controls(part,items,n,max,()=>list.splice(i,1));
    editMedia(part,item)
   });
   btn(box,'＋ Imagen',()=>change(()=>items.push({media:{url:''}}))).disabled=items.length>=max
  }
 });
 if(list.length>3)palette(p)
}
function v2Preview(p,list){
 function drawButton(parent,b){
  const a=link(parent,b.disabled?null:b.url,'','link');
  if(b.disabled)a.style.opacity='.45';
  if(b.emoji)emoji(a,b.emoji.id,b.emoji.name,b.emoji.animated);
  a.append(' '+(b.label||'')+' ↗')
 }
 function picture(parent,x){
  const container=el(parent,'div','','media');
  const image=img(container,x.media.url,'',x.description||'');
  if(!image)el(container,'small','Añade una imagen');
  if(x.spoiler&&image){image.classList.add('spoiler');image.onclick=()=>image.classList.remove('spoiler')}
 }
 for(const c of list){
  const block=el(p,'div','','vblock type'+c.type);
  switch(c.type){
   case 17:
    if(c.accent_color!=null)block.style.borderLeft='4px solid #'+c.accent_color.toString(16).padStart(6,'0');
    if(c.spoiler){block.classList.add('spoiler');block.onclick=ev=>{if(block.classList.contains('spoiler'))ev.preventDefault();block.classList.remove('spoiler')}}
    v2Preview(block,c.components);break;
   case 14:block.style.margin=(c.spacing===2?21:10)+'px 0';if(c.divider)block.style.borderTop='1px solid #9698a448';break;
   case 9:
    v2Preview(el(block,'div'),c.components);
    if(c.accessory.type===11)picture(block,c.accessory);else drawButton(block,c.accessory);
    break;
   case 10:
    for(const line of c.content.split('\n')){
     const heading=line.match(/^(#{1,3}|-#) (.*)$/);
     const row=el(block,'div','',heading?(heading[1]==='-#'?'sub':'head'+heading[1].length):'');
     rich(row,heading?heading[2]:line||'\u200b')
    }break;
   case 12:block.style.gridTemplateColumns='repeat('+(c.items.length===1?1:c.items.length%3===0?3:2)+',minmax(0,1fr))';c.items.forEach(x=>picture(block,x));break;
   case 1:c.components.forEach(b=>drawButton(block,b));break;
  }
 }
}

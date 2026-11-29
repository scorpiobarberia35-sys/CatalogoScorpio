/* Factura: HTML imprimible (tamaño carta) y JPG. Lo usan el catálogo y el administrador. */
const FX=(()=>{
 const read=(k,d)=>{try{const v=JSON.parse(localStorage.getItem(k));return v??d}catch{return d}};
 const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const pad=n=>String(n).padStart(2,'0');
 const today=()=>{const d=new Date();return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate())};
 const nowTime=()=>{const d=new Date();return pad(d.getHours())+':'+pad(d.getMinutes())};
 const fmtDate=iso=>{const [y,m,d]=String(iso).split('-');return `${d}/${m}/${y}`};
 const cents=n=>Math.round(Number(n)*100);
 const money=c=>'Bs. '+(c/100).toFixed(2);
 const lineTotal=it=>cents(it.price)*Number(it.qty);
 const total=inv=>inv.items.reduce((t,it)=>t+lineTotal(it),0);
 const DEFAULT_WARNING='ADVERTENCIA: Revise su factura al recibirla. Cualquier enmienda o corrección sin la firma y el sello del negocio no tiene validez.';
 const settings=()=>read('cat_settings',{});
 const bizName=()=>settings().name||'Catálogo Nova';
 const bizInfo=()=>settings().info||'';
 const digits=n=>String(n||'').replace(/\D/g,'');
 const contactValid=n=>{const d=digits(n);return d.length>=6&&d.length<=15&&/^[+()\d][\d\s()+-]*$/.test(String(n).trim())};
 const contactTel=n=>(String(n).trim().startsWith('+')?'+':'')+digits(n);
 /* Sin código de país y de 8 dígitos o menos se asume Bolivia (591) */
 const contactWa=n=>{let d=digits(n);if(!String(n).trim().startsWith('+')&&d.length<=8)d='591'+d;return 'https://wa.me/'+d};
 const contactList=()=>{const c=settings().contacts;return (Array.isArray(c)?c:[]).filter(x=>x&&contactValid(x.number))};
 const contactText=()=>contactList().map(c=>c.number+(c.label?' ('+c.label+')':'')).join(' · ');
 const refText=()=>String(settings().reference||'').trim();
 /* warning undefined = texto por defecto; texto vacío = sin advertencia */
 const warning=()=>{const w=settings().warning;return w===undefined?DEFAULT_WARNING:String(w).trim()};

 function html(inv){
  const biz=(inv.biz&&inv.biz.name)||bizName(),info=(inv.biz&&inv.biz.info)||'',contact=(inv.biz&&inv.biz.contact)||'',ref=(inv.biz&&inv.biz.reference)||'';
  const rows=inv.items.map((it,i)=>`<tr><td>${i+1}</td><td class="num">${esc(it.qty)}</td><td>${esc(it.name)}</td><td class="num">${money(cents(it.price))}</td><td class="num">${money(lineTotal(it))}</td></tr>`).join('');
  const client=[`<tr><th>Cliente</th><td>${esc(inv.client)}</td></tr>`,inv.ci?`<tr><th>CI / NIT</th><td>${esc(inv.ci)}</td></tr>`:'',inv.phone?`<tr><th>Teléfono</th><td>${esc(inv.phone)}</td></tr>`:''].join('');
  return `<div class="sheet"><div class="sheet-head"><h1>${esc(biz)}</h1>${info?`<p>${esc(info)}</p>`:''}${contact?`<p>Tel.: ${esc(contact)}</p>`:''}${ref?`<p>Ref.: ${esc(ref)}</p>`:''}<h2>FACTURA</h2><p>N° <b>${esc(inv.number)}</b> · Fecha: <b>${fmtDate(inv.date)}</b> · Hora: <b>${esc(inv.time)}</b></p></div>
<table class="kv">${client}</table>
<table class="items"><thead><tr><th>#</th><th class="num">Cant.</th><th>Descripción</th><th class="num">Precio unit.</th><th class="num">Subtotal</th></tr></thead><tbody>${rows}</tbody></table>
<div class="sheet-totals"><div><span>Total a pagar</span><b>${money(total(inv))}</b></div></div>
${inv.warning?`<p class="sheet-warning">${esc(inv.warning)}</p>`:''}
<div class="sheet-sign3"><div class="dots">Firma del cliente</div><div class="stamp"><span>Sello</span></div><div class="dots">Firma del responsable</div></div></div>`;
 }
 function print(inv){document.getElementById('printArea').innerHTML=html(inv);window.print()}

 const wrap=(g,text,max,maxLines)=>{
  const lines=[];let cur='';
  for(const w of String(text).split(/\s+/)){const t=cur?cur+' '+w:w;if(g.measureText(t).width>max&&cur){lines.push(cur);cur=w}else cur=t}
  if(cur)lines.push(cur);
  if(lines.length>maxLines){lines.length=maxLines;lines[maxLines-1]=lines[maxLines-1].replace(/.{0,3}$/,'')+'…'}
  return lines;
 };
 const dotted=(g,fn)=>{g.save();g.setLineDash([2,10]);g.lineCap='round';g.lineWidth=4;g.strokeStyle='#111';fn();g.restore()};

 /* JPG tamaño carta (1275 x 1650 px = 8.5 x 11 in a 150 ppp); 14 ítems por hoja */
 function jpg(inv){
  const W=1275,H=1650,PER=14,items=inv.items,pages=Math.max(1,Math.ceil(items.length/PER)),tot=total(inv);
  const biz=(inv.biz&&inv.biz.name)||bizName(),info=(inv.biz&&inv.biz.info)||'',contact=(inv.biz&&inv.biz.contact)||'',ref=(inv.biz&&inv.biz.reference)||'';
  const X={n:80,q:190,d:225,p:1000,s:1195};
  for(let pg=0;pg<pages;pg++)setTimeout(()=>{
   const c=document.createElement('canvas');c.width=W;c.height=H;const g=c.getContext('2d');
   const fit=(s,max)=>{s=String(s);if(g.measureText(s).width<=max)return s;while(s.length>1&&g.measureText(s+'…').width>max)s=s.slice(0,-1);return s+'…'};
   g.fillStyle='#fff';g.fillRect(0,0,W,H);g.fillStyle='#111';g.fillRect(0,0,W,150);g.textBaseline='alphabetic';g.textAlign='left';
   g.fillStyle='#e5b64c';g.font='bold 44px Arial';g.fillText(fit(biz.toUpperCase(),700),70,80);
   g.fillStyle='#fff';g.font='24px Arial';g.fillText('FACTURA',70,120);
   g.textAlign='right';g.fillStyle='#e5b64c';g.font='bold 32px Arial';g.fillText('N° '+inv.number,W-70,75);
   g.fillStyle='#fff';g.font='20px Arial';g.fillText(`Fecha: ${fmtDate(inv.date)} · Hora: ${inv.time}`,W-70,115);
   g.textAlign='left';let y=182;
   g.fillStyle='#555';g.font='20px Arial';const l1=[info,contact?'Tel.: '+contact:''].filter(Boolean).join(' · ');if(l1)g.fillText(fit(l1,W-300),70,y);if(ref)g.fillText(fit('Ref.: '+ref,W-140),70,y+30);
   if(pages>1){g.textAlign='right';g.fillStyle='#555';g.font='20px Arial';g.fillText(`Hoja ${pg+1} de ${pages}`,W-70,y);g.textAlign='left'}
   y=270;g.fillStyle='#111';g.font='bold 26px Arial';g.fillText(fit('Cliente: '+inv.client,W-140),70,y);
   g.font='22px Arial';g.fillStyle='#333';
   if(inv.ci){y+=36;g.fillText('CI / NIT: '+inv.ci,70,y)}
   if(inv.phone){y+=36;g.fillText('Teléfono: '+inv.phone,70,y)}
   const HY=360;
   g.fillStyle='#e5b64c';g.fillRect(70,HY,W-140,50);g.fillStyle='#111';g.font='bold 18px Arial';
   g.textAlign='left';g.fillText('#',X.n,HY+33);g.fillText('DESCRIPCIÓN',X.d,HY+33);
   g.textAlign='right';g.fillText('CANT.',X.q,HY+33);g.fillText('PRECIO UNIT.',X.p,HY+33);g.fillText('SUBTOTAL',X.s,HY+33);
   const part=items.slice(pg*PER,pg*PER+PER),R0=HY+50,RH=52;
   part.forEach((it,i)=>{
    const ry=R0+i*RH;if(i%2){g.fillStyle='#f7f3e8';g.fillRect(70,ry,W-140,RH)}g.fillStyle='#e3e3e3';g.fillRect(70,ry+RH-1,W-140,1);
    g.fillStyle='#111';g.font='19px Arial';g.textAlign='left';g.fillText(String(pg*PER+i+1),X.n,ry+34);g.fillText(fit(it.name,640),X.d,ry+34);
    g.textAlign='right';g.fillText(String(it.qty),X.q,ry+34);g.fillText(money(cents(it.price)),X.p,ry+34);g.font='bold 19px Arial';g.fillText(money(lineTotal(it)),X.s,ry+34);
   });
   const yEnd=R0+part.length*RH;g.fillStyle='#e5b64c';g.fillRect(70,yEnd,W-140,3);
   if(pg===pages-1){
    g.fillStyle='#111';g.fillRect(700,yEnd+25,W-770,100);g.textAlign='left';g.fillStyle='#bbb';g.font='bold 20px Arial';g.fillText('TOTAL A PAGAR',725,yEnd+85);
    g.textAlign='right';g.fillStyle='#e5b64c';g.font='bold 40px Arial';g.fillText(money(tot),W-95,yEnd+90);
    if(inv.warning){g.textAlign='left';g.fillStyle='#111';g.font='bold 20px Arial';wrap(g,inv.warning,W-140,3).forEach((l,i)=>g.fillText(l,70,yEnd+175+i*28))}
    const ly=H-130;
    dotted(g,()=>{g.beginPath();g.moveTo(70,ly);g.lineTo(430,ly);g.moveTo(850,ly);g.lineTo(W-70,ly);g.stroke();g.strokeRect(540,ly-125,195,115)});
    g.fillStyle='#333';g.font='18px Arial';g.textAlign='center';g.fillText('Firma del cliente',250,ly+30);g.fillText('Sello',637,ly+30);g.fillText('Firma del responsable',(850+W-70)/2,ly+30);
   }else{g.textAlign='left';g.fillStyle='#777';g.font='18px Arial';g.fillText('Continúa en la siguiente hoja…',70,yEnd+45)}
   g.fillStyle='#777';g.textAlign='left';g.font='16px Arial';g.fillText(`Documento generado por ${biz}`,70,H-45);
   c.toBlob(b=>{const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download=`factura-${inv.number}${pages>1?'-hoja'+(pg+1):''}.jpg`;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),1500)},'image/jpeg',.92);
  },pg*600);
 }
 return {contactValid,contactTel,contactWa,contactList,contactText,refText,html,print,jpg,esc,money,cents,today,nowTime,fmtDate,total,lineTotal,warning,bizName,bizInfo,DEFAULT_WARNING};
})();

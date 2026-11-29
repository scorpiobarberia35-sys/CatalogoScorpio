/* Catálogo público: lee los productos y ajustes que guarda el administrador */
const $=id=>document.getElementById(id);
const K={products:'cat_products',settings:'cat_settings'};
const read=(k,d)=>{try{const v=JSON.parse(localStorage.getItem(k));return v??d}catch{return d}};
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const defaultProducts=[
 {id:1,name:'Pomada para cabello',price:45,category:'Cabello',description:'Fijación media con acabado natural.',img:''},
 {id:2,name:'Cera mate',price:40,category:'Cabello',description:'Textura y control sin brillo.',img:''},
 {id:3,name:'Aceite para barba',price:55,category:'Barba',description:'Hidrata y suaviza la barba.',img:''},
 {id:4,name:'Shampoo para barba',price:35,category:'Barba',description:'Limpieza diaria y suave.',img:''}
];
function applySettings(){
 const s=read(K.settings,{}),name=s.name||'Catálogo Nova';
 $('brandName').textContent=name.toUpperCase();$('heroTitle').textContent=name.toUpperCase();$('footerName').textContent=name;document.title=name;
 if(s.tagline)$('hero').querySelector('.hero-copy').textContent=s.tagline;
 if(/^data:image\/(jpeg|png|webp|gif);base64,[A-Za-z0-9+\/=]+$/.test(s.background||''))$('hero').style.backgroundImage=`linear-gradient(90deg,#000e,#0004),url("${s.background}")`;
}
function render(){
 const all=read(K.products,defaultProducts),q=$('search').value.trim().toLowerCase(),cat=$('categoryFilter').value;
 const cats=[...new Set(all.map(p=>p.category).filter(Boolean))].sort();
 $('categoryFilter').innerHTML='<option value="">Todas las categorías</option>'+cats.map(c=>`<option value="${esc(c)}">${esc(c)}</option>`).join('');
 $('categoryFilter').value=cats.includes(cat)?cat:'';
 const list=all.filter(p=>(!$('categoryFilter').value||p.category===$('categoryFilter').value)&&(!q||[p.name,p.description,p.category].some(v=>String(v||'').toLowerCase().includes(q))));
 $('catalog').innerHTML=list.map(p=>`<article class="service-card">${p.img?`<img src="${esc(p.img)}" alt="${esc(p.name)}">`:'<div class="service-no-image">Fotografía pendiente</div>'}<div class="card-body">${p.category?`<span class="tag">${esc(p.category)}</span>`:''}<h3>${esc(p.name)}</h3><p>${esc(p.description||'')}</p><p class="price">Bs. ${Number(p.price).toFixed(2)}</p><button class="gold-btn" data-add="${p.id}">Agregar al carrito</button></div></article>`).join('')||'<p class="notice">No se encontraron productos.</p>';
}
$('search').addEventListener('input',render);$('categoryFilter').addEventListener('change',render);

/* ===== Carrito ===== */
const CART='cat_cart',INVS='cat_invoices',SEQ='cat_invseq';
const getCart=()=>read(CART,[]);
function setCart(c){try{localStorage.setItem(CART,JSON.stringify(c))}catch{}renderCart()}
function addToCart(item){const c=getCart(),ex=c.find(x=>x.key===item.key);if(ex)ex.qty+=item.qty;else c.push(item);setCart(c)}
function renderCart(){
 const c=getCart(),units=c.reduce((t,x)=>t+x.qty,0),total=c.reduce((t,x)=>t+FX.cents(x.price)*x.qty,0);
 $('navCount').textContent=units;
 $('cartEmpty').classList.toggle('hidden',c.length>0);$('cartWrap').classList.toggle('hidden',!c.length);
 $('cartBody').innerHTML=c.map(x=>`<tr><td>${esc(x.name)}</td><td class="num">${FX.money(FX.cents(x.price))}</td><td class="num"><button class="small-btn" data-dec="${x.key}" aria-label="Menos">−</button> <b>${x.qty}</b> <button class="small-btn" data-inc="${x.key}" aria-label="Más">+</button></td><td class="num"><b>${FX.money(FX.cents(x.price)*x.qty)}</b></td><td class="row-actions"><button class="danger" data-rm="${x.key}">Quitar</button></td></tr>`).join('');
 $('cartTotal').textContent=FX.money(total);
 $('cartBar').classList.toggle('hidden',!c.length);document.body.classList.toggle('has-cart',c.length>0);
 $('cartBarText').textContent=`Carrito: ${units} producto(s) · ${FX.money(total)}`;
}
$('catalog').addEventListener('click',e=>{
 const b=e.target.closest('[data-add]');if(!b)return;
 const p=read(K.products,defaultProducts).find(x=>String(x.id)===b.dataset.add);if(!p)return;
 addToCart({key:'p'+p.id,name:p.name,price:Number(p.price),qty:1});
 const old=b.textContent;b.textContent='✓ Agregado';setTimeout(()=>{b.textContent=old},900);
});
$('cartBody').addEventListener('click',e=>{
 const inc=e.target.closest('[data-inc]'),dec=e.target.closest('[data-dec]'),rm=e.target.closest('[data-rm]'),c=getCart();
 if(inc){const x=c.find(i=>i.key===inc.dataset.inc);if(x)x.qty++;setCart(c)}
 if(dec){const x=c.find(i=>i.key===dec.dataset.dec);if(x&&x.qty>1)x.qty--;setCart(c)}
 if(rm)setCart(c.filter(i=>i.key!==rm.dataset.rm));
});
$('clearCart').addEventListener('click',()=>{if(confirm('¿Vaciar el carrito?'))setCart([])});
/* ===== Factura ===== */
$('invoiceForm').addEventListener('submit',e=>{
 e.preventDefault();
 const items=getCart();if(!items.length){alert('El carrito está vacío. Agrega productos antes de generar la factura.');return}
 const seq=(Number(localStorage.getItem(SEQ))||0)+1;
 const inv={id:Date.now(),number:'FAC-'+String(seq).padStart(4,'0'),date:FX.today(),time:FX.nowTime(),client:$('invClient').value.trim(),ci:$('invCi').value.trim(),phone:$('invPhone').value.trim(),
  items:items.map(({name,price,qty})=>({name,price,qty})),warning:FX.warning(),biz:{name:FX.bizName(),info:FX.bizInfo(),contact:FX.contactText(),reference:FX.refText()},status:'Pendiente'};
 try{const list=read(INVS,[]);list.push(inv);localStorage.setItem(INVS,JSON.stringify(list));localStorage.setItem(SEQ,String(seq))}catch{alert('No se pudo guardar la factura en este navegador.');return}
 setCart([]);e.target.reset();showInvoice(inv);
});
let lastInvoice=null;
function showInvoice(inv){
 lastInvoice=inv;
 $('invoiceArea').innerHTML=`<h3>Factura generada: ${esc(inv.number)}</h3><div class="sheet-screen">${FX.html(inv)}</div><div class="inline-form"><button type="button" class="gold-btn" id="invPrint">Imprimir (carta)</button><button type="button" class="outline-btn" id="invJpg">Descargar JPG</button></div>`;
 $('invoiceArea').scrollIntoView({behavior:'smooth'});
}
$('invoiceArea').addEventListener('click',e=>{if(!lastInvoice)return;if(e.target.closest('#invPrint'))FX.print(lastInvoice);if(e.target.closest('#invJpg'))FX.jpg(lastInvoice)});
function renderContact(){
 const sec=$('contacto'),list=FX.contactList(),ref=FX.refText();
 if(!list.length&&!ref){sec.classList.add('hidden');return}
 $('contactList').innerHTML=list.map(c=>`<div class="contact-item"><span class="contact-label">${esc(c.label||'Teléfono')}</span><a class="contact-num" href="tel:${esc(FX.contactTel(c.number))}">${esc(c.number)}</a>${c.wa?`<a class="social-link" href="${esc(FX.contactWa(c.number))}" target="_blank" rel="noopener noreferrer">WhatsApp</a>`:''}</div>`).join('');
 $('contactRef').innerHTML=ref?`<b>Referencia:</b> ${esc(ref)}`:'';
 sec.classList.remove('hidden');
}
applySettings();render();renderCart();renderContact();

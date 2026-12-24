'use strict';
const $=id=>document.getElementById(id), money=n=>'Rs. '+Number(n).toLocaleString('en-PK',{maximumFractionDigits:2});
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const stamp=d=>({date:d.toLocaleDateString('en-GB',{day:'2-digit',month:'short',year:'numeric'}),day:d.toLocaleDateString('en-US',{weekday:'long'}),time:d.toLocaleTimeString('en-US',{hour:'2-digit',minute:'2-digit',second:'2-digit'})});
const CKEY='aha-catalog-v3';
const initial=PRODUCTS.map(p=>({...p}));
let catalog=initial.map(p=>({...p})), extraCats=[];
try {const data=JSON.parse(localStorage.getItem(CKEY)||'null');if(data&&Array.isArray(data.products)&&Array.isArray(data.categories)){catalog=data.products;extraCats=data.categories;}} catch(e){}
let cart=new Map(), limit=40, saved=null, lastLookup=null;
function tick(){const t=stamp(new Date());$('clock').textContent=`${t.day} · ${t.date} · ${t.time}`;if(!saved)$('billtime').textContent=`${t.day} · ${t.date} · ${t.time}`;}
setInterval(tick,1000);tick();
function categories(){return [...new Set([...catalog.map(p=>p.category),...extraCats])].sort();}
function fillCats(){const prev=$('category').value;const cats=categories();$('category').innerHTML='<option value="">All categories</option>'+cats.map(c=>`<option>${esc(c)}</option>`).join('');if(cats.includes(prev))$('category').value=prev;const old=$('newCat').value;$('newCat').innerHTML='<option value="">Select category</option>'+cats.map(c=>`<option>${esc(c)}</option>`).join('');if(cats.includes(old))$('newCat').value=old;}
fillCats();
function related(){const c=$('category').value;const names=[...new Set(catalog.filter(p=>!c||p.category===c).map(p=>p.name))].sort();$('related').innerHTML='<option value="">All related products</option>'+names.map(n=>`<option>${esc(n)}</option>`).join('');}
function renderProducts(){const q=$('search').value.trim().toLowerCase(),c=$('category').value,n=$('related').value;const list=catalog.filter(p=>(!c||p.category===c)&&(!n||p.name===n)&&`${p.name} ${p.id} ${p.category} ${p.unit}`.toLowerCase().includes(q));$('count').textContent=`Showing ${Math.min(limit,list.length)} of ${list.length} products`;$('products').innerHTML=list.slice(0,limit).map(p=>`<article class="product"><span class="muted">${esc(p.id)} · ${esc(p.category)}</span><strong>${esc(p.name)} · ${esc(p.unit)}</strong><span>${money(p.price)}</span><div class="buy"><input type="number" min="1" max="9999" step="1" value="1" aria-label="Quantity for ${esc(p.name)}" id="q${p.id}"><button data-add="${p.id}">Add</button></div></article>`).join('')||'<p>No matching products.</p>';$('more').hidden=list.length<=limit;}
function refresh(){limit=40;renderProducts();}
$('category').onchange=()=>{related();refresh()};$('related').onchange=refresh;$('search').oninput=refresh;$('reset').onclick=()=>{$('search').value='';$('category').value='';related();refresh()};$('more').onclick=()=>{limit+=40;renderProducts()};
function dirty(){saved=null;tick();}
function qty(v){const n=Number(v);return Number.isInteger(n)&&n>=1&&n<=9999?n:null;}
$('products').onclick=e=>{const id=e.target.dataset.add;if(!id)return;const n=qty($('q'+id).value);if(!n){$('message').textContent='Enter a whole quantity from 1 to 9999.';return;}const old=cart.get(id)||0;if(old+n>9999){$('message').textContent='Maximum quantity is 9999.';return;}cart.set(id,old+n);dirty();renderCart();$('message').textContent='Product added.';};
function lines(){return [...cart].map(([id,q])=>{const p=catalog.find(p=>p.id===id);return {...p,qty:q,amount:p.price*q};});}
function total(){return lines().reduce((s,p)=>s+p.amount,0);}
function renderCart(){$('cart').innerHTML=lines().map(p=>`<tr><td>${esc(p.name)}<br><span class="muted">${esc(p.unit)} · ${money(p.price)}</span></td><td><input type="number" min="1" max="9999" value="${p.qty}" data-qty="${p.id}" aria-label="Quantity"></td><td>${money(p.amount)}</td><td><button class="secondary" data-remove="${p.id}">×</button></td></tr>`).join('')||'<tr><td colspan="4">No items added.</td></tr>';$('total').textContent=money(total());}
$('cart').onchange=e=>{const id=e.target.dataset.qty;if(!id)return;const n=qty(e.target.value);if(n){cart.set(id,n);dirty();}else $('message').textContent='Invalid quantity.';renderCart();};
$('cart').onclick=e=>{const id=e.target.dataset.remove;if(id){cart.delete(id);dirty();renderCart();}};$('customer').oninput=dirty;
$('clear').onclick=()=>{if(cart.size&&!confirm('Clear the current cart?'))return;cart.clear();$('customer').value='';dirty();renderCart();$('message').textContent='Cart cleared.';};
function idgen(){const a=new Uint8Array(12);if(!globalThis.crypto?.getRandomValues)throw Error('Secure random ID unavailable. Open using localhost or HTTPS.');crypto.getRandomValues(a);return 'AHA-'+Array.from(a,b=>b.toString(16).padStart(2,'0')).join('').toUpperCase();}
const KEY='aha-bills-v2';
function history(){const data=JSON.parse(localStorage.getItem(KEY)||'{}');if(!data||typeof data!=='object'||Array.isArray(data))throw Error('Invalid bill storage');return data;}
function make(){if(saved)return saved;if(!cart.size)throw Error('Add products first.');return {id:idgen(),...stamp(new Date()),customer:$('customer').value.trim()||'Walk-in customer',items:lines(),total:total()};}
function save(){if(saved)return saved;const b=make(),h=history();if(h[b.id])throw Error('ID collision. Try again.');h[b.id]=b;localStorage.setItem(KEY,JSON.stringify(h));saved=b;$('billtime').textContent=`${b.id} · ${b.day} · ${b.date} · ${b.time}`;return b;}
function run(fn){try{fn()}catch(e){$('message').textContent=e.message||'Unable to save bill.';}}
$('save').onclick=()=>run(()=>{const b=save();$('message').textContent='Saved Bill ID: '+b.id;});
function receipt(b){return `AHA GROCERY BILLING\nBill ID: ${b.id}\n${b.day}, ${b.date} ${b.time}\nCustomer: ${b.customer}\n\n`+b.items.map(p=>`${p.name} (${p.unit}) | ${p.qty} x ${money(p.price)} = ${money(p.amount)}`).join('\n')+`\n\nGrand total: ${money(b.total)}\nThank you!`;}
function download(b){const url=URL.createObjectURL(new Blob([receipt(b)],{type:'text/plain;charset=utf-8'}));const a=document.createElement('a');a.href=url;a.download=b.id+'.txt';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
function billHTML(b){return `<h2>AHA Grocery</h2><p>Bill ID: ${esc(b.id)}<br>${esc(b.day)}, ${esc(b.date)} ${esc(b.time)}<br>Customer: ${esc(b.customer)}</p><table><thead><tr><th>Product</th><th>Qty</th><th>Rate</th><th>Amount</th></tr></thead><tbody>${b.items.map(p=>`<tr><td>${esc(p.name)} (${esc(p.unit)})</td><td>${p.qty}</td><td>${money(p.price)}</td><td>${money(p.amount)}</td></tr>`).join('')}</tbody></table><h3>Grand total: ${money(b.total)}</h3>`;}
function print(b){$('printarea').innerHTML='<img src="logo.png" alt="AHA logo">'+billHTML(b);window.print();}
$('download').onclick=()=>run(()=>{const b=save();download(b);$('message').textContent='Bill saved and download requested: '+b.id;});
$('print').onclick=()=>run(()=>print(save()));
$('lookup').onsubmit=e=>{e.preventDefault();lastLookup=null;try{const id=$('billid').value.trim().toUpperCase();const b=history()[id];if(!b){$('result').textContent='Bill not found in this browser.';return;}lastLookup=b;$('result').innerHTML=billHTML(b)+'<div class="actions"><button id="oldDownload">Download bill</button><button class="secondary" id="oldPrint">Print / PDF</button></div>';$('oldDownload').onclick=()=>download(lastLookup);$('oldPrint').onclick=()=>print(lastLookup);}catch(err){$('result').textContent='Unable to read local bill storage.';}};
related();renderProducts();renderCart();
// Catalog management: local browser storage, not a shared database.
function persistCatalog(next, cats){localStorage.setItem(CKEY,JSON.stringify({products:next,categories:cats}));catalog=next;extraCats=cats;fillCats();related();refresh();dirty();renderCart();renderAdmin();}
function renderAdmin(){const q=$('adminSearch').value.trim().toLowerCase();const rows=catalog.filter(p=>`${p.id} ${p.name} ${p.category} ${p.unit}`.toLowerCase().includes(q));$('adminList').innerHTML=rows.map(p=>`<div class="admin-row"><span><strong>${esc(p.name)}</strong> · ${esc(p.unit)} · ${esc(p.category)} · ${money(p.price)} <small>${esc(p.id)}</small></span><button class="secondary" data-edit="${esc(p.id)}">Edit</button></div>`).join('')||'<p>No products found.</p>';}
function resetForm(){$('productForm').reset();$('editId').value='';$('formTitle').textContent='Add product';$('submitProduct').textContent='Add product';$('cancelEdit').hidden=true;}
$('openAdmin').onclick=()=>{document.querySelector('.menu').open=false;$('admin').hidden=false;renderAdmin();$('admin').scrollIntoView({behavior:'smooth'});};
$('closeAdmin').onclick=()=>{$('admin').hidden=true;};
$('adminSearch').oninput=renderAdmin;
$('categoryForm').onsubmit=e=>{e.preventDefault();const name=$('newCategory').value.trim();if(!name)return;if(categories().some(c=>c.toLowerCase()===name.toLowerCase())){$('adminMsg').textContent='Category already exists.';return;}try{persistCatalog(catalog,[...extraCats,name]);$('categoryForm').reset();$('adminMsg').textContent='Category added.';}catch(e){$('adminMsg').textContent='Could not save. Browser storage may be full or disabled.';}};
$('adminList').onclick=e=>{const id=e.target.dataset.edit;if(!id)return;const p=catalog.find(x=>x.id===id);if(!p)return;$('editId').value=p.id;$('newName').value=p.name;$('newCat').value=p.category;$('newUnit').value=p.unit;$('newPrice').value=p.price;$('formTitle').textContent='Edit product';$('submitProduct').textContent='Save changes';$('cancelEdit').hidden=false;$('productForm').scrollIntoView({behavior:'smooth'});};
$('cancelEdit').onclick=resetForm;
$('productForm').onsubmit=e=>{e.preventDefault();const id=$('editId').value,name=$('newName').value.trim(),category=$('newCat').value,unit=$('newUnit').value.trim(),price=Number($('newPrice').value);if(!name||!unit||!categories().includes(category)||!Number.isFinite(price)||price<0)return;try{const p={id:id||'U'+idgen().slice(4),name,category,unit,price};if(!id&&catalog.some(x=>x.id===p.id))throw Error('Duplicate ID');const next=id?catalog.map(x=>x.id===id?p:x):[...catalog,p];persistCatalog(next,extraCats);resetForm();$('adminMsg').textContent=id?'Product updated.':'Product added.';}catch(e){$('adminMsg').textContent='Could not save product. Check browser storage.';}};
// Quote CSV cells and neutralize spreadsheet formulas in user-entered text.
function csvCell(v){let s=String(v);if(/^[\s]*[=+\-@]/.test(s)||/^[\t\r\n]/.test(s))s="'"+s;return '"'+s.replace(/"/g,'""')+'"';}
$('exportCSV').onclick=()=>{document.querySelector('.menu').open=false;const rows=[['ID','Name','Category','Unit','Price PKR'],...catalog.map(p=>[p.id,p.name,p.category,p.unit,p.price])];const csv='\uFEFF'+rows.map(r=>r.map(csvCell).join(',')).join('\r\n');const url=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}));const a=document.createElement('a');a.href=url;a.download='aha-products.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);};
resetForm();

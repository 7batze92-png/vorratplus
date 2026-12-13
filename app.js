const STORAGE_KEY = 'vorratplus.pwa.items.v1';
const sampleItems = [
  {id:'sample-1',name:'Hafermilch',amount:'1',unit:'Packung',place:'Kühlschrank',category:'Milchprodukte',date:dateAfter(2),low:false},
  {id:'sample-2',name:'Eier',amount:'6',unit:'Stück',place:'Kühlschrank',category:'Milchprodukte',date:dateAfter(8),low:false},
  {id:'sample-3',name:'Tomaten',amount:'3',unit:'Stück',place:'Kühlschrank',category:'Obst & Gemüse',date:dateAfter(1),low:true},
  {id:'sample-4',name:'Pasta',amount:'2',unit:'Packungen',place:'Vorratsschrank',category:'Trockenwaren',date:'',low:false},
  {id:'sample-5',name:'Erbsen',amount:'1',unit:'Beutel',place:'Gefrierfach',category:'Tiefkühl',date:dateAfter(120),low:false}
];
function dateAfter(days){const d=new Date();d.setDate(d.getDate()+days);return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`}
let items;try{const stored=localStorage.getItem(STORAGE_KEY);items=stored===null?sampleItems:JSON.parse(stored)}catch{items=sampleItems}
let activeFilter='all',sortByExpiry=true,installPrompt=null,toastTimer,readerControls=null,scannerBusy=false,zxingPromise=null;
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const itemDialog=$('#itemDialog'),dataDialog=$('#dataDialog');
const icons={'Obst & Gemüse':'🥕','Milchprodukte':'🥛','Fleisch & Fisch':'🐟','Trockenwaren':'🌾','Tiefkühl':'🧊','Getränke':'🫙','Sonstiges':'🛒'};
const expiryInfo=item=>{if(!item.date)return null;const today=new Date();today.setHours(0,0,0,0);const date=new Date(`${item.date}T00:00:00`);const days=Math.round((date-today)/86400000);if(days<0)return{label:'Abgelaufen',state:'expired',days};if(days===0)return{label:'Heute aufbrauchen',state:'soon',days};if(days<=3)return{label:`Noch ${days} Tage`,state:'soon',days};return{label:new Intl.DateTimeFormat('de-DE',{day:'numeric',month:'short'}).format(date),state:'',days}};
const escapeHTML=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function save(){localStorage.setItem(STORAGE_KEY,JSON.stringify(items))}
function notify(message){const el=$('#toast');el.textContent=message;el.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove('show'),2300)}
function render(){const q=$('#searchInput').value.trim().toLocaleLowerCase('de');const soon=items.filter(i=>{const x=expiryInfo(i);return x&&x.days<=3}).length;
 $('#countAll').textContent=items.length;$('#countSoon').textContent=soon;$('#countLow').textContent=items.filter(i=>i.low).length;
 const counts={all:items.length,fridge:items.filter(i=>i.place==='Kühlschrank').length,freezer:items.filter(i=>i.place==='Gefrierfach').length,pantry:items.filter(i=>i.place==='Vorratsschrank').length,low:items.filter(i=>i.low).length};Object.entries(counts).forEach(([k,v])=>{const el=$(`#filter-${k}`);if(el)el.textContent=v});
 let list=items.filter(i=>(activeFilter==='all'||activeFilter==='low'?activeFilter!=='low'||i.low:i.place===activeFilter)&&(!q||`${i.name} ${i.category} ${i.place}`.toLocaleLowerCase('de').includes(q)));
 list.sort((a,b)=>{if(sortByExpiry){const da=expiryInfo(a)?.days??Infinity,db=expiryInfo(b)?.days??Infinity;if(da!==db)return da-db}return a.name.localeCompare(b.name,'de')});
 const host=$('#itemList');if(!list.length){host.innerHTML=`<div class="empty-state"><div class="empty-illustration">${q?'⌕':'🌱'}</div><strong>${q?'Nichts gefunden':'Dein Vorrat wartet.'}</strong><p>${q?'Passe deine Suche an oder wähle einen anderen Filter.':'Füge deinen ersten Artikel hinzu und behalte alles im Blick.'}</p>${q?'':'<button class="primary-button" data-action="add"><span class="plus">+</span> Vorrat hinzufügen</button>'}</div>`;return}
 host.innerHTML=list.map(i=>{const ex=expiryInfo(i);return `<article class="item-card"><div class="item-product"><span class="product-icon">${icons[i.category]||'🛒'}</span><div style="min-width:0"><div class="item-name">${escapeHTML(i.name)}${i.low?'<span class="low-tag">Wird knapp</span>':''}</div><div class="item-category">${escapeHTML(i.category)}${i.barcode?`<span class="barcode-mark"> · EAN ${escapeHTML(i.barcode.slice(-4))}</span>`:''}</div></div></div><div class="item-place">${escapeHTML(i.place)}</div><div class="item-amount">${escapeHTML(i.amount)} ${escapeHTML(i.unit)}</div><div class="expiry ${ex?.state||''}">${ex?`<span class="expiry-dot"></span>${escapeHTML(ex.label)}`:'<span class="expiry-dot"></span>Kein Ablaufdatum'}</div><div class="row-menu"><button aria-label="Aktionen für ${escapeHTML(i.name)}" data-action="menu" data-id="${escapeHTML(i.id)}">···</button><div class="row-menu-pop"><button data-action="edit" data-id="${escapeHTML(i.id)}">Bearbeiten</button><button class="delete" data-action="delete" data-id="${escapeHTML(i.id)}">Entfernen</button></div></div></article>`}).join('')}
function openEditor(item){$('#itemForm').reset();$('#itemId').value=item?.id||'';$('#itemBarcode').value=item?.barcode||'';$('#dialogTitle').textContent=item?'Artikel bearbeiten':'Neuer Artikel';$('#itemName').value=item?.name||'';$('#itemAmount').value=item?.amount||'1';$('#itemUnit').value=item?.unit||'Stück';$('#itemPlace').value=item?.place||'Kühlschrank';$('#itemCategory').value=item?.category||'Sonstiges';$('#itemDate').value=item?.date||'';$('#itemLow').checked=!!item?.low;itemDialog.showModal();setTimeout(()=>$('#itemName').focus(),80)}
$('#itemForm').addEventListener('submit',e=>{e.preventDefault();const id=$('#itemId').value;const value={id:id||crypto.randomUUID(),name:$('#itemName').value.trim(),amount:$('#itemAmount').value.trim()||'1',unit:$('#itemUnit').value,place:$('#itemPlace').value,category:$('#itemCategory').value,date:$('#itemDate').value,low:$('#itemLow').checked,barcode:$('#itemBarcode').value||''};if(id)items=items.map(i=>i.id===id?value:i);else items.unshift(value);save();itemDialog.close();render();notify(id?'Änderungen gespeichert':'Artikel hinzugefügt')});

function loadZXing(){if(window.ZXing)return Promise.resolve(window.ZXing);if(zxingPromise)return zxingPromise;zxingPromise=new Promise((resolve,reject)=>{const script=document.createElement('script');script.src='https://unpkg.com/@zxing/library@0.21.3/umd/index.min.js';script.onload=()=>window.ZXing?resolve(window.ZXing):reject(Error('Scanner-Bibliothek nicht verfügbar'));script.onerror=()=>reject(Error('Scanner-Bibliothek konnte nicht geladen werden'));document.head.append(script)});return zxingPromise}
function stopScanner(){scannerBusy=false;if(readerControls){try{readerControls.stop()}catch{}readerControls=null}const video=$('#scannerVideo');if(video.srcObject){video.srcObject.getTracks().forEach(track=>track.stop());video.srcObject=null}video.pause()}
async function openScanner(){scannerBusy=false;$('#manualBarcode').value='';$('#cameraPlaceholder').hidden=false;$('#cameraPlaceholder').innerHTML='<span>▥</span><strong>Kamera wird vorbereitet …</strong>';$('#scannerStatus').textContent='Richte die Kamera auf den Barcode.';scannerDialog.showModal();if(!window.isSecureContext||!navigator.mediaDevices?.getUserMedia){$('#scannerStatus').textContent='Die Kamera benötigt eine sichere HTTPS-Adresse. Du kannst den Barcode unten eingeben.';$('#cameraPlaceholder').innerHTML='<span>⌁</span><strong>Barcode-Nummer manuell eingeben</strong>';return}try{const ZXing=await loadZXing();if(!scannerDialog.open)return;const reader=new ZXing.BrowserMultiFormatReader();$('#cameraPlaceholder').hidden=true;$('#scannerStatus').textContent='Halte den Barcode ruhig in den Rahmen.';const controls=await reader.decodeFromVideoDevice(undefined,$('#scannerVideo'),(result,error,activeControls)=>{if(activeControls)readerControls=activeControls;if(result&&!scannerBusy){scannerBusy=true;const code=result.getText();stopScanner();scannerDialog.close();lookupBarcode(code)}});if(scannerDialog.open&&!scannerBusy)readerControls=controls;else controls.stop()}catch(error){if(!scannerDialog.open)return;stopScanner();$('#cameraPlaceholder').hidden=false;$('#cameraPlaceholder').innerHTML='<span>▥</span><strong>Kamerazugriff nicht möglich</strong>';$('#scannerStatus').textContent=error?.name==='NotAllowedError'?'Bitte erlaube den Kamerazugriff oder gib die Nummer unten ein.':'Scanner nicht verfügbar. Gib die Barcode-Nummer unten ein.'}}
function guessProduct(product,name){const tags=(product.categories_tags||[]).join(' ').toLowerCase();const words=`${tags} ${name}`.toLowerCase();if(/frozen|ice-cream|tiefkühl|gefror|en:ice/.test(words))return{category:'Tiefkühl',place:'Gefrierfach'};if(/milk|dairy|cheese|yogurt|butter|milch|käse|joghurt|molkerei/.test(words))return{category:'Milchprodukte',place:'Kühlschrank'};if(/meat|fish|sausage|fleisch|fisch|wurst/.test(words))return{category:'Fleisch & Fisch',place:'Kühlschrank'};if(/fruit|vegetable|produce|obst|gemüse|salad|tomato/.test(words))return{category:'Obst & Gemüse',place:'Kühlschrank'};if(/beverage|drink|water|juice|getränk|saft|wasser/.test(words))return{category:'Getränke',place:'Vorratsschrank'};return{category:'Trockenwaren',place:'Vorratsschrank'}}
async function lookupBarcode(rawCode){
 const code=String(rawCode||'').replace(/\D/g,'');
 if(!/^\d{8,14}$/.test(code)){notify('Bitte eine gültige EAN- oder UPC-Nummer eingeben');return}
 notify('Suche Produktdaten …');
 let product=null,lookupFailed=false;
 const fields='product_name,product_name_de,product_name_en,abbreviated_product_name,abbreviated_product_name_de,brands,quantity,categories,categories_tags';
 const urls=[
  `https://world.openfoodfacts.org/api/v3/product/${encodeURIComponent(code)}.json?fields=${fields}&cc=de&lc=de`,
  `https://world.openfoodfacts.org/api/v2/product/${encodeURIComponent(code)}.json?fields=${fields}`
 ];
 for(const url of urls){
  try{
   const controller=new AbortController();const timeout=setTimeout(()=>controller.abort(),8000);
   let response;try{response=await fetch(url,{headers:{Accept:'application/json'},signal:controller.signal})}finally{clearTimeout(timeout)}
   if(response.status===404)continue;
   if(!response.ok)throw Error(`Open Food Facts HTTP ${response.status}`);
   const data=await response.json();
   const candidate=data?.product;
   if(candidate&&typeof candidate==='object'&&(data.status==='success'||data.status==='success_with_warnings'||data.status==='success_with_errors'||data.status===1||data.status==null)){
    product=candidate;
    if((candidate.product_name_de||candidate.product_name||candidate.product_name_en||candidate.abbreviated_product_name||candidate.abbreviated_product_name_de))break;
   }
  }catch{lookupFailed=true}
 }
 const name=(product?.product_name_de||product?.product_name||product?.product_name_en||product?.abbreviated_product_name_de||product?.abbreviated_product_name||'').trim();
 const brand=(product?.brands||'').split(',')[0].trim();
 const displayName=name&&brand&&!name.toLowerCase().includes(brand.toLowerCase())?`${brand} ${name}`:name;
 const guess=guessProduct(product||{},displayName);
 const draft={name:displayName,amount:'1',unit:'Packung',place:guess.place,category:guess.category,barcode:code,date:'',low:false};
 openEditor(draft);
 if(displayName)notify(`„${displayName}“ erkannt – bitte prüfen und speichern`);
 else if(lookupFailed)notify('Produktdaten gerade nicht erreichbar. Name bitte ergänzen');
 else{notify('Produkt noch nicht in der Datenbank. Name bitte ergänzen');setTimeout(()=>$('#itemName').focus(),100)}
}
$('#scanButton').addEventListener('click',openScanner);$('#closeScanner').addEventListener('click',()=>{stopScanner();scannerDialog.close()});scannerDialog.addEventListener('cancel',stopScanner);scannerDialog.addEventListener('close',stopScanner);$('#lookupBarcode').addEventListener('click',()=>{const code=$('#manualBarcode').value;stopScanner();scannerDialog.close();lookupBarcode(code)});$('#manualBarcode').addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();$('#lookupBarcode').click()}});
$('#addButton').addEventListener('click',()=>openEditor());$('#closeDialog').addEventListener('click',()=>itemDialog.close());$('#cancelDialog').addEventListener('click',()=>itemDialog.close());$('#searchInput').addEventListener('input',render);
$('#filters').addEventListener('click',e=>{const b=e.target.closest('[data-filter]');if(!b)return;activeFilter=b.dataset.filter;$$('.filter').forEach(x=>x.classList.toggle('active',x===b));render()});
$('#sortButton').addEventListener('click',()=>{sortByExpiry=!sortByExpiry;$('#sortButton span').textContent=sortByExpiry?'Nach Ablauf':'Nach Name';render()});
$('#itemList').addEventListener('click',e=>{const b=e.target.closest('[data-action]');if(!b)return;const item=items.find(i=>i.id===b.dataset.id);if(b.dataset.action==='add')openEditor();if(b.dataset.action==='menu'){const menu=b.closest('.row-menu');$$('.row-menu').forEach(x=>{if(x!==menu)x.classList.remove('open')});menu.classList.toggle('open')}if(b.dataset.action==='edit'&&item){$$('.row-menu').forEach(x=>x.classList.remove('open'));openEditor(item)}if(b.dataset.action==='delete'&&item){items=items.filter(i=>i.id!==item.id);save();render();notify('Artikel entfernt')}});
document.addEventListener('click',e=>{if(!e.target.closest('.row-menu'))$$('.row-menu').forEach(x=>x.classList.remove('open'))});
$('#dataButton').addEventListener('click',()=>dataDialog.showModal());$('#manageButton').addEventListener('click',()=>dataDialog.showModal());$('#closeData').addEventListener('click',()=>dataDialog.close());
$('#exportButton').addEventListener('click',()=>{const blob=new Blob([JSON.stringify({version:1,items},null,2)],{type:'application/json'});const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=`vorratplus-${dateAfter(0)}.json`;a.click();URL.revokeObjectURL(a.href);notify('Sicherung heruntergeladen')});
$('#importInput').addEventListener('change',async e=>{try{const data=JSON.parse(await e.target.files[0].text());const incoming=Array.isArray(data)?data:data.items;if(!Array.isArray(incoming)||incoming.some(i=>!i.name||!i.place))throw Error();items=incoming;save();render();dataDialog.close();notify('Vorräte importiert')}catch{notify('Datei konnte nicht gelesen werden')}e.target.value=''});
$('#resetButton').addEventListener('click',()=>{if(confirm('Alle gespeicherten Vorräte auf diesem Gerät löschen?')){items=[];save();render();dataDialog.close();notify('Alle Vorräte gelöscht')}});
document.addEventListener('keydown',e=>{if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='k'){e.preventDefault();$('#searchInput').focus()}if(e.key==='Escape')$$('.row-menu').forEach(x=>x.classList.remove('open'))});
const welcome=new Intl.DateTimeFormat('de-DE',{weekday:'long',day:'numeric',month:'long'}).format(new Date());$('#todayLabel').textContent=welcome.toLocaleUpperCase('de');
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();installPrompt=e;$('#installButton').hidden=false});$('#installButton').addEventListener('click',async()=>{if(!installPrompt){notify('Über das Teilen-Menü „Zum Home-Bildschirm“ wählen');return}installPrompt.prompt();await installPrompt.userChoice;installPrompt=null;$('#installButton').hidden=true});window.addEventListener('appinstalled',()=>notify('VorratPlus ist installiert'));
if('serviceWorker'in navigator)window.addEventListener('load',()=>navigator.serviceWorker.register('./sw.js').catch(()=>{}));
render();

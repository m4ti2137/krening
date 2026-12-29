'use strict';
// ---------- Kalorie i makro ----------
const foodDefaults = () => ({meals:[], favorites:[], macro:{p:'',f:'',c:''}, draft:null});
// Przybliżone wartości na 100 g: nazwa, kcal, białko, tłuszcz, węglowodany
const PRODUCTS = [['Pierś z kurczaka (surowa)',110,23,1.5,0],['Udko z kurczaka bez skóry',120,20,4,0],['Wołowina mielona',230,19,17,0],['Schab',160,21,8,0],['Szynka',110,18,4,1],
['Łosoś',208,20,13,0],['Tuńczyk w sosie własnym',110,26,1,0],['Jajko (1 szt. ≈ 55 g)',143,13,10,1],['Twaróg półtłusty',133,19,4.5,3.5],['Skyr naturalny',64,12,0,4],
['Jogurt naturalny',60,4,2,6],['Mleko 2%',50,3.4,2,4.9],['Ser żółty',350,25,27,1],['Masło',740,0.7,82,0.7],['Oliwa',884,0,100,0],
['Chleb żytni',220,6,1.5,45],['Chleb pszenny',260,8,3,50],['Bułka',290,9,3,57],['Płatki owsiane (suche)',370,13,7,60],['Ryż biały (suchy)',350,7,0.7,79],
['Ryż ugotowany',130,2.7,0.3,28],['Makaron (suchy)',355,12,1.5,72],['Makaron ugotowany',150,5,1,30],['Kasza gryczana (sucha)',340,13,3,70],['Ziemniaki gotowane',80,2,0.1,18],
['Banan',95,1,0.3,22],['Jabłko',52,0.3,0.2,14],['Pomidor',18,0.9,0.2,3.9],['Ogórek',13,0.7,0.1,2.5],['Brokuł',34,2.8,0.4,7],
['Marchew',41,0.9,0.2,10],['Orzechy włoskie',654,15,65,14],['Masło orzechowe',590,25,50,20],['Czekolada mleczna',535,7,30,59],['Cukier',400,0,0,100],['Odżywka białkowa (proszek)',390,75,6,8]];
const MK = ['k','p','f','c'];
const sumItems = items => items.reduce((t,i) => { MK.forEach(m => t[m] += (num(i.per[m])||0)*(num(i.grams)||0)/100); return t; }, {k:0,p:0,f:0,c:0});
const r0 = v => Math.round(v);
const macroLine = t => `${r0(t.k)} kcal · B ${r0(t.p)} · T ${r0(t.f)} · W ${r0(t.c)}`;
const mealsOn = d => S.food.meals.filter(m => m.date===d);
const dayTotals = d => sumItems(mealsOn(d).flatMap(m => m.items));
function targets(){
  const k = kcalTarget(), w = entriesOf('weight').at(-1)?.value, o = S.food.macro;
  const p = num(o.p) ?? (w ? r0(1.8*w) : k ? r0(k*.25/4) : null);
  const f = num(o.f) ?? (k ? r0(k*.25/9) : null);
  const c = num(o.c) ?? (k ? Math.max(0, r0((k - p*4 - f*9)/4)) : null);
  return {k,p,f,c};
}
const bar = (v,max) => `<div class="bar"><div style="width:${max?Math.min(100,v/max*100):0}%" class="${max&&v>max*1.05?'over':''}"></div></div>`;
function summary(date){
  const t = dayTotals(date), g = targets();
  return `<div class="card"><div class="muted">${g.k ? (t.k>g.k?'Ponad cel':'Pozostało') : 'Zjedzone'}</div>
    <div class="huge">${g.k ? r0(Math.abs(g.k-t.k)) : r0(t.k)} kcal</div>${bar(t.k,g.k)}<div class="muted">Zjedzone ${r0(t.k)}${g.k?' z '+g.k+' kcal':''}</div></div>
    <div class="tiles three">${[['p','Białko'],['f','Tłuszcze'],['c','Węgle']].map(([m,n]) => `<div class="card"><div class="muted">${n}</div><b>${r0(t[m])} g</b>${bar(t[m],g[m])}<div class="muted small">${g[m]!=null?'z '+g[m]+' g':''}</div></div>`).join('')}</div>`;
}
let foodDate = today();
const hourName = () => { const h = new Date().getHours(); return h<11?'Śniadanie':h<16?'Obiad':h<19?'Przekąska':'Kolacja'; };
const newDraft = date => ({id:null, date, name:hourName(), items:[], fav:false});
const copyItems = items => JSON.parse(JSON.stringify(items));
const addItem = (name, per, grams=100, open=false) => { S.food.draft ||= newDraft(foodDate); S.food.draft.items.push({name, per, grams, open}); save(); };
const recentMeals = () => { const seen = new Set(); return [...S.food.meals].reverse().filter(m => { const key = m.items.map(i=>i.name+i.grams).join('|'); if (seen.has(key)) return false; seen.add(key); return true; }).slice(0,6); };
const totalsHtml = () => { const t = sumItems(S.food.draft.items); return `<div class="huge">${r0(t.k)} kcal</div><div>Białko <b>${r0(t.p)} g</b> · Tłuszcze <b>${r0(t.f)} g</b> · Węgle <b>${r0(t.c)} g</b></div>`; };

Object.assign(VIEWS, {
food(){
  const d = foodDate, list = mealsOn(d), draft = S.food.draft;
  return `<h1>Kalorie</h1><div class="row"><button class="sq" data-a="dayShift" data-n="-1" aria-label="Poprzedni dzień">‹</button><b class="grow center">${d===today()?'Dziś':day(dayTime(d))}</b><button class="sq" data-a="dayShift" data-n="1" aria-label="Następny dzień" ${d>=today()?'disabled':''}>›</button></div><p></p>` +
  summary(d) + `<button class="primary big" data-a="newMeal">＋ Dodaj posiłek</button>` +
  (draft?.items.length ? `<button class="big" data-a="go" data-p="meal">Dokończ: ${esc(draft.name)}</button>` : '') +
  (S.food.favorites.length ? `<h2>Ulubione (dotknij, aby dodać)</h2><div class="tiles">${S.food.favorites.map(f=>`<button class="tile" data-a="quickFav" data-id="${f.id}"><i>⭐</i>${esc(f.name)}<span class="muted small">${r0(sumItems(f.items).k)} kcal</span></button>`).join('')}</div>` : '') +
  `<h2>Posiłki</h2>` + (list.length ? list.map(m=>`<div class="card row"><div class="grow"><h3>${esc(m.name)}</h3><div class="muted">${esc(m.items.map(i=>i.name).join(', '))}</div><div class="small">${macroLine(sumItems(m.items))}</div></div>
    <button class="plain" data-a="editMeal" data-id="${m.id}">Edytuj</button><button class="sq danger" data-a="delMeal" data-id="${m.id}" aria-label="Usuń posiłek">✕</button></div>`).join('') : '<div class="card muted">Nic jeszcze nie dodano.</div>') +
  `<button class="plain" data-a="go" data-p="goals">🎯 Zmień cel kalorii i makro</button>`;
},
goals(){
  const g = targets(), m = S.food.macro, auto = energy();
  const f = (id,label,val,ph) => `<label for="${id}">${label}</label><input id="${id}" inputmode="numeric" data-goal="${id}" value="${esc(val)}" placeholder="${ph??''}">`;
  return head('Cel') + `<p class="muted">Puste pole oznacza, że aplikacja liczy sama (szare liczby).</p>` +
  f('k','Kalorie (kcal)',S.body.profile.manual,auto?.target) + f('p','Białko (g)',m.p,g.p) + f('f','Tłuszcze (g)',m.f,g.f) + f('c','Węglowodany (g)',m.c,g.c) +
  `<p></p><button class="primary big" data-a="go" data-p="home">Gotowe</button><button class="plain" data-a="openProfile">Licz z mojego profilu ›</button>`;
},
meal(){
  const d = S.food.draft; if (!d) return VIEWS.food();
  return `<button class="plain" data-a="go" data-p="home">‹ Wróć</button><h1>${d.id?'Edycja posiłku':'Nowy posiłek'}</h1>
  <input data-meal="name" aria-label="Nazwa posiłku" value="${esc(d.name)}"><h2>Dodaj produkt</h2>
  <div class="tiles three"><button class="tile" data-a="go" data-p="products"><i>🔎</i>Z listy</button><button class="tile" data-a="scan"><i>▮▯▮</i>Kod kreskowy</button><button class="tile" data-a="manualItem"><i>✏️</i>Ręcznie</button></div>` +
  d.items.map((it,i) => `<div class="card"><div class="row"><h3 class="grow" id="in${i}">${esc(it.name)||'Nowy produkt'}</h3><button class="sq danger" data-a="delFood" data-i="${i}" aria-label="Usuń produkt">✕</button></div>
    <div class="row"><input inputmode="decimal" data-mi="${i}" data-mf="grams" aria-label="Gramy" value="${esc(dec(it.grams))}" style="max-width:120px"><span>g</span><span class="grow muted small" id="it${i}">${macroLine(sumItems([it]))}</span></div>
    <details data-i="${i}" ${it.open?'open':''}><summary>Popraw nazwę i wartości na 100 g</summary><label>Nazwa</label><input data-mi="${i}" data-mf="name" aria-label="Nazwa produktu" value="${esc(it.name)}">
    <div class="row">${[['k','kcal'],['p','Białko'],['f','Tłuszcz'],['c','Węgle']].map(([m,n])=>`<div class="grow"><label>${n}</label><input inputmode="decimal" data-mi="${i}" data-mf="${m}" aria-label="${n} na 100 g" value="${it.per[m]===''?'':esc(dec(it.per[m]))}"></div>`).join('')}</div></details></div>`).join('') +
  (d.items.length ? `<div class="card" id="totals">${totalsHtml()}</div><label class="check"><input type="checkbox" data-meal="fav" ${d.fav?'checked':''}>Dodaj do ulubionych</label><p></p><button class="primary big" data-a="saveMeal">Zapisz posiłek</button>`
   : (S.food.favorites.length ? `<h2>Ulubione</h2><div class="list">${S.food.favorites.map(f=>`<div class="row"><button class="grow" data-a="useMeal" data-id="${f.id}">⭐ ${esc(f.name)} <span class="muted">${r0(sumItems(f.items).k)} kcal</span></button><button class="sq danger" data-a="delFav" data-id="${f.id}" aria-label="Usuń z ulubionych">✕</button></div>`).join('')}</div>` : '') +
     (recentMeals().length ? `<h2>Ostatnie</h2><div class="list">${recentMeals().map(m=>`<button data-a="useMeal" data-id="${m.id}">${esc(m.items.map(i=>i.name).join(', '))} <span class="muted">${r0(sumItems(m.items).k)} kcal</span></button>`).join('')}</div>` : ''));
},
products(){
  return head('Produkty','meal') + `<input type="search" id="q" placeholder="Szukaj, np. ryż" aria-label="Szukaj produktu"><p class="muted small">Wartości przybliżone, na 100 g.</p><div class="list">` +
  PRODUCTS.map((p,i)=>`<button data-a="pickProduct" data-n="${i}">${p[0]} <span class="muted">${p[1]} kcal</span></button>`).join('') + '</div>';
},
scan(){
  return head('Kod kreskowy','meal') + `<div class="card"><video id="video" playsinline muted></video><p id="scanMsg" class="muted">Skieruj aparat na kod.</p></div>
  <label for="code">Albo wpisz cyfry spod kodu</label><div class="row"><input id="code" inputmode="numeric"><button class="primary" data-a="lookup">Szukaj</button></div>`;
}
});

// ---------- Skaner i Open Food Facts ----------
let scanner = null, scanRun = 0;
function stopScan(){ scanRun++; scanner?.stop(); scanner = null; }
const scanMsg = t => { const el = $('#scanMsg'); if (el) el.textContent = t; };
async function startScan(){
  const run = scanRun;
  try {
    if (!window.ZXingBrowser) await new Promise((ok,no) => { const s = document.createElement('script'); s.src='zxing.min.js'; s.onload=ok; s.onerror=no; document.head.append(s); });
    if (run !== scanRun) return;
    let found = false;
    const c = await new ZXingBrowser.BrowserMultiFormatReader().decodeFromConstraints({video:{facingMode:'environment'}}, $('#video'), res => {
      if (res && !found && run === scanRun) { found = true; lookup(res.getText()); } });
    if (run !== scanRun) c.stop(); else scanner = c;
  } catch { if (run === scanRun) scanMsg('Nie mogę włączyć aparatu. Wpisz cyfry poniżej.'); }
}
async function lookup(code){
  code = String(code).replace(/\D/g,''); if (!code) return;
  const run = scanRun; scanMsg('Szukam produktu ' + code + '…');
  try {
    const r = await fetch(`https://world.openfoodfacts.org/api/v2/product/${code}.json?fields=product_name,product_name_pl,brands,nutriments,serving_quantity`);
    if (!r.ok && r.status !== 404) throw 0;
    const d = await r.json(); if (run !== scanRun || page.p !== 'scan') return;
    if (!d.product) return scanMsg('Nie ma tego produktu w bazie. Wróć i wpisz go ręcznie.');
    const x = d.product, n = x.nutriments || {}, v = k => num(n[k]) ?? '';
    const per = {k: v('energy-kcal_100g') !== '' ? v('energy-kcal_100g') : (num(n.energy_100g) != null ? r0(n.energy_100g/4.184) : ''), p:v('proteins_100g'), f:v('fat_100g'), c:v('carbohydrates_100g')};
    const incomplete = MK.some(m => per[m]==='');
    addItem([x.product_name_pl || x.product_name || 'Produkt '+code, x.brands].filter(Boolean).join(', '), per, num(x.serving_quantity) || 100, incomplete);
    go('meal'); if (incomplete) alert('W bazie brakuje części wartości. Uzupełnij je z opakowania.');
  } catch { if (run === scanRun) scanMsg('Nie udało się połączyć z bazą. Sprawdź internet i spróbuj ponownie.'); }
}

Object.assign(ACT, {
  dayShift: d => { const x = new Date(dayTime(foodDate)); x.setDate(x.getDate()+Number(d.n)); const n = x.toLocaleDateString('sv-SE'); if (n<=today()) foodDate = n; render(); },
  newMeal: () => { if (!S.food.draft?.items.length || S.food.draft.id) S.food.draft = newDraft(foodDate); else S.food.draft.date = foodDate; save(); go('meal'); },
  editMeal: d => { const m = S.food.meals.find(x=>x.id===d.id); S.food.draft = {id:m.id, date:m.date, name:m.name, items:copyItems(m.items), fav:false}; save(); go('meal'); },
  delMeal: d => { if (confirm('Usunąć ten posiłek?')) { S.food.meals = S.food.meals.filter(m=>m.id!==d.id); save(); render(); } },
  openProfile: () => { tab = 'body'; go('profile'); },
  pickProduct: d => { const [name,k,p,f,c] = PRODUCTS[d.n]; addItem(name, {k,p,f,c}); go('meal'); },
  manualItem: () => { addItem('', {k:'',p:'',f:'',c:''}, 100, true); render(); },
  delFood: d => { S.food.draft.items.splice(+d.i,1); save(); render(); },
  scan: () => { go('scan'); startScan(); },
  lookup: () => lookup($('#code').value),
  useMeal: d => { const m = [...S.food.favorites, ...S.food.meals].find(x=>x.id===d.id); S.food.draft.items = copyItems(m.items); S.food.draft.name = m.name; save(); render(); },
  quickFav: d => { const f = S.food.favorites.find(x=>x.id===d.id); S.food.meals.push({id:uid(), date:foodDate, name:f.name, items:copyItems(f.items)}); save(); render(); },
  delFav: d => { if (confirm('Usunąć z ulubionych?')) { S.food.favorites = S.food.favorites.filter(f=>f.id!==d.id); save(); render(); } },
  saveMeal: () => { const d = S.food.draft, items = d.items.map(({name,per,grams}) => ({name:name.trim()||'Produkt', per, grams:num(grams)||0}));
    if (items.some(i => !i.grams)) return alert('Podaj gramy każdego produktu.');
    if (items.some(i => num(i.per.k)===null) && !confirm('Któryś produkt nie ma kalorii. Zapisać mimo to?')) return;
    const meal = {id:d.id || uid(), date:d.date, name:d.name.trim()||'Posiłek', items};
    const i = S.food.meals.findIndex(m=>m.id===meal.id); if (i<0) S.food.meals.push(meal); else S.food.meals[i] = meal;
    if (d.fav) S.food.favorites.push({id:uid(), name:meal.name+': '+items.map(x=>x.name).join(', ').slice(0,40), items:copyItems(items)});
    foodDate = d.date; S.food.draft = null; save(); go('home'); }
});

document.addEventListener('input', e => { const t = e.target, d = t.dataset;
  if (t.id==='q') { const q = t.value.toLowerCase(); document.querySelectorAll('[data-a=pickProduct]').forEach(b => b.hidden = !PRODUCTS[b.dataset.n][0].toLowerCase().includes(q)); }
  else if (d.goal) { if (d.goal==='k') S.body.profile.manual = t.value; else S.food.macro[d.goal] = t.value; save(); }
  else if (d.meal==='name') { S.food.draft.name = t.value; save(); }
  else if (d.meal==='fav') { S.food.draft.fav = t.checked; save(); }
  else if (d.mf) { const i = +d.mi, it = S.food.draft.items[i];
    if (d.mf==='name') { it.name = t.value; $('#in'+i).textContent = t.value || 'Nowy produkt'; }
    else if (d.mf==='grams') it.grams = num(t.value) ?? ''; else it.per[d.mf] = num(t.value) ?? '';
    save(); $('#it'+i).textContent = macroLine(sumItems([it])); $('#totals').innerHTML = totalsHtml(); }
});
document.addEventListener('toggle', e => { const i = e.target.dataset?.i; if (e.target.tagName==='DETAILS' && S.food.draft?.items[i]) S.food.draft.items[i].open = e.target.open; }, true);
document.addEventListener('visibilitychange', () => { if (document.hidden && page.p==='scan') go('meal'); });

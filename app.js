'use strict';
// ---------- Dane (IndexedDB, wszystko tylko w telefonie) ----------
const PARAMS = {reps:['Powtórzenia',''], weight:['Ciężar','kg'], time:['Czas','min:s'], distance:['Dystans','km']};
const PARTS = ['Klatka','Plecy','Nogi','Barki','Ramiona','Brzuch','Całe ciało','Kardio','Inne'];
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2,7);
const ex = (id,name,part,params,rest) => ({id,name,part,note:'',params,custom:[],sets:params.includes('distance')?1:3,rest});
const defaults = () => ({version:1, exercises:[
  ex('e1','Przysiad ze sztangą','Nogi',['reps','weight'],120), ex('e2','Wyciskanie leżąc','Klatka',['reps','weight'],120),
  ex('e3','Martwy ciąg','Plecy',['reps','weight'],150), ex('e4','Podciąganie','Plecy',['reps'],90),
  ex('e5','Wyciskanie nad głowę','Barki',['reps','weight'],90), ex('e6','Uginanie ramion','Ramiona',['reps','weight'],60),
  ex('e7','Bieganie','Kardio',['time','distance'],0), ex('e8','Rower','Kardio',['time','distance'],0)
], plans:[], workouts:[], active:null, rest:null});
let db, S;
const idb = () => new Promise((ok,no) => { const r = indexedDB.open('forma',1);
  r.onupgradeneeded = () => r.result.createObjectStore('kv'); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
const load = () => new Promise((ok,no) => { const r = db.transaction('kv').objectStore('kv').get('state'); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
function save(){ const t = db.transaction('kv','readwrite'); t.objectStore('kv').put(S,'state');
  t.onerror = t.onabort = () => alert('Nie udało się zapisać danych. Zrób eksport w Ustawieniach.'); }

// ---------- Pomocnicze ----------
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const exById = id => S.exercises.find(e => e.id === id);
const num = v => { const n = parseFloat(String(v).replace(',','.')); return isFinite(n) && n >= 0 ? n : null; };
const secs = v => { const s = String(v).trim(); if (!s) return null;
  if (s.includes(':')) { const [m,x] = s.split(':'); return (num(m)||0)*60 + (num(x)||0); }
  const n = num(s); return n === null ? null : Math.round(n*60); };
const mmss = s => Math.floor(s/60) + ':' + String(Math.round(s%60)).padStart(2,'0');
const show = (k,v) => v === '' || v == null ? '' : k === 'time' ? mmss(v) : String(v).replace('.',',');
const day = t => new Date(t).toLocaleDateString('pl-PL',{weekday:'short',day:'numeric',month:'long',year:'numeric'});
const fields = e => [...e.params.map(k => ({k, label:PARAMS[k][0], unit:PARAMS[k][1]})), ...e.custom.map(c => ({k:c.id, label:c.name, unit:c.unit}))];
const lastOf = exId => { for (let i = S.workouts.length-1; i >= 0; i--) { const it = S.workouts[i].items.find(x => x.exId === exId); if (it) return {when:S.workouts[i].start, sets:it.sets}; } return null; };
const setText = (e,s) => fields(e).filter(f => s.v[f.k] != null).map(f => show(f.k,s.v[f.k]) + (f.k==='reps'?' powt.':f.k==='time'?'':' '+f.unit)).join(' × ') || '—';

// ---------- Nawigacja ----------
let tab = 'train', page = {p:'home'};
const TABS = [['today','🏠','Dziś'],['train','🏋️','Trening'],['food','🍎','Kalorie'],['body','📏','Ciało']];
const go = (p, extra={}) => { page = {p, ...extra}; render(); scrollTo(0,0); };
const head = (title, back='home') => `<button class="plain" data-a="go" data-p="${back}">‹ Wróć</button><h1>${esc(title)}</h1>`;

function render(){
  $('#tabs').innerHTML = TABS.map(([k,i,n]) => `<button data-a="tab" data-p="${k}" class="${tab===k?'on':''}"><i>${i}</i>${n}</button>`).join('');
  if (tab !== 'train') { $('#view').innerHTML = `<h1>${TABS.find(t=>t[0]===tab)[2]}</h1><div class="card">Ta zakładka powstanie w następnym etapie.</div>`; return; }
  $('#view').innerHTML = (VIEWS[page.p] || VIEWS.home)();
}

const VIEWS = {
home(){
  const a = S.active;
  return `<h1>Trening</h1>` +
  (a ? `<button class="primary big" data-a="go" data-p="workout">▶ Wróć do treningu: ${esc(a.name)}</button>` :
    S.plans.map(p => `<div class="card row"><div class="grow"><h3>${esc(p.name)}</h3><div class="muted">${p.items.map(i=>esc(exById(i.exId)?.name)).join(', ')||'brak ćwiczeń'}</div></div>
      <button class="plain" data-a="editPlan" data-id="${p.id}">Edytuj</button><button class="primary" data-a="start" data-id="${p.id}">Start</button></div>`).join('') +
    (S.plans.length ? '' : `<div class="card muted">Nie masz jeszcze planów. Dodaj pierwszy albo zacznij pusty trening.</div>`) +
    `<button class="${S.plans.length?'':'primary '}big" data-a="newPlan">＋ Nowy plan</button><button class="big" data-a="start">Pusty trening</button>`) +
  `<div class="row"><button class="grow" data-a="go" data-p="exercises" style="background:var(--card)">Ćwiczenia</button><button class="grow" data-a="go" data-p="history" style="background:var(--card)">Historia</button></div>
   <button class="plain" data-a="go" data-p="settings">⚙︎ Ustawienia i kopia danych</button>`;
},
workout(){
  const a = S.active; if (!a) return VIEWS.home();
  return head(a.name) + a.items.map((it,i) => { const e = exById(it.exId), last = lastOf(it.exId);
    return `<div class="card"><h3>${esc(e.name)}</h3>${e.note?`<div class="muted">${esc(e.note)}</div>`:''}
    <div class="muted">${last ? 'Ostatnio: ' + last.sets.map(s=>esc(setText(e,s))).join(' · ') : 'Pierwszy raz'}</div>` +
    it.sets.map((s,j) => `<div class="set"><div class="n">${j+1}</div>${fields(e).map(f => `<div class="f"><span>${esc(f.label)}${f.unit?' ('+esc(f.unit)+')':''}</span>
      <input inputmode="${f.k==='time'?'numbers-and-punctuation':'decimal'}" ${f.k==='time'?'type="text"':''} aria-label="${esc(f.label)}, seria ${j+1}" data-i="${i}" data-j="${j}" data-k="${f.k}" value="${esc(show(f.k,s.v[f.k]))}"></div>`).join('')}
      <button class="${s.done?'done':''}" data-a="done" data-i="${i}" data-j="${j}" aria-label="Odhacz serię ${j+1}">✓</button></div>`).join('') +
    `<div class="row" style="margin-top:8px"><button class="plain grow" data-a="addSet" data-i="${i}">＋ seria</button><button class="plain grow" data-a="delSet" data-i="${i}">− seria</button></div></div>`; }).join('') +
  `<button class="big" data-a="go" data-p="pick">＋ Dodaj ćwiczenie</button><button class="primary big" data-a="finish">Zakończ i zapisz</button><button class="plain danger" data-a="cancel">Porzuć trening</button>`;
},
pick(){
  const back = page.plan ? 'plan' : 'workout';
  return `<button class="plain" data-a="${page.plan?'editPlan':'go'}" data-id="${page.plan||''}" data-p="${back}">‹ Wróć</button><h1>Wybierz ćwiczenie</h1><div class="list">` +
    S.exercises.filter(e=>!e.hidden).map(e => `<button data-a="picked" data-id="${e.id}">${esc(e.name)} <span class="muted">${esc(e.part)}</span></button>`).join('') +
    `</div><button class="big" data-a="newEx">＋ Nowe ćwiczenie</button>`;
},
plan(){
  const p = S.plans.find(x => x.id === page.id); if (!p) return VIEWS.home();
  return head('Plan') + `<label for="pn">Nazwa planu</label><input id="pn" data-plan="name" value="${esc(p.name)}"><h2>Ćwiczenia</h2>` +
  p.items.map((it,i) => `<div class="card"><div class="row"><h3 class="grow">${esc(exById(it.exId)?.name)}</h3>
    <button class="sq" data-a="up" data-i="${i}" aria-label="Przesuń wyżej">↑</button><button class="sq danger" data-a="delItem" data-i="${i}" aria-label="Usuń z planu">✕</button></div>
    <div class="row"><div class="grow"><label>Serie</label><input inputmode="numeric" data-plan="sets" data-i="${i}" value="${it.sets}"></div>
    <div class="grow"><label>Przerwa (sekundy)</label><input inputmode="numeric" data-plan="rest" data-i="${i}" value="${it.rest}"></div></div></div>`).join('') +
  `<button class="big" data-a="pickForPlan">＋ Dodaj ćwiczenie</button><button class="primary big" data-a="go" data-p="home">Gotowe</button><button class="plain danger" data-a="delPlan">Usuń plan</button>`;
},
exercises(){
  return head('Ćwiczenia') + `<button class="primary big" data-a="newEx">＋ Nowe ćwiczenie</button><div class="list">` +
    S.exercises.filter(e=>!e.hidden).map(e => `<button data-a="exercise" data-id="${e.id}">${esc(e.name)} <span class="muted">${esc(e.part)}</span></button>`).join('') + `</div>`;
},
exercise(){
  const e = exById(page.id), fs = fields(e);
  const metrics = fs.map(f => ({id:f.k, name:f.k==='weight'?'Największy ciężar (kg)':f.k==='reps'?'Suma powtórzeń':f.label+(f.unit?' ('+f.unit+')':'')}));
  if (e.params.includes('weight') && e.params.includes('reps')) metrics.push({id:'volume', name:'Objętość: ciężar × powtórzenia (kg)'});
  const m = metrics.some(x=>x.id===page.m) ? page.m : (e.params.includes('weight') ? 'weight' : metrics[0]?.id);
  const pts = [];
  for (const w of S.workouts) { const sets = w.items.filter(i=>i.exId===e.id).flatMap(i=>i.sets); if (!sets.length) continue;
    const vals = sets.map(s => m==='volume' ? (s.v.weight!=null&&s.v.reps!=null ? s.v.weight*s.v.reps : null) : s.v[m]).filter(v=>v!=null); if (!vals.length) continue;
    const sum = ['reps','volume','time','distance'].includes(m);
    pts.push({t:w.start, y: sum ? Math.round(vals.reduce((a,b)=>a+b,0)*100)/100 : Math.max(...vals)}); }
  return head(e.name,'exercises') + `<div class="card"><div class="muted">${esc(e.part)}</div>${e.note?`<div>${esc(e.note)}</div>`:''}<button class="plain" data-a="editEx" data-id="${e.id}">Edytuj ćwiczenie</button></div>
  <h2>Postęp</h2>` + (pts.length ? `<select data-metric aria-label="Co pokazać na wykresie">${metrics.map(x=>`<option value="${x.id}" ${x.id===m?'selected':''}>${esc(x.name)}</option>`).join('')}</select>
  <div class="card" style="margin-top:8px">${chart(pts,m)}</div>` + [...pts].reverse().map(p=>`<div class="row card"><span class="grow">${day(p.t)}</span><b>${show(m,p.y)}</b></div>`).join('')
  : `<div class="card muted">Wykres pojawi się po pierwszym zapisanym treningu z tym ćwiczeniem.</div>`);
},
edit(){
  const d = page.draft;
  return `<button class="plain" data-a="cancelEx">‹ Anuluj</button><h1>${d.isNew?'Nowe ćwiczenie':'Edycja ćwiczenia'}</h1>
  <label for="en">Nazwa</label><input id="en" data-d="name" value="${esc(d.name)}">
  <label for="ep">Partia ciała</label><select id="ep" data-d="part">${PARTS.map(p=>`<option ${p===d.part?'selected':''}>${p}</option>`).join('')}</select>
  <label for="eo">Notatka</label><textarea id="eo" data-d="note">${esc(d.note)}</textarea>
  <h2>Co mierzysz?</h2><div class="card">${Object.entries(PARAMS).map(([k,[n]]) => `<label class="check"><input type="checkbox" data-param="${k}" ${d.params.includes(k)?'checked':''}>${n}</label>`).join('')}</div>
  <div class="row"><div class="grow"><label>Liczba serii</label><input inputmode="numeric" data-d="sets" value="${d.sets}"></div><div class="grow"><label>Przerwa (sekundy, 0 = brak)</label><input inputmode="numeric" data-d="rest" value="${d.rest}"></div></div>
  <h2>Własne parametry</h2>${d.custom.map((c,i)=>`<div class="row card"><span class="grow">${esc(c.name)} <span class="muted">${esc(c.unit)}</span></span><button class="sq danger" data-a="delCustom" data-i="${i}" aria-label="Usuń parametr">✕</button></div>`).join('')}
  <div class="row"><input id="cn" placeholder="Nazwa, np. Tętno" aria-label="Nazwa parametru"><input id="cu" placeholder="Jednostka" aria-label="Jednostka" style="max-width:110px"><button class="sq" data-a="addCustom" aria-label="Dodaj parametr">＋</button></div>
  <p></p><button class="primary big" data-a="saveEx">Zapisz</button>` + (d.isNew?'':`<button class="plain danger" data-a="delEx">Usuń ćwiczenie</button>`);
},
history(){
  return head('Historia') + (S.workouts.length ? '<div class="list">' + [...S.workouts].reverse().map(w => `<button data-a="workoutView" data-id="${w.id}"><b>${esc(w.name)}</b><br><span class="muted">${day(w.start)} · ${w.items.length} ćw. · ${Math.max(1,Math.round((w.end-w.start)/60000))} min</span></button>`).join('') + '</div>' : '<div class="card muted">Jeszcze nie ma zapisanych treningów.</div>');
},
past(){
  const w = S.workouts.find(x=>x.id===page.id);
  return head(w.name,'history') + `<p class="muted">${day(w.start)}</p>` + w.items.map(it => { const e = exById(it.exId);
    return `<div class="card"><h3>${esc(e.name)}</h3>${it.sets.map((s,j)=>`<div>${j+1}. ${esc(setText(e,s))}</div>`).join('')}<button class="plain" data-a="exercise" data-id="${e.id}">Pokaż wykres</button></div>`; }).join('') +
    `<button class="plain danger" data-a="delWorkout">Usuń ten trening</button>`;
},
settings(){
  return head('Ustawienia') + `<div class="card">Dane są zapisane tylko w tym telefonie. Co jakiś czas zapisz kopię do pliku.</div>
  <button class="primary big" data-a="export">Eksportuj dane do pliku</button><button class="big" data-a="import">Wczytaj dane z pliku</button>`;
}
};

// ---------- Wykres ----------
function chart(pts, m){
  const W=340,H=190,L=44,R=14,T=22,B=26;
  const ys = pts.map(p=>p.y); let lo=Math.min(...ys), hi=Math.max(...ys);
  if (lo===hi) { lo=Math.max(0,lo-1); hi=hi+1; } else { const pad=(hi-lo)*.1; lo=Math.max(0,lo-pad); hi+=pad; }
  const t0=pts[0].t, t1=pts[pts.length-1].t;
  const x = t => t1===t0 ? (L+W-R)/2 : L+(t-t0)/(t1-t0)*(W-L-R), y = v => T+(1-(v-lo)/(hi-lo))*(H-T-B);
  const fmt = v => m==='time' ? mmss(v) : String(Math.round(v*10)/10).replace('.',',');
  const short = t => new Date(t).toLocaleDateString('pl-PL',{day:'numeric',month:'short'});
  const last = pts[pts.length-1];
  return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Wykres postępu">` +
   [lo,(lo+hi)/2,hi].map(v=>`<line x1="${L}" x2="${W-R}" y1="${y(v)}" y2="${y(v)}" stroke="var(--line)"/><text x="${L-6}" y="${y(v)+4}" font-size="11" text-anchor="end" fill="var(--muted)">${fmt(v)}</text>`).join('') +
   `<text x="${L}" y="${H-6}" font-size="11" fill="var(--muted)">${short(t0)}</text>${t1!==t0?`<text x="${W-R}" y="${H-6}" font-size="11" text-anchor="end" fill="var(--muted)">${short(t1)}</text>`:''}
   <polyline fill="none" stroke="var(--series)" stroke-width="2" points="${pts.map(p=>x(p.t)+','+y(p.y)).join(' ')}"/>` +
   pts.map(p=>`<circle cx="${x(p.t)}" cy="${y(p.y)}" r="4.5" fill="var(--series)" stroke="var(--card)" stroke-width="2"/><circle cx="${x(p.t)}" cy="${y(p.y)}" r="14" fill="transparent" data-a="point" data-t="${short(p.t)}: ${fmt(p.y)}"/>`).join('') +
   `<text id="tip" x="${W-R}" y="13" font-size="13" font-weight="600" text-anchor="end" fill="var(--text)">${short(last.t)}: ${fmt(last.y)}</text></svg>`;
}

// ---------- Licznik przerwy ----------
let audio, wake, tick;
function unlockAudio(){ try { audio ||= new (window.AudioContext||window.webkitAudioContext)(); audio.resume(); if (navigator.audioSession) navigator.audioSession.type = 'transient'; } catch {} }
function beep(){ if (!audio) return; for (let i=0;i<3;i++){ const o=audio.createOscillator(), g=audio.createGain(), t=audio.currentTime+i*.3;
  o.frequency.value=880; g.gain.setValueAtTime(.5,t); g.gain.exponentialRampToValueAtTime(.001,t+.22); o.connect(g).connect(audio.destination); o.start(t); o.stop(t+.25); } }
async function keepAwake(){ try { if (S.active && !wake) { wake = await navigator.wakeLock.request('screen'); wake.addEventListener('release',()=>wake=null); } else if (!S.active && wake) await wake.release(); } catch {} }
function startRest(sec){ S.rest = sec>0 ? {until:Date.now()+sec*1000} : null; save(); drawTimer(); }
function drawTimer(){
  clearInterval(tick); const el = $('#timer');
  if (!S.rest) { el.hidden = true; return; }
  el.hidden = false; el.innerHTML = `<b></b><button data-a="plus">+15 s</button><button data-a="skip">Pomiń</button>`;
  const step = () => { const left = Math.ceil((S.rest.until - Date.now())/1000);
    if (left <= 0) { clearInterval(tick); const late = Date.now()-S.rest.until > 3000; S.rest=null; save(); if (!late) beep(); el.innerHTML='<b>Koniec przerwy</b><button data-a="skip">OK</button>'; return; }
    el.querySelector('b').textContent = mmss(left); };
  step(); if (S.rest) tick = setInterval(step, 250);
}

// ---------- Akcje ----------
const newItem = (e, sets=e.sets, rest=e.rest) => { const last = lastOf(e.id);
  return {exId:e.id, rest, sets:Array.from({length:Math.max(1,sets)}, (_,j) => ({done:false, v:{...(last?.sets[Math.min(j,last.sets.length-1)]?.v || {})}}))}; };
const curPlan = () => S.plans.find(x => x.id === page.id);
const draftOf = (e, ret) => go('edit', {draft: JSON.parse(JSON.stringify(e)), ret});

const ACT = {
  tab: d => { tab = d.p; go('home'); },
  go: d => go(d.p),
  newPlan: () => { const p = {id:uid(), name:'Mój plan', items:[]}; S.plans.push(p); save(); go('plan',{id:p.id}); },
  editPlan: d => go('plan',{id:d.id}),
  delPlan: () => { if (confirm('Usunąć ten plan? Historia treningów zostanie.')) { S.plans = S.plans.filter(p=>p.id!==page.id); save(); go('home'); } },
  up: d => { const a = curPlan().items, i = +d.i; if (i>0) [a[i-1],a[i]] = [a[i],a[i-1]]; save(); render(); },
  delItem: d => { curPlan().items.splice(+d.i,1); save(); render(); },
  pickForPlan: () => go('pick',{plan:page.id}),
  start: d => { const p = S.plans.find(x=>x.id===d.id);
    S.active = {id:uid(), name:p?p.name:'Trening', start:Date.now(), items:p ? p.items.map(i => newItem(exById(i.exId), i.sets, i.rest)) : []};
    unlockAudio(); save(); keepAwake(); go('workout'); },
  picked: d => { const e = exById(d.id);
    if (page.plan) { S.plans.find(p=>p.id===page.plan).items.push({exId:e.id, sets:e.sets, rest:e.rest}); save(); go('plan',{id:page.plan}); }
    else { S.active.items.push(newItem(e)); save(); go('workout'); } },
  done: d => { const it = S.active.items[d.i], s = it.sets[d.j]; s.done = !s.done; unlockAudio(); save(); keepAwake();
    const b = $(`[data-a=done][data-i="${d.i}"][data-j="${d.j}"]`); b.classList.toggle('done', s.done); if (s.done) startRest(it.rest); },
  addSet: d => { const s = S.active.items[d.i].sets; s.push({done:false, v:{...(s[s.length-1]?.v||{})}}); save(); render(); },
  delSet: d => { const s = S.active.items[d.i].sets; if (s.length>1) s.pop(); else if (confirm('Usunąć to ćwiczenie z treningu?')) S.active.items.splice(+d.i,1); save(); render(); },
  finish: () => { const a = S.active;
    const items = a.items.map(i => ({exId:i.exId, sets:i.sets.filter(s=>s.done)})).filter(i=>i.sets.length);
    if (!items.length) return alert('Odhacz ✓ przynajmniej jedną serię albo porzuć trening.');
    const open = a.items.some(i => i.sets.some(s=>!s.done));
    if (open && !confirm('Zapisać tylko odhaczone serie?')) return;
    S.workouts.push({id:a.id, name:a.name, start:a.start, end:Date.now(), items}); S.active = null; startRest(0); keepAwake(); go('history'); },
  cancel: () => { if (confirm('Porzucić trening bez zapisywania?')) { S.active = null; startRest(0); keepAwake(); go('home'); } },
  plus: () => { if (S.rest) { S.rest.until += 15000; save(); drawTimer(); } },
  skip: () => startRest(0),
  newEx: () => draftOf({...ex(uid(),'','Inne',['reps','weight'],90), isNew:true}, {...page}),
  editEx: d => draftOf(exById(d.id), {...page}),
  cancelEx: () => go(page.ret.p, page.ret),
  addCustom: () => { const n = $('#cn').value.trim(); if (!n) return; page.draft.custom.push({id:'c'+uid(), name:n, unit:$('#cu').value.trim()}); render(); },
  delCustom: d => { page.draft.custom.splice(+d.i,1); render(); },
  saveEx: () => { const {isNew, ...e} = page.draft, ret = page.ret; e.name = e.name.trim();
    if (!e.name) return alert('Wpisz nazwę ćwiczenia.');
    if (!e.params.length && !e.custom.length) return alert('Wybierz przynajmniej jeden parametr.');
    e.sets = Math.min(20, Math.max(1, Math.round(num(e.sets)||1))); e.rest = Math.round(num(e.rest)||0);
    const i = S.exercises.findIndex(x=>x.id===e.id);
    // usunięte własne parametry zostają w starej historii, tylko nie są pokazywane
    if (i<0) S.exercises.push(e); else S.exercises[i] = e; save(); go(ret.p, ret); },
  delEx: () => { const id = page.draft.id;
    if (!confirm('Usunąć to ćwiczenie? Zniknie z list i planów, historia zostanie.')) return;
    if (S.active?.items.some(i=>i.exId===id)) return alert('To ćwiczenie jest w trwającym treningu.');
    exById(id).hidden = true; S.plans.forEach(p => p.items = p.items.filter(i=>i.exId!==id)); save(); go('exercises'); },
  exercise: d => go('exercise',{id:d.id}),
  workoutView: d => go('past',{id:d.id}),
  delWorkout: () => { if (confirm('Usunąć ten trening na stałe?')) { S.workouts = S.workouts.filter(w=>w.id!==page.id); save(); go('history'); } },
  point: d => { $('#tip').textContent = d.t; },
  export: async () => { const name = `forma-kopia-${new Date().toLocaleDateString('sv-SE')}.json`;
    const file = new File([JSON.stringify(S,null,1)], name, {type:'application/json'});
    if (navigator.canShare?.({files:[file]})) { try { await navigator.share({files:[file]}); return; } catch (e) { if (e.name==='AbortError') return; } }
    const a = document.createElement('a'); a.href = URL.createObjectURL(file); a.download = name; a.click(); setTimeout(()=>URL.revokeObjectURL(a.href),5000); },
  import: () => $('#importFile').click()
};

document.addEventListener('click', e => { const t = e.target.closest('[data-a]'); if (t) ACT[t.dataset.a]?.(t.dataset); });
document.addEventListener('input', e => { const t = e.target, d = t.dataset;
  if (d.k) { const v = d.k==='time' ? secs(t.value) : num(t.value); const s = S.active.items[d.i].sets[d.j]; if (v===null) delete s.v[d.k]; else s.v[d.k] = v; save(); }
  else if (d.d) page.draft[d.d] = t.value;
  else if (d.plan) { const p = curPlan(); if (d.plan==='name') p.name = t.value; else p.items[d.i][d.plan] = Math.round(num(t.value)||0); save(); }
});
document.addEventListener('change', e => { const t = e.target;
  if (t.dataset.param) { const set = new Set(page.draft.params); t.checked ? set.add(t.dataset.param) : set.delete(t.dataset.param); page.draft.params = Object.keys(PARAMS).filter(k=>set.has(k)); }
  if (t.hasAttribute('data-metric')) { page.m = t.value; render(); }
  if (t.id==='importFile' && t.files[0]) { t.files[0].text().then(txt => { const d = JSON.parse(txt);
    if (d.version!==1 || !Array.isArray(d.exercises) || !Array.isArray(d.workouts) || !Array.isArray(d.plans)) throw 0;
    if (confirm('Zastąpić obecne dane danymi z pliku?')) { S = d; save(); drawTimer(); go('home'); }
  }).catch(() => alert('To nie jest poprawna kopia danych z aplikacji Forma.')).finally(()=>t.value=''); }
});
document.addEventListener('visibilitychange', () => { if (!document.hidden && S) { drawTimer(); keepAwake(); } });

(async () => {
  try { db = await idb(); S = await load() || defaults(); }
  catch { $('#view').textContent = 'Nie można otworzyć pamięci. Wyłącz tryb prywatny w Safari i otwórz ponownie.'; return; }
  navigator.storage?.persist?.();
  if (S.active) page = {p:'workout'};
  render(); drawTimer(); keepAwake();
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js');
})();

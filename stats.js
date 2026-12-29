'use strict';
// ---------- Ekran Dziś, bieganie i postępy ----------
const dayOf = t => new Date(t).toLocaleDateString('sv-SE');
const weekStart = (back=0) => { const d = new Date(); d.setHours(0,0,0,0); d.setDate(d.getDate() - (d.getDay()+6)%7 - 7*back); return d.getTime(); };
const monthStart = (back=0) => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth()-back, 1).getTime(); };
const between = (list,a,b=Infinity) => list.filter(x => x.t>=a && x.t<b);
const sum = (list,k) => list.reduce((a,x)=>a+x[k],0);
const r1 = v => dec(Math.round(v*10)/10);
const pace = (time,dist) => dist ? mmss(Math.round(time/dist)) + ' /km' : '—';
const hms = s => s>=3600 ? Math.floor(s/3600)+' h '+Math.round(s%3600/60)+' min' : Math.round(s/60)+' min';

const cardio = () => S.exercises.filter(e => e.params.includes('time') && e.params.includes('distance'));
const runsOf = exId => S.workouts.flatMap(w => w.items.filter(i=>i.exId===exId).flatMap(i => i.sets.map(s => ({t:w.start, id:w.id, note:w.note, time:s.v.time||0, dist:s.v.distance||0})))).filter(r=>r.dist>0).sort((a,b)=>a.t-b.t);
const gymSessions = () => S.workouts.map(w => { const sets = w.items.flatMap(i => i.sets).filter(s => s.v.reps!=null || s.v.weight!=null);
  return {t:w.start, sets:sets.length, volume:sets.reduce((a,s)=>a+(s.v.weight||0)*(s.v.reps||0),0)}; }).filter(x=>x.sets);

// słupki: ostatnie 8 tygodni
function weekly(list, value, unit, title){
  const data = Array.from({length:8}, (_,i) => { const a = weekStart(7-i), b = i===7 ? Infinity : weekStart(6-i);
    return {label:new Date(a).toLocaleDateString('pl-PL',{day:'numeric',month:'numeric'}), v:Math.round(value(between(list,a,b))*10)/10}; });
  const W=340,H=170,B=22,T=24, max=Math.max(1,...data.map(d=>d.v)), bw=W/8;
  return `<div class="card"><h3>${title}</h3><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${title}"><line x1="0" x2="${W}" y1="${H-B}" y2="${H-B}" stroke="var(--line)"/>` +
  data.map((d,i) => { const h = d.v/max*(H-B-T), x = i*bw+8, w = bw-16, r = Math.min(4,h);
    return `${h>0?`<path fill="var(--series)" d="M${x},${H-B}v${-(h-r)}q0,${-r} ${r},${-r}h${w-2*r}q${r},0 ${r},${r}v${h-r}z"/>`:''}<text x="${x+w/2}" y="${H-6}" font-size="10" text-anchor="middle" fill="var(--muted)">${d.label}</text>
    <rect x="${i*bw}" y="0" width="${bw}" height="${H}" fill="transparent" data-a="point" data-t="od ${d.label}: ${dec(d.v)} ${unit}"/>`; }).join('') +
  `<text class="tip" x="${W}" y="13" font-size="13" font-weight="600" text-anchor="end" fill="var(--text)">ten tydzień: ${dec(data[7].v)} ${unit}</text></svg></div>`;
}
const compare = (title, rows) => `<div class="card"><h3>${title}</h3><table><tr><th></th><th>teraz</th><th>wcześniej</th></tr>${rows.map(r=>`<tr><td>${r[0]}</td><td><b>${r[1]}</b></td><td class="muted">${r[2]}</td></tr>`).join('')}</table></div>`;
const tile = (label, value, sub='', attrs='') => `<button class="tile" ${attrs}><span class="muted small">${label}</span><b>${value}</b><span class="muted small">${sub}</span></button>`;

let runEx = 'e7';
Object.assign(VIEWS, {
today(){
  const t = dayTotals(today()), g = targets(), w = entriesOf('weight').at(-1), done = S.workouts.filter(x=>dayOf(x.start)===today());
  const week = weekStart(), runs = between(cardio().flatMap(e=>runsOf(e.id)), week), gym = between(gymSessions(), week);
  return `<h1>Dziś</h1><p class="muted">${day(Date.now())}</p>
  <button class="card wide" data-a="jump" data-tab="food" data-p="home"><span class="muted">${g.k?(t.k>g.k?'Ponad cel':'Pozostało kalorii'):'Zjedzone'}</span><span class="huge">${g.k?r0(Math.abs(g.k-t.k)):r0(t.k)} kcal</span>${bar(t.k,g.k)}<span class="small">Białko ${r0(t.p)}${g.p?'/'+g.p:''} g · Tłuszcze ${r0(t.f)}${g.f?'/'+g.f:''} g · Węgle ${r0(t.c)}${g.c?'/'+g.c:''} g</span></button>
  <div class="tiles">${tile('Trening dziś', S.active?'W trakcie':done.length?'✅ Zrobiony':'Brak', esc(S.active?.name || done.map(x=>x.name).join(', ')), `data-a="jump" data-tab="train" data-p="${S.active?'workout':'home'}"`)}
  ${tile('Waga', w?dec(w.value)+' kg':'—', w?day(dayTime(w.date)):'dodaj pomiar', 'data-a="jump" data-tab="body" data-p="home"')}
  ${tile('Bieg i rower w tym tygodniu', r1(sum(runs,'dist'))+' km', runs.length+(runs.length===1?' raz':' razy'), 'data-a="jump" data-tab="train" data-p="runs"')}
  ${tile('Siłownia w tym tygodniu', gym.length+' tren.', r0(sum(gym,'volume'))+' kg łącznie', 'data-a="jump" data-tab="train" data-p="progress"')}</div>
  <h2>Dodaj</h2><div class="tiles">${[['meal','🍽️','Posiłek'],['gym','🏋️','Trening'],['run','🏃','Bieg'],['weight','⚖️','Waga']].map(([q,i,n])=>`<button class="tile add" data-a="quick" data-q="${q}"><i>${i}</i>${n}</button>`).join('')}</div>`;
},
runs(){
  const list = cardio(); if (!list.some(e=>e.id===runEx)) runEx = list[0]?.id;
  if (!runEx) return head('Bieganie') + '<div class="card muted">Dodaj ćwiczenie mierzące czas i dystans.</div>';
  const all = runsOf(runEx), last = all.at(-1), prev = all.at(-2);
  const stats = l => [r1(sum(l,'dist'))+' km', l.length, hms(sum(l,'time')), pace(sum(l.filter(r=>r.time),'time'), sum(l.filter(r=>r.time),'dist'))];
  const cmp = (title,a,b) => { const x = stats(a), y = stats(b); return compare(title, ['Dystans','Liczba','Czas','Średnie tempo'].map((n,i)=>[n,x[i],y[i]])); };
  const timed = all.filter(r=>r.time), best = timed.length ? timed.reduce((a,b)=>a.time/a.dist<=b.time/b.dist?a:b) : null;
  return head('Bieganie i rower') + `<select data-run aria-label="Rodzaj">${list.map(e=>`<option value="${e.id}" ${e.id===runEx?'selected':''}>${esc(e.name)}</option>`).join('')}</select><p></p>
  <button class="primary big" data-a="addRun">＋ Dodaj: dystans i czas</button>` + (!all.length ? '<div class="card muted">Dodaj pierwszy wynik, a pojawią się porównania i wykresy.</div>' :
  `<div class="tiles">${tile('Najdłuższy dystans', r1(Math.max(...all.map(r=>r.dist)))+' km')}${tile('Najlepsze tempo', best?pace(best.time,best.dist):'—')}</div>` +
  (prev ? compare('Ostatni i poprzedni', [['Data',new Date(last.t).toLocaleDateString('pl-PL'),new Date(prev.t).toLocaleDateString('pl-PL')],['Dystans',r1(last.dist)+' km',r1(prev.dist)+' km'],['Czas',mmss(last.time),mmss(prev.time)],['Tempo',pace(last.time,last.dist),pace(prev.time,prev.dist)]]) : '') +
  cmp('Ten i poprzedni tydzień', between(all,weekStart()), between(all,weekStart(1),weekStart())) +
  cmp('Ten i poprzedni miesiąc', between(all,monthStart()), between(all,monthStart(1),monthStart())) +
  weekly(all, l=>sum(l,'dist'), 'km', 'Kilometry w tygodniu') +
  `<div class="card"><h3>Dystans (km)</h3>${chart(all.map(r=>({t:r.t,y:r.dist})),'distance')}</div>` +
  (timed.length ? `<div class="card"><h3>Tempo (min/km, niżej = szybciej)</h3>${chart(timed.map(r=>({t:r.t,y:Math.round(r.time/r.dist)})),'time')}</div>` : '') +
  '<h2>Wyniki</h2>' + [...all].reverse().map(r=>`<div class="card row"><div class="grow"><b>${r1(r.dist)} km · ${mmss(r.time)}</b><div class="muted">${day(r.t)} · ${pace(r.time,r.dist)}${r.note?' · '+esc(r.note):''}</div></div><button class="plain" data-a="workoutView" data-id="${r.id}">Szczegóły</button></div>`).join(''));
},
runForm(){
  return head('Nowy wynik','runs') + `<label for="rd">Dystans (km)</label><input id="rd" inputmode="decimal">
  <label>Czas</label><div class="row"><input id="rm" inputmode="numeric" placeholder="minuty" aria-label="Minuty"><input id="rs" inputmode="numeric" placeholder="sekundy" aria-label="Sekundy"></div>
  <label for="rt">Data</label><input id="rt" type="date" value="${today()}" max="${today()}"><label for="rn">Notatka (opcjonalnie)</label><input id="rn"><p></p><button class="primary big" data-a="saveRun">Zapisz</button>`;
},
progress(){
  const gym = gymSessions(), wk = between(gym,weekStart()), pw = between(gym,weekStart(1),weekStart()), mo = between(gym,monthStart()), pm = between(gym,monthStart(1),monthStart());
  const rows = (a,b) => [['Treningi',a.length,b.length],['Serie',sum(a,'sets'),sum(b,'sets')],['Objętość',r0(sum(a,'volume'))+' kg',r0(sum(b,'volume'))+' kg']];
  const exs = S.exercises.filter(e=>!e.hidden && e.params.includes('reps')).map(e => { const key = e.params.includes('weight')?'weight':'reps';
    const vals = S.workouts.map(w => w.items.filter(i=>i.exId===e.id).flatMap(i=>i.sets.map(s=>s.v[key])).filter(v=>v!=null)).filter(v=>v.length).map(v=>Math.max(...v));
    return {e, key, last:vals.at(-1), prev:vals.at(-2)}; }).filter(x=>x.last!=null);
  return head('Postępy na siłowni') + (!gym.length ? '<div class="card muted">Zapisz pierwszy trening, a pojawią się wykresy.</div>' :
  compare('Ten i poprzedni tydzień', rows(wk,pw)) + compare('Ten i poprzedni miesiąc', rows(mo,pm)) +
  weekly(gym, l=>sum(l,'volume'), 'kg', 'Objętość w tygodniu (ciężar × powtórzenia)') + weekly(gym, l=>l.length, 'tren.', 'Treningi w tygodniu') +
  `<h2>Ćwiczenia (dotknij po wykres)</h2><div class="tiles">${exs.map(x => { const d = x.prev==null ? null : x.last-x.prev;
    return tile(esc(x.e.name), dec(x.last)+(x.key==='weight'?' kg':' powt.'), d==null?'pierwszy raz':d>0?'▲ +'+r1(d):d<0?'▼ '+r1(d):'bez zmian', `data-a="exercise" data-id="${x.e.id}"`); }).join('')}</div>`);
}
});

Object.assign(ACT, {
  jump: d => { tab = d.tab; go(d.p); },
  quick: d => {
    if (d.q==='meal') { tab='food'; foodDate = today(); ACT.newMeal(); }
    else if (d.q==='gym') { tab='train'; go(S.active?'workout':'home'); }
    else if (d.q==='run') { tab='train'; go('runForm'); }
    else { tab='body'; ACT.addEntry({id:'weight'}); } },
  addRun: () => go('runForm'),
  saveRun: () => { const dist = num($('#rd').value), time = Math.round((num($('#rm').value)||0)*60 + (num($('#rs').value)||0)), date = $('#rt').value || today();
    if (!dist) return alert('Wpisz dystans.'); if (!time) return alert('Wpisz czas.');
    const e = exById(runEx) || cardio()[0], start = date===today() ? Date.now() - time*1000 : dayTime(date);
    S.workouts.push({id:uid(), name:e.name, note:$('#rn').value.trim(), start, end:start+time*1000, items:[{exId:e.id, sets:[{done:true, v:{time, distance:dist}}]}]});
    S.workouts.sort((a,b)=>a.start-b.start); runEx = e.id; save(); go('runs'); }
});
document.addEventListener('change', e => { if (e.target.hasAttribute('data-run')) { runEx = e.target.value; render(); } });

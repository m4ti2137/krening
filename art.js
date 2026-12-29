'use strict';
// ---------- Maskotki i kolorowe nagłówki ----------
const INK = '#2b2233';
const eyes = (x1,x2,y) => `<circle cx="${x1}" cy="${y}" r="2.8" fill="${INK}"/><circle cx="${x2}" cy="${y}" r="2.8" fill="${INK}"/>`;
const svg = body => `<svg class="mascot" viewBox="0 0 120 110" aria-hidden="true">${body}</svg>`;
const ART = {
bear: svg(`<g fill="#a86b3c"><circle cx="42" cy="36" r="9"/><circle cx="78" cy="36" r="9"/><ellipse cx="60" cy="86" rx="27" ry="21"/>
  <path d="M38 80Q18 62 24 26l13 1q-1 27 15 39zM82 80q20-18 14-54l-13 1q1 27-15 39z"/><circle cx="60" cy="52" r="23"/></g>
  <ellipse cx="60" cy="61" rx="12" ry="9" fill="#f1d3b0"/>${eyes(51,69,48)}<ellipse cx="60" cy="57" rx="4.5" ry="3" fill="${INK}"/><path d="M53 64q7 6 14 0" fill="none" stroke="${INK}" stroke-width="2" stroke-linecap="round"/>
  <path d="M42 84h36v10q-18 8-36 0z" fill="#e5484d"/><rect x="8" y="20" width="104" height="6" rx="3" fill="#d8dbe2"/>
  <g fill="${INK}"><rect x="6" y="7" width="10" height="32" rx="4"/><rect x="104" y="7" width="10" height="32" rx="4"/></g>`),
fox: svg(`<path d="M34 76Q6 78 8 48q14 18 34 16z" fill="#f0772b"/><path d="M8 48q1 9 7 14l5-9z" fill="#fff"/>
  <g stroke="${INK}" stroke-width="7" stroke-linecap="round" fill="none"><path d="M52 82L38 96H26M68 82l12 10-4 12"/></g>
  <ellipse cx="60" cy="72" rx="20" ry="17" fill="#f0772b"/><path d="M50 62h22l4 18q-14 8-28 0z" fill="#ffe15a"/>
  <path d="M56 36L54 8l20 18zM92 36l8-27-23 17z" fill="#f0772b"/><circle cx="75" cy="42" r="21" fill="#f0772b"/><path d="M58 50q17 26 40-2-9 0-18 6-9-7-22-4z" fill="#fff"/>
  ${eyes(68,84,40)}<circle cx="79" cy="53" r="4" fill="${INK}"/><path d="M55 31q20-9 40 0" stroke="#e5484d" stroke-width="6" fill="none"/>`),
hedgehog: svg(`<path d="M20 84L8 70l14-4L12 48l18 2-4-22 19 11 4-23 13 18 13-19 5 23 18-13-3 22 19-3-11 19 14 9-13 8 5 16z" fill="#6b4a3a"/>
  <ellipse cx="60" cy="68" rx="31" ry="30" fill="#f3d2ab"/>${eyes(49,71,60)}<circle cx="60" cy="69" r="4.5" fill="${INK}"/><path d="M51 76q9 9 18 0" fill="none" stroke="${INK}" stroke-width="2.5" stroke-linecap="round"/>
  <circle cx="88" cy="88" r="13" fill="#e5484d"/><path d="M88 76q0-7 7-8" stroke="#3b7d32" stroke-width="3" fill="none"/><g fill="#f3d2ab"><circle cx="76" cy="92" r="6"/><circle cx="38" cy="90" r="6"/></g>`),
owl: svg(`<path d="M34 40L32 12l20 14h16l20-14-2 28z" fill="#7a5cc7"/><ellipse cx="60" cy="64" rx="32" ry="40" fill="#7a5cc7"/><ellipse cx="60" cy="80" rx="19" ry="21" fill="#e9defc"/>
  <g fill="#fff"><circle cx="47" cy="45" r="13"/><circle cx="73" cy="45" r="13"/></g>${eyes(48,72,46)}<path d="M54 56h12l-6 9z" fill="#ffb020"/>
  <path d="M24 74q36 16 72 0v10q-36 16-72 0z" fill="#ffd43b"/><path d="M34 80v5M44 83v5M54 84v5M64 84v5M74 83v5M84 80v5" stroke="${INK}" stroke-width="2"/>`)
};
const HEROES = {
  today: ['Dziś','bear','warm',['Kanapa może poczekać. Sztanga nie ucieknie, ale po co ryzykować.','Mały krok dziś to duży biceps kiedyś.','Niedźwiedź już się rozgrzał. A Ty?']],
  home: ['Trening','bear','blue',['Jeszcze jedna seria i można mówić, że się ćwiczy.','Technika najpierw, ego w szatni.','Sztanga sama się nie podniesie. Sprawdzaliśmy.']],
  runs: ['Bieganie i rower','fox','green',['Tempo konwersacyjne: gadaj, nawet do siebie.','Lis mówi: najtrudniejszy jest próg drzwi.','Każdy kilometr się liczy, ten powolny też.']],
  food: ['Kalorie','hedgehog','red',['Jeż nie ocenia. Jeż tylko liczy.','Sos też ma kalorie. Przykro nam.','Białko samo się nie zje.']],
  body: ['Moje ciało','owl','violet',['Sowa mierzy dwa razy, zapisuje raz.','Waga to tylko liczba. Wykres mówi więcej.','Talia prawdę Ci powie.']],
  progress: ['Postępy','bear','blue',['Wykres w górę, humor w górę.','Porównuj się z sobą sprzed miesiąca.']]
};
for (const [key,[title,art,color,lines]] of Object.entries(HEROES)) {
  const view = VIEWS[key];
  VIEWS[key] = () => (key==='runs'||key==='progress' ? '<button class="plain" data-a="go" data-p="home">‹ Wróć</button>' : '') +
    `<header class="hero ${color}"><div><h1>${title}</h1><p>${lines[new Date().getDate() % lines.length]}</p></div>${ART[art]}</header>` +
    view().replace(/<button class="plain" data-a="go" data-p="home">‹ Wróć<\/button>/,'').replace(/<h1>[\s\S]*?<\/h1>/,'');
}

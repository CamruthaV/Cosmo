const el = (tag, props, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids); return n; };
const pick = (list, avoid = []) => {
  const pool = list.filter(x => !avoid.includes(x));
  const from = pool.length ? pool : list;
  return from[Math.floor(Math.random() * from.length)];
};
let S = {
  treats: { Chocolate: { date: '', n: 1, unit: 'weeks' }, 'Special treat': { date: '', n: 1, unit: 'months' } },
  workouts: { Morning: ['Walk', 'Yoga', 'Strength', 'Dance'], Evening: ['Stretching', 'Walk', 'Pilates'] },
  picks: {}, office: {},
  quotes: ['Small steps still move you.', 'Begin gently. Just begin.', 'You can restart at any hour.', 'Enough is a good amount for today.'],
  ideas: {
    Distraction: ['Put on one song and tidy one small spot.', 'Message a friend about something fun.'],
    'Physical reset': ['Step outside for five minutes.', 'Wash your face and drink some water.'],
    'Reality check': ['Do two minutes of it, then decide.', 'Waiting for the mood is optional. Start small.'],
    'Bigger picture': ['What would tonight-you thank you for?', 'Name one reason this mattered to you.'],
    Comfort: ['Make a warm drink and sit for a while.', 'Rest is allowed. Get comfortable.']
  }
};
const save = () => saveState(S).then(renderAll);

function editor(label, lines, onsave) {
  const box = el('textarea', { rows: 6, value: lines.join('\n') });
  box.setAttribute('aria-label', label);
  return el('details', { className: 'edit' }, el('summary', { textContent: label }), el('small', { textContent: 'One per line' }), box,
    button('Save list', () => onsave(box.value.split('\n').map(x => x.trim()).filter(Boolean))));
}

// Weekly office days. On Sunday this refers to the week ahead.
function monday() {
  const d = new Date();
  d.setDate(d.getDate() + (d.getDay() === 0 ? 1 : 1 - d.getDay()));
  return iso(d);
}
const isOffice = () => S.office.week === monday() && S.office.days.includes(new Date().getDay());
let changing = false;
function renderOffice() {
  const set = S.office.week === monday();
  const names = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'];
  const title = el('b', { textContent: 'Office days, week of ' + nice(monday()) });
  if (set && !changing) {
    return $('office').replaceChildren(title, el('p', { textContent: S.office.days.map(d => names[d - 1]).join(', ') || 'None this week' }),
      button('Change', () => { changing = true; renderOffice(); }));
  }
  const boxes = names.map((n, i) => el('input', { type: 'checkbox', value: i + 1, checked: set && S.office.days.includes(i + 1) }));
  $('office').replaceChildren(title, el('p', {}, ...boxes.map((b, i) => el('label', { className: 'day' }, b, ' ' + names[i]))),
    button('Save office days', () => {
      changing = false;
      S.office = { week: monday(), days: boxes.filter(b => b.checked).map(b => Number(b.value)) };
      save();
    }));
}

function renderWorkout() {
  const today = iso(new Date());
  if (S.picks.date !== today) S.picks = { date: today };
  const p = S.picks, w = S.workouts, out = [];
  const card = (name, list, avoid) => el('div', { className: 'card' }, el('b', { textContent: name }),
    el('p', { className: 'big', textContent: p[name] || 'Nothing picked' }),
    button('Shuffle', () => { p[name] = pick(list, [p[name], ...avoid]); save(); }));
  if (isOffice()) {
    out.push(el('p', { textContent: 'Office day: go by your energy.' }), card('Optional pick', [...new Set([...w.Morning, ...w.Evening])], []));
  } else {
    for (const [slot, other] of [['Morning', 'Evening'], ['Evening', 'Morning']]) {
      if (!w[slot].includes(p[slot])) p[slot] = pick(w[slot], [p[other]]);
      out.push(card(slot, w[slot], [p[other]]));
    }
    saveState(S);
  }
  for (const slot in w) out.push(editor(slot + ' workouts', w[slot], l => { w[slot] = l; save(); }));
  $('p-Workout').replaceChildren(...out);
}

// The k-th repeat counted from the chosen date, so month ends don't drift.
function occurrence(t, k) {
  if (t.unit === 'weeks') return addDays(t.date, 7 * t.n * k);
  const d = new Date(t.date + 'T00:00'), day = d.getDate();
  d.setDate(1);
  d.setMonth(d.getMonth() + t.n * k);
  d.setDate(Math.min(day, new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate()));
  return iso(d);
}
function renderTreats() {
  $('p-Treats').replaceChildren(...Object.entries(S.treats).map(([name, t]) => {
    let next = t.date;
    for (let k = 1; next && next < iso(new Date()); k++) next = occurrence(t, k);
    const left = next && Math.round((new Date(next + 'T00:00') - new Date(iso(new Date()) + 'T00:00')) / 864e5);
    const date = el('input', { type: 'date', value: next });
    const n = el('input', { type: 'number', min: 1, value: t.n });
    const unit = el('select', {}, new Option('weeks'), new Option('months'));
    unit.value = t.unit;
    const p = !next ? 0 : Math.min(1, Math.max(.08, 1 - left / (t.n * (t.unit === 'weeks' ? 7 : 30))));
    const moon = el('span', { innerHTML: svg(56, 56, `<clipPath id="c-${name[0]}"><circle cx="28" cy="28" r="28"/></clipPath><circle cx="28" cy="28" r="28" fill="#2b2f63"/><circle cx="${84 - 56 * p}" cy="28" r="28" fill="#e8c988" clip-path="url(#c-${name[0]})"/>`, 'style="display:block"') });
    moon.className = next && left === 0 ? 'moon full' : 'moon';
    return el('div', { className: 'card' }, moon, el('b', { textContent: name }),
      el('p', { className: 'big', textContent: !next ? 'No date yet' : left === 0 ? 'Today!' : `${left} day${left === 1 ? '' : 's'} to go` }),
      el('small', { textContent: next ? nice(next) : '' }),
      el('details', {}, el('summary', { textContent: 'Set date' }), el('label', {}, 'Next date', date), el('label', {}, 'Repeat every', n, unit),
        button('Save', () => {
          if (!date.value || !(Number(n.value) >= 1)) return;
          S.treats[name] = { date: date.value, n: Math.floor(n.value), unit: unit.value };
          save();
        })));
  }));
}

let quote;
function renderQuotes() {
  if (!S.quotes.includes(quote)) quote = pick(S.quotes);
  $('p-Quotes').replaceChildren(el('div', { innerHTML: svg(200, 50, '<path d="M40 18l3 9 9 3-9 3-3 9-3-9-9-3 9-3zM100 2l4 13 13 4-13 4-4 13-4-13-13-4 13-4zM160 24l2 7 7 2-7 2-2 7-2-7-7-2 7-2z"/>', 'class="spark"') }),
    el('p', { className: 'big quote', textContent: quote || 'Tap the gear to add a quote.' }),
    button('Shuffle', () => { quote = pick(S.quotes, [quote]); renderQuotes(); }),
    editor('Edit quotes', S.quotes, l => { S.quotes = l; save(); }));
}

const DEF = {
  stotras: ['Vishnu Sahasranama = 108', 'Venkateswara Suprabhatam = 29', 'Venkateswara Stotram = 11', 'Venkateswara Prapatti = 16', 'Venkateswara Mangalasasanam = 14'],
  task: '',
  cheers: {
    craving: ['Cravings: 0. You: 1.', 'That snack had big plans. You had bigger ones.', 'The cafeteria will survive without you.', 'The snack is telling everyone you ghosted it.', 'Well, well. Someone has self-control today.', 'That wasn’t easy, and you did it anyway.', 'You gave yourself a moment, and it paid off.'],
    work: ['Procrastination filed a complaint. Request denied.', 'Look at you, actually doing the thing.', 'Who are you, and what have you done with the procrastinator?', 'Ten whole minutes. Should we alert the newspapers?', 'Starting was the hard part. You’ve done it.', 'That wasn’t easy, and you did it anyway.', 'Quietly proud of you for this one.']
  },
  mc: {
    Anywhere: ['Play one favourite song, all the way through.', 'Count back from 100 in sevens.', 'Find five things around you of one colour.', 'If you feel like it, message someone.'],
    Walking: ['Walk one more lap before you decide.', 'Sip some cold water, if you have it with you.'],
    Office: ['Drink a glass of cold water.'],
    Home: ['Drink a glass of cold water.', 'Take a shower.', 'Brush your teeth.']
  }
};
const G = '#game', W = 10 * 60000;
let view = null, place, idea, game, cheer;
const go = v => { view = v; idea = game = null; renderMission(); };
const main = (text, onclick) => el('button', { type: 'button', className: 'main', textContent: text, onclick });
const big = text => el('p', { className: 'big', textContent: text });
const clock = () => { const s = Math.max(0, Math.ceil(((S.timer?.end || 0) - Date.now()) / 1000)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
const gone = () => 1 - (S.timer.end - Date.now()) / W;
function orbit() {
  const o = el('div', { className: 'orbit' }, el('i'), el('span', { id: 'timer', textContent: clock() }));
  o.style.setProperty('--p', gone());
  return o;
}
const running = () => S.timer && Date.now() < S.timer.end;
function setTimer(t) { S.timer = t; saveState(S); }
setInterval(() => {
  const t = $('timer');
  if (!t) return;
  if (running()) { t.textContent = clock(); t.parentNode.style.setProperty('--p', gone()); } else renderMission();
}, 1000);
function celebrate(kind) {
  cheer = pick((S.cheers || DEF.cheers)[kind], [S.lastCheer]);
  S.lastCheer = cheer;
  setTimer(null);
  go('cheer');
}

function suggest() {
  const mc = S.mc || DEF.mc;
  const stotras = (S.stotras || DEF.stotras).map(x => x.split('=')).filter(x => Number(x[1]) >= 1);
  const pool = [...mc.Anywhere, ...(place === 'Anywhere' ? [] : mc[place]), ...stotras.map(x => 'stotra:' + x[0].trim()), ...(place === 'Office' || place === 'Home' ? [G] : [])];
  idea = pick(pool, [idea && idea.key]);
  let text = idea, key = idea;
  if (idea.startsWith('stotra:')) {
    const x = stotras.find(x => x[0].trim() === idea.slice(7));
    text = `${x[0].trim()}: recite verse ${1 + Math.floor(Math.random() * Math.floor(x[1]))}.`;
  }
  game = key === G ? (Math.random() < 0.5 ? gridGame() : memoryGame()) : null;
  idea = { key, text: game ? '' : text };
  setTimer({ kind: 'craving', end: running() && S.timer.kind === 'craving' ? S.timer.end : Date.now() + W, text: idea.text });
  view = 'idea';
  renderMission();
}

function gridGame() {
  let next = 1;
  const nums = Array.from({ length: 25 }, (_, i) => i + 1).sort(() => Math.random() - 0.5);
  const info = big('Tap 1 to 25 in order.');
  return el('div', {}, info, el('div', { className: 'grid' }, ...nums.map(n => {
    const b = button(n, () => {
      if (n !== next) return;
      b.disabled = true;
      if (++next > 25) info.textContent = 'Done. Well held.';
    });
    return b;
  })));
}
function memoryGame() {
  const seq = Array.from({ length: 6 }, () => 1 + Math.floor(Math.random() * 9)).join('');
  let typed = '';
  const info = big('Remember: ' + seq);
  const keys = el('div', { className: 'grid', hidden: true }, ...[1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => button(n, () => {
    if (typed.length >= 6) return;
    typed += n;
    info.textContent = typed.length < 6 ? typed : typed === seq ? 'Got it.' : 'It was ' + seq + '.';
  })));
  setTimeout(() => { info.textContent = 'Tap it back.'; keys.hidden = false; }, 4000);
  return el('div', {}, info, keys);
}

function renderMission() {
  const out = [], start = () => go('place');
  const ask = (q, yes, no) => out.push(big(q), main('Yes', yes), main('No', no));
  if (S.timer && Date.now() - S.timer.end > 3 * 3600000) setTimer(null);
  if (S.timer && !running()) {
    const kind = S.timer.kind;
    const end = v => { setTimer(null); go(v); };
    if (kind === 'craving') out.push(big('Time’s up. Has the craving passed?'), main('It passed', () => celebrate(kind)),
      main('Another round', () => end('place')), button('Go and have it', () => end('enjoy')));
    else out.push(big('Time’s up. Did you get started?'), main('Yes', () => celebrate(kind)), main('Another round', () => end('work')), button('Close', () => end(null)));
    return $('p-Mission').replaceChildren(...out);
  }
  if (view === 'idea' && !S.timer) view = null;
  if (view === 'cheer') out.push(el('div', { innerHTML: svg(300, 150, '<path d="M20 15L230 105" stroke="#b7b9f5" stroke-width="3" opacity=".6"/><path d="M240 86l6 15 16 2-12 10 4 16-14-9-14 9 4-16-12-10 16-2z" fill="#e8c988"/>', 'class="shoot"') }), big(cheer));
  if (!view) {
    if (running()) out.push(el('div', { className: 'card' }, big(S.timer.text || 'Countdown running.'), orbit(),
      button('Cancel timer', () => { setTimer(null); renderMission(); })));
    out.push(main('Craving', start), main('Get me to the gym', () => go('gym')), main('Stop procrastinating', () => go('work')));
    const mc = S.mc || DEF.mc;
    for (const k in mc) out.push(editor('Distractions: ' + k, mc[k], l => { S.mc = { ...mc, [k]: l }; save(); }));
    const cheers = S.cheers || DEF.cheers;
    for (const [k, label] of [['craving', 'Cheers: craving'], ['work', 'Cheers: procrastination']])
      out.push(editor(label, cheers[k], l => { S.cheers = { ...cheers, [k]: l }; save(); }));
    out.push(editor('Stotras (Name = verses)', S.stotras || DEF.stotras, l => { S.stotras = l; save(); }));
  }
  if (view === 'place') {
    out.push(main('Surprise me', () => { place = 'Anywhere'; suggest(); }), big('Or, where are you?'), ...['Walking', 'Office', 'Home'].map(p => main(p, () => { place = p; suggest(); })),
      button('Help me figure it out', () => go('meal')));
  }
  if (view === 'meal') ask('Have you had a proper meal in the last few hours?', () => go('water'), () => go('eat'));
  if (view === 'water') ask('Have you had some water recently?', () => go('bored'), () => go('drink'));
  if (view === 'bored') ask('Are you bored or putting something off?', () => go('work'), start);
  if (view === 'eat') out.push(big('Go and eat something decent. That is hunger, and it is fine.'));
  if (view === 'drink') out.push(big('Start with a glass of water.'), main('Still want it', start));
  if (view === 'enjoy') out.push(big('Enjoy it. No guilt.'));
  if (view === 'idea') {
    if (idea.text) out.push(big(idea.text));
    if (game) out.push(game);
    out.push(orbit());
    out.push(main('Another one', suggest));
  }
  if (view === 'gym') out.push(big('I know it is hard. Just put on your clothes.'), main('Done', () => go('shoes')),
    button('I am unwell or barely slept', () => go('rest')));
  if (view === 'shoes') out.push(big('Now shoes and water.'));
  if (view === 'rest') out.push(big('Then resting is fine today.'));
  if (view === 'work') {
    const task = el('input', { value: S.task || '', placeholder: 'e.g. certification prep', onchange: () => { S.task = task.value.trim(); save(); } });
    out.push(el('label', {}, 'Current task', task), big(S.task ? `Open ${S.task} and read one page.` : 'Open your notes and read one page.'));
    if (running() && S.timer.kind === 'work') out.push(orbit(),
      button('Cancel timer', () => { setTimer(null); renderMission(); }));
    else out.push(main('Start 10 minutes', () => { setTimer({ kind: 'work', end: Date.now() + W, text: S.task }); renderMission(); }));
  }
  if (view) out.push(button('Close', () => go(null)));
  $('p-Mission').replaceChildren(...out);
}

function renderAll() { renderOffice(); renderWorkout(); renderTreats(); renderQuotes(); renderMission(); }

$('export').onclick = async () => {
  const data = JSON.stringify({ app: 'cosmo', activities: await listActivities(), state: S });
  const a = el('a', { href: URL.createObjectURL(new Blob([data], { type: 'application/json' })), download: `cosmo-backup-${iso(new Date())}.json` });
  a.click();
};
$('import').onchange = async e => {
  try {
    const d = JSON.parse(await e.target.files[0].text());
    if (d.app !== 'cosmo' || !Array.isArray(d.activities) || !d.state) throw 0;
    if (confirm('Replace everything on this phone with the backup?')) { await restore(d.activities, d.state); location.reload(); }
  } catch { alert('That file could not be restored.'); }
  e.target.value = '';
};

const toTimer = () => { if (S.timer && !running()) show('Mission'); };
loadState().then(saved => { S = { ...S, ...saved }; renderAll(); if (S.timer) show('Mission'); });
document.addEventListener('visibilitychange', () => { if (!document.hidden) { renderAll(); renderToday(); toTimer(); } });
navigator.storage?.persist?.();

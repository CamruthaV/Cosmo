const el = (tag, props, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids); return n; };
const pick = (list, avoid = []) => {
  const pool = list.filter(x => !avoid.includes(x));
  const from = pool.length ? pool : list;
  return from[Math.floor(Math.random() * from.length)];
};
const CATS = ['Distraction', 'Physical reset', 'Reality check', 'Bigger picture', 'Comfort'];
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
  return el('details', {}, el('summary', { textContent: label }), el('small', { textContent: 'One per line' }), box,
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
    return el('div', { className: 'card' }, el('b', { textContent: name }),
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
  $('p-Quotes').replaceChildren(el('p', { className: 'big', textContent: quote || 'Add a quote below.' }),
    button('Shuffle', () => { quote = pick(S.quotes, [quote]); renderQuotes(); }),
    editor('Edit quotes', S.quotes, l => { S.quotes = l; save(); }));
}

let idea;
function renderMission() {
  const all = () => CATS.flatMap(c => S.ideas[c]);
  const surprise = () => { idea = pick(all(), [idea]); renderMission(); };
  const out = [];
  if (idea) {
    out.push(el('div', { className: 'card' }, el('small', { textContent: CATS.find(c => S.ideas[c].includes(idea)) || '' }),
      el('p', { className: 'big', textContent: idea }), button('Another one', surprise), button('Close', () => { idea = null; renderMission(); })));
  } else out.push(el('button', { className: 'main', textContent: 'Surprise me', onclick: surprise }));
  for (const c of CATS) out.push(editor(c, S.ideas[c], l => { S.ideas[c] = l; save(); }));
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

loadState().then(saved => { S = { ...S, ...saved }; renderAll(); });
document.addEventListener('visibilitychange', () => { if (!document.hidden) { renderAll(); renderToday(); } });
navigator.storage?.persist?.();

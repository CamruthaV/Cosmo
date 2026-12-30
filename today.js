const $ = id => document.getElementById(id);
// Local dates as yyyy-mm-dd (toISOString would use UTC).
const iso = d => `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
const nice = s => new Date(s + 'T00:00').toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' });

const addDays = (s, n) => { const d = new Date(s + 'T00:00'); d.setDate(d.getDate() + n); return iso(d); };

function firstDue(type, date, days, from = iso(new Date())) {
  if (type !== 'weekdays') return date;
  const d = new Date(from + 'T00:00');
  while (!days.includes(d.getDay())) d.setDate(d.getDate() + 1);
  return iso(d);
}

async function renderToday() {
  const today = iso(new Date());
  const all = (await listActivities()).filter(a => a.nextDue).sort((a, b) => a.nextDue.localeCompare(b.nextDue));
  fill($('due'), all.filter(a => a.nextDue <= today), a => a.nextDue < today ? 'Overdue since ' + nice(a.nextDue) : 'Due today', 'Nothing due today.');
  fill($('later'), all.filter(a => a.nextDue > today), a => nice(a.nextDue), 'Nothing coming up.');
}

function fill(list, items, detail, empty) {
  list.replaceChildren();
  if (!items.length) list.append(Object.assign(document.createElement('li'), { textContent: empty }));
  for (const a of items) {
    const li = document.createElement('li');
    const text = document.createElement('span');
    text.append(a.name, Object.assign(document.createElement('small'), { textContent: detail(a), className: a.nextDue < iso(new Date()) ? 'late' : '' }));
    const more = button('More', () => {
      tools.hidden = !tools.hidden;
    });
    const picker = Object.assign(document.createElement('input'), { type: 'date', value: a.nextDue });
    picker.setAttribute('aria-label', 'New date');
    const tools = document.createElement('div');
    tools.className = 'tools';
    tools.hidden = true;
    const del = button('Delete', () => {
      // Two taps to delete.
      if (del.textContent === 'Delete') return del.textContent = 'Confirm';
      deleteActivity(a.id).then(() => { hideUndo(); renderToday(); });
    });
    tools.append(picker,
      button('Reschedule', () => picker.value && change(a, { nextDue: picker.value }, 'Moved')),
      button('Edit', () => openForm(a)), del);
    li.append(text, button('Done', () => markDone(a)), more, tools);
    list.append(li);
  }
}

function button(label, onclick) {
  return Object.assign(document.createElement('button'), { type: 'button', textContent: label, className: 'plain', onclick });
}

let previous;
const hideUndo = () => $('undo').hidden = true;
async function change(a, updates, message) {
  previous = a;
  await saveActivity({ ...a, slot: a.slot || a.nextDue, ...updates });
  $('undoText').textContent = `${message}: ${a.name}`;
  $('undo').hidden = false;
  renderToday();
}
$('undoButton').onclick = () => saveActivity(previous).then(() => { hideUndo(); renderToday(); });

function markDone(a) {
  const today = iso(new Date());
  const slot = a.slot || a.nextDue;
  let next = null; // a one-off is finished
  if (a.type === 'every') next = addDays(today, a.every);
  if (a.type === 'weekdays') next = firstDue(a.type, null, a.days, addDays(slot > today ? slot : today, 1));
  change(a, { nextDue: next, slot: next, done: [...(a.done || []), today] }, 'Done');
}

const form = $('form');
function syncFields() {
  const type = form.type.value;
  $('dateField').hidden = type === 'weekdays';
  $('dateLabel').textContent = type === 'every' ? (editing ? 'Next date' : 'Start date') : 'Date';
  $('daysField').hidden = type !== 'weekdays';
  $('everyField').hidden = type !== 'every';
}
form.type.onchange = syncFields;
let editing = null;
function openForm(a) {
  editing = a;
  form.reset();
  form.date.value = a ? a.nextDue : iso(new Date());
  if (a) {
    form.elements.title.value = a.name;
    form.type.value = a.type;
    form.every.value = a.every || 3;
    for (const c of form.querySelectorAll('[name=day]')) c.checked = a.days.includes(Number(c.value));
  }
  $('error').textContent = '';
  syncFields();
  form.hidden = false;
  form.scrollIntoView();
  form.elements.title.focus();
}
$('add').onclick = () => openForm(null);
$('cancel').onclick = () => form.hidden = true;
form.onsubmit = async e => {
  e.preventDefault();
  const name = form.elements.title.value.trim();
  const type = form.type.value;
  const days = [...form.querySelectorAll('[name=day]:checked')].map(c => Number(c.value));
  const every = Number(form.every.value);
  const date = form.date.value;
  let error = '';
  if (!name) error = 'Add a name.';
  else if (type === 'weekdays' && !days.length) error = 'Pick at least one weekday.';
  else if (type !== 'weekdays' && !date) error = 'Pick a date.';
  else if (type === 'every' && !(Number.isInteger(every) && every >= 1)) error = 'Enter a whole number of days.';
  $('error').textContent = error;
  if (error) return;
  const moved = !editing || type !== editing.type ||
    (type === 'weekdays' ? String(days) !== String(editing.days) : date !== editing.nextDue);
  const nextDue = moved ? firstDue(type, date, days) : editing.nextDue;
  await saveActivity({ ...editing, id: editing ? editing.id : Date.now().toString(36), name, type, days, every,
    nextDue, slot: moved ? nextDue : editing.slot || nextDue });
  hideUndo();
  form.hidden = true;
  renderToday();
};
renderToday();

const $ = id => document.getElementById(id);
// Local dates as yyyy-mm-dd (toISOString would use UTC).
const iso = d => `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
const nice = s => new Date(s + 'T00:00').toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' });

function firstDue(type, date, days) {
  if (type !== 'weekdays') return date;
  const d = new Date();
  while (!days.includes(d.getDay())) d.setDate(d.getDate() + 1);
  return iso(d);
}

async function renderToday() {
  const today = iso(new Date());
  const all = (await listActivities()).sort((a, b) => a.nextDue.localeCompare(b.nextDue));
  fill($('due'), all.filter(a => a.nextDue <= today), a => a.nextDue < today ? 'Overdue since ' + nice(a.nextDue) : 'Due today', 'Nothing due today.');
  fill($('later'), all.filter(a => a.nextDue > today), a => nice(a.nextDue), 'Nothing coming up.');
}

function fill(list, items, detail, empty) {
  list.replaceChildren();
  if (!items.length) list.append(Object.assign(document.createElement('li'), { textContent: empty }));
  for (const a of items) {
    const li = document.createElement('li');
    const text = document.createElement('span');
    text.append(a.name, Object.assign(document.createElement('small'), { textContent: detail(a) }));
    const del = Object.assign(document.createElement('button'), { textContent: 'Delete', className: 'plain' });
    del.onclick = () => {
      // Two taps to delete.
      if (del.textContent === 'Delete') return del.textContent = 'Confirm';
      deleteActivity(a.id).then(renderToday);
    };
    li.append(text, del);
    list.append(li);
  }
}

const form = $('form');
function syncFields() {
  const type = form.type.value;
  $('dateField').hidden = type === 'weekdays';
  $('dateLabel').textContent = type === 'every' ? 'Start date' : 'Date';
  $('daysField').hidden = type !== 'weekdays';
  $('everyField').hidden = type !== 'every';
}
form.type.onchange = syncFields;
$('add').onclick = () => {
  form.reset();
  form.date.value = iso(new Date());
  $('error').textContent = '';
  syncFields();
  form.hidden = false;
  form.elements.title.focus();
};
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
  await saveActivity({ id: Date.now().toString(36), name, type, days, every, nextDue: firstDue(type, date, days) });
  form.hidden = true;
  renderToday();
};
renderToday();

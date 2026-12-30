const svg = (w, h, body, extra = '') => `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" aria-hidden="true" ${extra}>${body}</svg>`;
const icon = d => svg(24, 24, d, 'fill="none" stroke="currentColor" stroke-width="1.6"');
const ICONS = {
  Today: '<circle cx="12" cy="12" r="4"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2"/>',
  Treats: '<path d="M20 14A8 8 0 1 1 10 4a7 7 0 0 0 10 10z"/>',
  Workout: '<circle cx="12" cy="12" r="6"/><ellipse cx="12" cy="12" rx="11" ry="3.5" transform="rotate(-20 12 12)"/>',
  Quotes: '<path d="M12 3l2.6 6 6.4.6-4.9 4.3 1.5 6.3L12 17l-5.6 3.2 1.5-6.3L3 9.6 9.4 9z"/>',
  Mission: '<path d="M12 3c4 3 5 8 3 13H9C7 11 8 6 12 3zM9 13l-3 3v3l4-2M15 13l3 3v3l-4-2"/><circle cx="12" cy="10" r="2"/>'
};
const SUBS = { Treats: 'Something to look forward to', Workout: 'Let the sky pick', Quotes: 'A little light', Mission: 'One moment at a time' };
const heading = name => {
  document.querySelector('h1').textContent = name;
  document.querySelector('header p').textContent = SUBS[name] || new Date().toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' });
};
for (const b of document.querySelectorAll('nav button')) {
  const name = b.textContent;
  b.innerHTML = icon(ICONS[name]) + name;
}
// Keeps the header right however a page is opened.
const basicShow = show;
show = name => { basicShow(name); document.body.classList.remove('settings'); heading(name); };
heading('Today');
document.addEventListener('visibilitychange', () => heading(document.querySelector('nav [aria-current]').textContent));

const gear = Object.assign(document.createElement('button'), { id: 'gear', type: 'button', innerHTML: icon('<circle cx="12" cy="12" r="3"/><circle cx="12" cy="12" r="8" stroke-dasharray="3 3.3"/>') });
gear.setAttribute('aria-label', 'Edit lists and backup');
gear.onclick = () => document.body.classList.toggle('settings');
document.querySelector('header').append(gear);

const stars = [[8,9],[31,3],[55,12],[87,6],[94,24],[5,38],[96,52],[10,68],[77,77],[23,88],[64,91]];
document.body.insertAdjacentHTML('afterbegin', `<svg id="sky" aria-hidden="true">${stars.map(([x, y], i) => `<circle cx="${x}%" cy="${y}%" r="1.3"${i % 2 ? '' : ` class="tw" style="animation-delay:${i / 4}s"`}/>`).join('')}</svg>`);

// Stardust on Done, a constellation on Shuffle.
document.addEventListener('click', e => {
  const text = e.target.textContent;
  const constellation = text === 'Shuffle' && e.target.closest('#p-Workout');
  if (text !== 'Done' && !constellation) return;
  const fx = document.createElement('div');
  fx.className = constellation ? 'fx' : 'fx dust';
  const pts = constellation ? [[10,70],[60,30],[110,60],[170,20],[230,65],[290,30]] : [[12,30],[30,8],[58,4],[88,14],[100,42],[86,70],[52,76],[20,62]];
  const dots = pts.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3" fill="#e8c988"/>`).join('');
  fx.innerHTML = svg(constellation ? 300 : 110, 80, (constellation ? `<polyline class="line" fill="none" stroke="#b7b9f5" points="${pts.join(' ')}"/>` : '') + dots);
  fx.style.left = (constellation ? innerWidth / 2 : e.clientX) + 'px';
  fx.style.top = e.clientY + 'px';
  document.body.append(fx);
  setTimeout(() => fx.remove(), 1500);
}, true);

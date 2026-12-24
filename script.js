const YEAR = 2027, KEY = 'savings-game-2027';
const MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December'];
// 52 weeks from 1 Jan; week 52 also covers the last day(s) up to 31 Dec
const weeks = Array.from({length:52}, (_, i) => new Date(YEAR, 0, 1 + i * 7));
const FONTS = ['Nunito','Poppins','Fredoka','Playfair Display','Caveat','Pixelify Sans'];
// background, panels, accent, highlight
const PALETTES = {Classic:['#262626','#ffffff','#ff6464','#ffdd00'], Ocean:['#0d2b45','#f3fbff','#0a7ca8','#7fe3d4'], Forest:['#1e3a2d','#fbf8ee','#2e7a4d','#ffc857'], Berry:['#3a1b49','#fff6fb','#bd2f76','#ffb7d5'], Mint:['#d8f1e6','#ffffff','#d4582f','#8fe3b8'], Night:['#101114','#1d1f24','#ff8f6b','#ffd54f']};
const state = {icon:'💰', start:10, saved:{}, font:'Nunito', colors:[...PALETTES.Classic],
  message:'Nice one! You saved {amount} in week {week}.\nAnother slot filled. Only {left} to go.\n{total} saved so far. Keep it up!'};
try { Object.assign(state, JSON.parse(localStorage.getItem(KEY))); } catch (e) {}

const $ = id => document.getElementById(id);
const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {} };
const money = n => '₹' + n.toLocaleString('en-IN');
const yearTotal = start => start * 1378; // 1 + 2 + ... + 52
const day = d => d.getDate() + ' ' + MONTHS[d.getMonth()].slice(0, 3);
const inMonth = m => [...weeks.keys()].filter(i => weeks[i].getMonth() === m);
const firstEmpty = m => inMonth(m).find(i => !(i in state.saved)) ?? inMonth(m)[0];
const button = (text, on, click) => {
  const b = document.createElement('button');
  b.textContent = text; b.className = on ? 'on' : ''; b.onclick = click;
  return b;
};

let month = new Date().getFullYear() === YEAR ? new Date().getMonth() : 0;
let selected = firstEmpty(month);

function render() {
  $('month').value = month;
  $('title').textContent = MONTHS[month];
  $('slots').replaceChildren(...inMonth(month).map(i => {
    const full = i in state.saved;
    const b = document.createElement('button');
    b.className = 'slot' + (full ? ' full' : '') + (i === selected ? ' sel' : '');
    b.innerHTML = `<span></span>Week ${i + 1}<br>${day(weeks[i])}`;
    b.firstChild.textContent = full ? state.icon : '';
    b.onclick = () => { selected = i; render(); };
    return b;
  }));
  const done = state.saved[selected];
  $('hint').textContent = `Week ${selected + 1}: ` + (done ? `you saved ${money(done)}.` : 'nothing saved yet.');
  $('amount').value = done ?? '';

  const total = Object.values(state.saved).reduce((a, b) => a + b, 0);
  const goal = yearTotal(state.start);
  const percent = Math.min(100, total / goal * 100);
  const left = money(Math.max(0, goal - total)) + ' left to save';
  $('total').textContent = `${money(total)} of ${money(goal)}`;
  $('fill').style.width = percent + '%';
  $('stats').textContent = `${left}, ${Object.keys(state.saved).length} of 52 slots filled`;
  $('icons').replaceChildren(...['💰','🐷','⭐','💎','🌱'].map(icon =>
    button(icon, icon === state.icon, () => { state.icon = icon; keep(); render(); })));

  // chart page
  const a = state.start;
  const amounts = Array.from({length:52}, (_, k) => a * (k + 1));
  const used = new Set(Object.values(state.saved));
  $('start').value = a;
  $('summary').textContent = `52 amounts from ${money(a)} to ${money(a * 52)}. Year total: ${money(goal)}.`;
  $('quick').replaceChildren(...[10, 50, 100, 500].map(n =>
    button(money(n), n === a, () => { state.start = n; keep(); render(); })));
  $('left').textContent = left;
  $('progress').textContent = `${money(total)} saved, ${amounts.filter(v => !used.has(v)).length} amounts still open`;
  $('chart').replaceChildren(...amounts.map(v => button(money(v), used.has(v), () => tick(v))));

  // how it grows page
  $('start2').value = a;
  $('explain').textContent = `In week 1 you save ${money(a)}. Each week after that, you save ${money(a)} more than the week before: ${money(a * 2)} in week 2, ${money(a * 3)} in week 3, and so on up to ${money(a * 52)} in week 52. Year total: ${money(goal)}.`;
  let running = 0;
  $('rows').innerHTML = MONTHS.map((name, m) =>
    `<tr><th>${name}</th><th>Save</th><th>Total</th></tr>` + inMonth(m).map(i => {
      running += a * (i + 1);
      return `<tr><td>Week ${i + 1}, ${day(weeks[i])}</td><td>${money(a * (i + 1))}</td><td>${money(running)}</td></tr>`;
    }).join('')).join('');
}

// Each ticked amount fills one week: this week, or the next empty one
function tick(v) {
  const filled = Object.keys(state.saved).map(Number).filter(i => state.saved[i] === v);
  let week, message;
  if (filled.length) {
    week = Math.max(...filled);
    delete state.saved[week];
    message = `Removed ${money(v)} from week ${week + 1}.`;
  } else {
    const now = Math.floor((Date.now() - weeks[0]) / 6048e5);
    const empty = [...weeks.keys()].filter(i => !(i in state.saved));
    week = empty.find(i => i >= now) ?? empty[0];
    if (week === undefined) { $('note').textContent = 'All 52 weeks are filled. Clear one on the tracker first.'; return; }
    state.saved[week] = v;
    message = `${money(v)} added to week ${week + 1}, ${day(weeks[week])}.`;
  }
  month = weeks[week].getMonth(); selected = week;
  keep(); render();
  $('note').textContent = message;
  if (!filled.length) celebrate(week);
}

function showMonth(m) { month = (m + 12) % 12; selected = firstEmpty(month); render(); }
function setMenu(open) {
  if (open) $('menu').showModal(); else $('menu').close();
  $('burger').setAttribute('aria-expanded', open);
}
function route() {
  const hash = location.hash.slice(1);
  const page = ['growth', 'planner', 'style'].includes(hash) ? hash : 'tracker';
  ['tracker', 'growth', 'planner', 'style'].forEach(p => { $('view-' + p).hidden = p !== page; });
  $('picker').hidden = page !== 'tracker';
  document.querySelectorAll('#menu a').forEach(a => a.setAttribute('aria-current', a.hash === '#' + page ? 'page' : 'false'));
  setMenu(false);
}

MONTHS.forEach((name, i) => $('month').add(new Option(name, i)));
$('month').onchange = e => showMonth(+e.target.value);
$('prev').onclick = () => showMonth(month - 1);
$('next').onclick = () => showMonth(month + 1);
$('burger').onclick = () => setMenu(true);
// close on a link, the close button or a tap outside
$('menu').onclick = e => { if (e.target === $('menu') || e.target.closest('a, #close')) setMenu(false); };
$('menu').onclose = () => $('burger').setAttribute('aria-expanded', false);
$('save').onclick = () => {
  const value = +$('amount').value;
  if (!(value > 0)) { $('hint').textContent = 'Enter an amount above 0, then press Save.'; return; }
  const week = selected;
  state.saved[week] = value;
  selected = inMonth(month).find(i => !(i in state.saved)) ?? selected;
  $('amount').blur(); // closes the phone keyboard before the pop-up
  keep(); render(); celebrate(week);
};
$('amount').onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); $('save').click(); } };
$('clear').onclick = () => { delete state.saved[selected]; keep(); render(); };
$('custom').onchange = e => { const v = e.target.value.trim(); if (v) { state.icon = v; keep(); render(); } };
$('start').onchange = $('start2').onchange = e => { const v = +e.target.value; if (v > 0) state.start = v; keep(); render(); };
// First tap asks, second tap within 4 seconds clears
document.querySelectorAll('.clear-all').forEach(b => {
  let timer;
  const reset = () => { clearTimeout(timer); delete b.dataset.armed; b.textContent = 'Clear all'; };
  b.onclick = () => {
    if (!b.dataset.armed) {
      b.dataset.armed = '1';
      b.textContent = 'Tap again to clear all';
      timer = setTimeout(reset, 4000);
      return;
    }
    reset();
    state.saved = {};
    selected = firstEmpty(month);
    keep(); render();
    $('note').textContent = 'All saved amounts cleared.';
  };
});
function celebrate(week) {
  const total = Object.values(state.saved).reduce((a, b) => a + b, 0);
  const goal = yearTotal(state.start);
  const values = {amount: money(state.saved[week] ?? state.start), week: week + 1, total: money(total), left: money(Math.max(0, goal - total))};
  const lines = state.message.split('\n').filter(line => line.trim());
  $('popText').textContent = (lines[week % lines.length] || 'Saved!').replace(/\{(amount|week|total|left)\}/g, (_, key) => values[key]);
  $('popIcon').textContent = state.icon;
  $('popFill').style.width = Math.min(100, total / goal * 100) + '%';
  $('popSub').textContent = `${money(total)} of ${money(goal)} saved`;
  $('pop').querySelectorAll('.drop').forEach(d => d.remove());
  for (let i = 0; i < 14; i++) {
    const drop = document.createElement('span');
    drop.className = 'drop';
    drop.textContent = state.icon;
    drop.style.left = Math.random() * 90 + '%';
    drop.style.animationDelay = Math.random() * .6 + 's';
    $('pop').append(drop);
  }
  if (!$('pop').open) $('pop').showModal();
}

// Picks dark or light text so any color stays readable
function textOn(hex) {
  const n = parseInt(hex.slice(1), 16);
  return (n >> 16) * .299 + (n >> 8 & 255) * .587 + (n & 255) * .114 > 140 ? '#222222' : '#f5f5f5';
}
function setLook(change = {}) {
  Object.assign(state, change);
  keep();
  const [bg, card, accent, hi] = state.colors;
  const root = document.documentElement.style;
  const vars = {bg, card, accent, hi, ink: textOn(card), 'on-hi': textOn(hi), font: `'${state.font}'`};
  for (const [name, value] of Object.entries(vars)) root.setProperty('--' + name, value);
  root.colorScheme = textOn(card) === '#222222' ? 'light' : 'dark';
  document.querySelector('meta[name=theme-color]').content = bg;
  $('palettes').replaceChildren(...Object.entries(PALETTES).map(([name, c]) =>
    button(name, c.join() === state.colors.join(), () => setLook({colors: [...c]}))));
  $('colors').replaceChildren(...['Background', 'Panels', 'Accent', 'Highlight'].map((name, k) => {
    const label = document.createElement('label');
    const input = document.createElement('input');
    input.type = 'color';
    input.value = state.colors[k];
    input.onchange = () => { state.colors[k] = input.value; setLook(); };
    label.append(name, document.createElement('br'), input);
    return label;
  }));
}

FONTS.forEach(f => $('font').add(new Option(f, f)));
$('font').value = state.font;
$('font').onchange = e => setLook({font: e.target.value});
$('message').value = state.message;
$('message').oninput = e => { state.message = e.target.value; keep(); };
$('preview').onclick = () => celebrate(selected);
$('ok').onclick = () => $('pop').close();
setLook();
// Backup: export everything as a JSON file, or load one back
$('export').onclick = () => {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([JSON.stringify(state, null, 2)], {type: 'application/json'}));
  link.download = 'savings-game-backup.json';
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
};
// Returns only the valid parts of a backup, or null if it isn't one
function readBackup(data) {
  const positive = n => Number.isFinite(n) && n > 0;
  if (!data?.saved || !positive(data.start)) return null;
  if (!Object.entries(data.saved).every(([week, n]) => weeks[week] instanceof Date && positive(n))) return null;
  const clean = {saved: {...data.saved}, start: data.start};
  if (typeof data.icon === 'string' && data.icon) clean.icon = data.icon;
  if (typeof data.message === 'string') clean.message = data.message;
  if (FONTS.includes(data.font)) clean.font = data.font;
  if (Array.isArray(data.colors) && data.colors.length === 4 && data.colors.every(c => /^#[0-9a-f]{6}$/i.test(c))) clean.colors = data.colors;
  return clean;
}
$('import').onclick = () => $('file').click();
$('file').onchange = async e => {
  const file = e.target.files[0];
  e.target.value = ''; // lets you pick the same file again
  if (!file) return;
  let backup = null;
  try { backup = readBackup(JSON.parse(await file.text())); } catch (err) {}
  if (!backup) { $('dataNote').textContent = 'That file isn’t a Savings Game backup. Nothing was changed.'; return; }
  setLook(backup);
  $('message').value = state.message;
  $('font').value = state.font;
  selected = firstEmpty(month);
  render();
  $('dataNote').textContent = `Backup imported. Weeks filled: ${Object.keys(state.saved).length}.`;
};
addEventListener('hashchange', route);
render();
route();
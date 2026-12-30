// Company contacts, confirmed by the owner on 2026-12-30.
const PHONE = '+15705619303', EMAIL = 'firststonepr@gmail.com';
const $ = s => document.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const smsLink = t => `sms:${PHONE}?&body=${encodeURIComponent(t)}`; // "?&" works on both iPhone and Android
const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
$('#year').textContent = new Date().getFullYear();

/* Header and floating button */
const header = $('#top'), fab = $('#fab'), est = $('#estimate');
function onScroll() {
  header.classList.toggle('on', scrollY > 40);
  const r = est.getBoundingClientRect(), s = $('#process').getBoundingClientRect(), busy = s.top < innerHeight * .8 && r.top > 0;
  fab.classList.toggle('on', scrollY > innerHeight * .9 && !busy && (r.top > innerHeight * .7 || r.bottom < innerHeight * .2));
}
addEventListener('scroll', onScroll, { passive: true }); onScroll();

/* Hero: polish the slab with the crescent from the logo */
{
  const hero = $('#hero'), cv = $('#slab'), pad = $('#pad'), text = $('#trytext'), again = $('#again');
  const mask = el('canvas', { width: 320, height: 200 }), m = mask.getContext('2d', { willReadFrequently: true });
  const small = () => innerWidth <= 900;
  const stone = Stone(cv, { dark: true, zoom: 1.7, size: [.46, .46], calm: small() ? 0 : .8, mask });
  let last = null, spin = 0, touched = false, done = false, n = 0;
  const clear = () => { m.globalAlpha = 1; m.fillStyle = '#000'; m.fillRect(0, 0, 320, 200); };
  function place() { if (!stone) return; stone.light = small() ? [.56, .74] : [.74, .52]; stone.size = small() ? [.44, .25] : [.42, .4]; stone.resize(); }
  function stamp(x, y) {
    const w = cv.clientWidth, h = cv.clientHeight, r = Math.max(74, w * .085), rx = r / w * 320, ry = r / h * 200;
    m.save(); m.translate(x / w * 320, y / h * 200); m.scale(rx, ry);
    const g = m.createRadialGradient(0, 0, .15, 0, 0, 1); g.addColorStop(0, 'rgba(255,255,255,.34)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    m.fillStyle = g; m.fillRect(-1, -1, 2, 2); m.restore();
  }
  function rub(x, y) {
    const a = last || [x, y], d = Math.hypot(x - a[0], y - a[1]), k = Math.max(1, Math.ceil(d / 16));
    for (let i = 1; i <= k; i++) stamp(a[0] + (x - a[0]) * i / k, a[1] + (y - a[1]) * i / k);
    last = [x, y]; spin += 6 + d * 1.6; pad.style.transform = `translate(${x}px,${y}px) rotate(${spin}deg)`; hero.classList.add('busy');
    stone.touchMask(); if (touched && ++n % 14 === 0) check();
  }
  function check() {
    const p = m.getImageData(0, 0, 320, 200).data; let s = 0, c = 0; for (let i = 0; i < p.length; i += 4 * 53) { c++; if (p[i] > 150) s++; }
    if (s / c < .5) { text.textContent = `${Math.round(s / c * 100)}% polished`; return; }
    done = true; hero.classList.remove('busy'); text.textContent = 'That’s the shine we’re after'; again.hidden = false; finish();
  }
  function finish() { const t0 = performance.now(), from = stone.polish; (function go(t) { if (!done) return; const k = Math.min(1, (t - t0) / 1100); stone.polish = from + (1 - from) * k; stone.draw(); if (k < 1) requestAnimationFrame(go); })(t0); }
  function demo() { // one pass so people see what the pad does
    const t0 = performance.now(); let q = 0;
    (function go(t) {
      if (touched) return; const k = Math.min(1, (t - t0) / 3000), w = cv.clientWidth, h = cv.clientHeight, s = small();
      for (; q <= k; q += .006) rub(w * (s ? .5 + .4 * Math.sin(q * 15) : .75 + .17 * Math.sin(q * 15)), h * (s ? .08 + .34 * q : .16 + .54 * q));
      if (k < 1) requestAnimationFrame(go); else { hero.classList.remove('busy'); last = null; text.textContent = 'Your turn: polish the rest'; }
    })(t0);
  }
  if (!stone) { $('#try').hidden = true; }
  else {
    clear(); place(); let ow = innerWidth; addEventListener('resize', () => { if (innerWidth !== ow || !small()) { ow = innerWidth; place(); } });
    if (still) { stone.polish = 1; stone.draw(); done = true; $('#try').hidden = true; }
    else {
      setTimeout(demo, 600);
      const at = e => { const r = hero.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
      const base = () => small() ? [.56, .74] : [.74, .52];
      hero.addEventListener('pointermove', e => {
        const [x, y] = at(e), b = base();
        if (done) { stone.light = [b[0] - (x / cv.clientWidth - .5) * .16, b[1] + (y / cv.clientHeight - .5) * .14]; stone.draw(); return; } // the reflection shifts as you move
        if (e.target.closest('a,button')) { hero.classList.remove('busy'); last = null; return; }
        if (!touched) { touched = true; last = null; } rub(x, y);
      });
      for (const ev of ['pointerleave', 'pointercancel', 'pointerup']) hero.addEventListener(ev, () => { last = null; hero.classList.remove('busy'); });
      again.onclick = () => { done = false; stone.polish = 0; clear(); stone.light = base(); stone.touchMask(); again.hidden = true; text.textContent = 'Drag across the stone to polish it'; };
    }
  }
}

/* Videos play muted while on screen, until the visitor pauses them */
if (!still) $$('.shots video').forEach(v => {
  let auto = false, seen = false, stop = false;
  v.addEventListener('pause', () => { if (!auto && seen) stop = true; auto = false; });
  v.addEventListener('play', () => { stop = false; });
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen) { if (!stop) v.play().catch(() => {}); } else if (!v.paused) { auto = true; v.pause(); } }, { threshold: .4 }).observe(v);
});

/* Photos open large */
{ const dlg = $('#dlg'), im = dlg.querySelector('img');
  $$('[data-photo]').forEach(b => b.onclick = () => { const s = b.querySelector('img'); im.src = s.src; im.alt = s.alt; dlg.showModal(); });
  dlg.onclick = e => { if (e.target !== im) dlg.close(); }; }

/* Process: stages taken from the company's own written estimates */
const STAGES = [
  ['220', 'First wet diamond', 'Takes off the worn top layer, with the scratches and dull spots in it. Little shine yet.', .1],
  ['800', 'Second diamond', 'The marks from the first pass get smoothed out and light starts to spread.', .42],
  ['1600', 'Third diamond', 'The color gets deeper and the veins stand out.', .66],
  ['3000', 'Last diamond', 'The surface turns smooth and the shine comes through.', .86],
  ['Polish', 'Wet compound, then buff', 'A polishing compound brings up the full shine. Then the stone is cleaned and buffed.', 1],
  ['Seal', 'Impregnating sealer', 'Sinks into the stone to protect it from stains. The look stays natural.', 1]
];
{
  const dial = $('#dial'), grit = $('#grit'), ticks = $('#ticks'), cv = $('#sample');
  STAGES.forEach(s => ticks.append(el('span', { textContent: s[0] })));
  const stone = Stone(cv, { zoom: 1.9, size: [.34, .33] }); let target = 0, raf = 0;
  if (stone) { stone.light = [.54, .54]; addEventListener('resize', () => stone.resize()); }
  const ease = () => { raf = 0; const d = target - stone.polish; stone.polish = still || Math.abs(d) < .004 ? target : stone.polish + d * .09; stone.draw(); if (stone.polish !== target) raf = requestAnimationFrame(ease); };
  function set() {
    const i = +dial.value, [a, b, c, p] = STAGES[i]; grit.textContent = a; grit.classList.toggle('word', isNaN(a)); $('#gname').textContent = b; $('#gtext').textContent = c;
    dial.setAttribute('aria-valuetext', isNaN(a) ? `${a}. ${b}` : `${a} grit. ${b}`); [...ticks.children].forEach((t, k) => t.classList.toggle('on', k === i));
    if (stone) { target = p; if (!raf) raf = requestAnimationFrame(ease); }
  }
  let auto = 0; const stop = () => clearInterval(auto);
  dial.oninput = () => { stop(); set(); }; dial.addEventListener('pointerdown', stop); set();
  cv.addEventListener('pointermove', e => { if (!stone || still) return; const r = cv.getBoundingClientRect(); stone.light = [.54 - ((e.clientX - r.left) / r.width - .5) * .3, .54 + ((e.clientY - r.top) / r.height - .5) * .3]; stone.draw(); });
  if (!still) { const o = new IntersectionObserver(([e]) => { if (!e.isIntersecting) return; o.disconnect(); auto = setInterval(() => { dial.value = +dial.value + 1; set(); if (+dial.value >= 4) stop(); }, 1500); }, { threshold: .5 }); o.observe(dial); }
}

/* Services: each one opens the form with the right boxes ticked */
const SERVICES = [
  ['Marble floors', 'Restoration and polishing for a single room, a whole house or a common area.', ['Floor'], ['Dull or worn']],
  ['Countertops and vanities', 'Marble and granite. Worn, matte or scratched tops brought back to a polish.', ['Countertop'], ['Dull or worn']],
  ['Cracks, chips and holes', 'Filled with a color-matched product, then polished level with the stone.', [], ['Cracks, chips or holes']],
  ['Grout', 'Lines cleaned, or old grout taken out and replaced. Yellow stains removed.', [], ['Bad grout']],
  ['Sealing', 'An impregnating sealer against stains, with a natural finish.', [], ['Needs sealing']],
  ['Terrazzo and regular upkeep', 'Terrazzo repair, and scheduled maintenance that keeps a restored floor looking restored.', ['Floor'], ['Regular upkeep']]
];
SERVICES.forEach(([n, t, s, p]) => { const b = el('button', { type: 'button' }, el('b', { textContent: n }), el('span', { textContent: t }), el('em', { textContent: 'Start an estimate' })); b.onclick = () => openEstimate(s, p); $('#list').append(el('li', {}, b)); });

/* Estimate form */
const form = $('#form'), sets = $$('fieldset', form), err = $('#err');
$$('[data-n]').forEach(d => d.append(...d.dataset.o.split('|').map(v => el('label', {}, el('input', { type: d.dataset.t, name: d.dataset.n, value: v }), el('span', { textContent: v })))));
$('#today').textContent = new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
let step = 0;
const val = n => new FormData(form).getAll(n).map(x => x.trim()).filter(Boolean).join(', ');
function go(i, focus) {
  step = i; err.textContent = ''; sets.forEach((f, k) => f.hidden = k !== i);
  $$('.bar li').forEach((b, k) => { b.classList.toggle('f', k <= i); b.firstChild.disabled = k >= i; k === i ? b.setAttribute('aria-current', 'step') : b.removeAttribute('aria-current'); });
  $('#back').hidden = i === 0; $('#next').hidden = i === 2; for (const id of ['#send', '#mail', '#note']) $(id).hidden = i !== 2;
  if (focus) { sets[i].querySelector('legend').focus({ preventScroll: true }); if (form.getBoundingClientRect().top < 0) form.scrollIntoView(); }
}
const rows = () => [['Surface', val('surface')], ['Problem', val('problem')], ['Place', val('place')], ['Location', [val('city'), val('zip')].filter(Boolean).join(', ')], ['Size', val('area') && val('area').replace(/\s*(sq\.?\s*ft\.?|square feet)$/i, '') + ' sq ft'], ['Details', val('details')], ['Name', val('name')], ['Phone', val('phone')], ['Email', val('email')]];
const message = () => 'Hi! I would like a free estimate for my stone.\n\n' + rows().filter(r => r[1]).map(r => r.join(': ')).join('\n');
const dds = rows().map(([k]) => { const dd = el('dd'); $('#rows').append(el('div', {}, el('dt', { textContent: k }), dd)); return dd; });
function preview() { rows().forEach(([, v], i) => { const d = dds[i], old = d.textContent; if (old === v) return; d.textContent = v; if (!old) { d.classList.remove('new'); void d.offsetWidth; d.classList.add('new'); } }); }
function valid(i) {
  if (i === 0 && !val('surface')) { err.textContent = 'Choose at least one surface to continue.'; return false; }
  const bad = $$('input,textarea', sets[i]).filter(x => !/radio|checkbox/.test(x.type)).filter(x => { x.value = x.value.trim(); const b = !x.checkValidity() || (x.id === 'phone' && x.value.replace(/\D/g, '').length < 10); x.classList.toggle('bad', b); x.setAttribute('aria-invalid', b); return b; });
  if (!bad.length) return true;
  err.textContent = { city: 'Enter your city.', zip: 'Enter a 5-digit ZIP code.', name: 'Enter your name.', phone: 'Enter a phone number with area code.', email: 'Check your email address, or leave it blank.' }[bad[0].id] || 'Check this field.';
  bad[0].focus(); return false;
}
function openEstimate(surface = [], problem = []) {
  if (!$('#ok').hidden) reset();
  $$('[name=surface]').forEach(x => { if (surface.includes(x.value)) x.checked = true; }); $$('[name=problem]').forEach(x => { if (problem.includes(x.value)) x.checked = true; });
  go(0); preview(); est.scrollIntoView();
}
function reset() { form.reset(); $('#ok').hidden = true; form.hidden = false; go(0); preview(); }
form.addEventListener('input', e => { preview(); e.target.classList.remove('bad'); e.target.removeAttribute('aria-invalid'); err.textContent = ''; });
$('#next').onclick = () => { if (valid(step)) go(step + 1, true); };
$('#back').onclick = () => go(step - 1, true);
$$('.bar button').forEach((b, k) => b.onclick = () => go(k, true));
$('#phone').addEventListener('input', e => { const t = e.target, d = t.value.replace(/\D/g, ''); if (t.selectionStart !== t.value.length || t.value.trim().startsWith('+') || e.inputType?.startsWith('delete') || d.length > 10) return; t.value = d.length > 6 ? `(${d.slice(0, 3)}) ${d.slice(3, 6)}-${d.slice(6)}` : d.length > 3 ? `(${d.slice(0, 3)}) ${d.slice(3)}` : d; preview(); });
$('#new').onclick = () => { reset(); sets[0].querySelector('legend').focus(); };
$('#copy').onclick = async e => { try { await navigator.clipboard.writeText(message()); e.target.textContent = 'Copied'; } catch { e.target.textContent = 'Could not copy'; } setTimeout(() => e.target.textContent = 'Copy the request', 2500); };
form.onsubmit = e => {
  e.preventDefault(); if (step < 2) { $('#next').click(); return; }
  for (let i = 0; i < 3; i++) if (!valid(i)) { const t = err.textContent; if (i !== 2) { go(i); err.textContent = t; } return; }
  const mail = e.submitter?.value === 'mail';
  const link = mail ? `mailto:${EMAIL}?subject=${encodeURIComponent('Estimate request: ' + val('name') + ', ' + val('city'))}&body=${encodeURIComponent(message().replace(/\n/g, '\r\n'))}` : smsLink(message());
  const a = $('#okopen'); a.href = link; a.click();
  $('#oktitle').textContent = 'One tap left';
  $('#oktext').textContent = mail ? `Your email app should be open with the request written. Tap send there. If nothing opened, copy the request and email it to ${EMAIL}.` : 'Your messages app should be open with the request written. Tap send there, and add photos of the stone if you have them. If nothing opened, copy the request and text it to (570) 561-9303, or go back and send it by email.';
  form.hidden = true; $('#ok').hidden = false; $('#ok').focus();
};
go(0); preview();

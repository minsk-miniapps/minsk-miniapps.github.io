{
  const $ = id => document.getElementById(id);
  const by = Object.fromEntries(GOODS.map(g => [g.id, g]));
  const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const nf = n => n.toLocaleString('ru-RU').replace(/\s/g, '\u00a0');
  // Цена со знаком белорусского рубля: rub для текста, big для крупного узкого шрифта, byn там, где картинку вставить нельзя
  const sign = d => `<svg class="byn${d ? ' d' : ''}" role="img" aria-label="белорусских рублей"><use href="#byn${d ? '-d' : ''}"/></svg>`;
  const rub = n => `<span class="nb">${nf(n)}${sign()}</span>`, big = n => `<span class="nb">${nf(n)}${sign(1)}</span>`, byn = n => nf(n) + '\u00a0BYN';
  const pic = f => `img/${f}.webp`;
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const plural = (n, a, b, c) => { const d = n % 10, h = n % 100; return d === 1 && h !== 11 ? a : d > 1 && d < 5 && (h < 12 || h > 14) ? b : c; };
  const uniq = a => [...new Set(a)];
  const store = { get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* без сохранения */ } } };

  const lead = g => g.v.find(v => g.img[v[0]] !== undefined) || g.v[0]; // вариант с фотографии
  const from = g => Math.min(...g.v.map(v => v[3]));
  const photo = (g, color) => g.img[color] ?? Object.values(g.img)[0];
  const tint = (g, color) => g.tint?.[color] || [g.bg, g.ink];
  const vtext = v => [v[1], v[2], v[0]].filter(Boolean).join(', ');
  const hdr = $('hdr');

  /* ---------- Звезда логотипа как маска: новый цвет раскрывается из нажатой точки ---------- */
  const starPoly = (x, y, r) => Array.from({ length: 10 }, (_, i) => {
    const t = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r * .42 : r;
    return `${(x + q * Math.cos(t)).toFixed(1)}px ${(y + q * Math.sin(t)).toFixed(1)}px`;
  }).join(',');
  function wipe(host, wall, color, origin) {
    if (calm || !wall.animate) { wall.style.setProperty('--c', color); return Promise.resolve(); }
    const r = host.getBoundingClientRect(), o = origin?.getBoundingClientRect();
    const x = o ? o.left + o.width / 2 - r.left : r.width / 2, y = o ? o.top + o.height / 2 - r.top : r.height * .8;
    const w = wall.cloneNode(); w.removeAttribute('id'); w.style.setProperty('--c', color); wall.after(w);
    const R = Math.hypot(r.width, r.height, x - r.width / 2) * 2.6;
    return w.animate({ clipPath: [`polygon(${starPoly(x, y, 4)})`, `polygon(${starPoly(x, y, R)})`] }, { duration: 820, easing: 'cubic-bezier(.55,.05,.35,1)', fill: 'both' })
      .finished.catch(() => {}).then(() => { wall.style.setProperty('--c', color); w.remove(); });
  }

  /* ---------- Витрина на главной ---------- */
  const el = { stage: $('stage'), wall: $('wall'), dev: $('dev'), refl: $('refl'), a: $('nm-a'), b: $('nm-b'), o: $('nm-o'), over: $('over') };
  let cur = 2, look = 0, busy = null;

  function fit() {
    const s = STAGE[cur], box = $('scene').getBoundingClientRect(), wide = innerWidth >= 960;
    if (!box.width) return;
    const g = document.createElement('canvas').getContext('2d');
    g.font = '800 200px "Sofia Sans Extra Condensed"';
    const w = Math.max(g.measureText(s.a).width, g.measureText(s.b).width) / 200;
    const size = Math.min((wide ? box.width * (s.k || .35) : box.width * .6) / w, box.height * (wide ? .4 : .34));
    el.stage.style.setProperty('--fs', size.toFixed(1) + 'px');
    // контур телефона для надписи, которая его пересекает
    const d = el.dev, k = d.naturalWidth / d.naturalHeight || .82, w0 = Math.min(d.offsetWidth, d.offsetHeight * k), h0 = w0 / k, m = el.over.style;
    const x0 = d.offsetLeft + (d.offsetWidth - w0) / 2, y0 = d.offsetTop + d.offsetHeight - h0;
    m.webkitMaskImage = m.maskImage = `url("${d.src}")`; m.webkitMaskSize = m.maskSize = `${w0}px ${h0}px`; m.webkitMaskPosition = m.maskPosition = `${x0}px ${y0}px`;
    // пол начинается чуть выше основания телефона
    const st = el.stage.getBoundingClientRect();
    if (wide) el.stage.style.removeProperty('--floor'); else el.stage.style.setProperty('--floor', Math.round(st.bottom - box.bottom + box.height * .1) + 'px');
  }

  function drawStage() {
    const s = STAGE[cur], g = by[s.id], [color, bg, ink, over = '#fff'] = s.looks[look], v = g.v.find(x => x[0] === color);
    el.stage.style.setProperty('--ink', ink); el.stage.style.setProperty('--c', bg); el.stage.style.setProperty('--over', over);
    el.stage.dataset.id = s.id; hdr.style.setProperty('--ink', ink);
    el.a.textContent = s.a; el.b.textContent = el.o.textContent = s.b;
    el.dev.src = el.refl.src = pic(photo(g, color)); el.dev.alt = `${g.name}, ${color}`; fit();
    $('st-name').textContent = g.name; $('st-fact').textContent = s.fact;
    $('st-price').innerHTML = big(v[3]); $('st-what').textContent = `В наличии: ${vtext(v)}`;
    $('st-more').href = '#' + s.id; $('st-more').setAttribute('aria-label', 'Подробнее: ' + g.name);
    $('looks').innerHTML = s.looks.length > 1 ? s.looks.map((l, i) => `<button aria-pressed="${i === look}" data-look="${i}"><i style="background:${COLORS[l[0]]}"></i>${l[0]}</button>`).join('') : '';
    [...$('stars').children].forEach((b, i) => { b.style.setProperty('--s', [1, .64, .46, .36, .3][Math.abs(i - cur)]); b.setAttribute('aria-pressed', i === cur); });
  }

  async function show(i, l, origin) {
    i = (i + STAGE.length) % STAGE.length;
    if (i === cur && l === look) return;
    const token = busy = {}, next = STAGE[i].looks[l], same = i === cur, dir = i >= cur ? 1 : -1;
    const im = new Image(); im.src = pic(photo(by[STAGE[i].id], next[0]));
    try { await im.decode(); } catch { /* покажем как есть */ }
    if (busy !== token) return;
    cur = i; look = l;
    if (calm || !el.wall.animate) { el.wall.style.setProperty('--c', next[1]); drawStage(); return; }
    wipe(el.stage, el.wall, next[1], origin);
    const out = { duration: 200, easing: 'ease-in', fill: 'both' }, inn = { duration: 560, easing: 'cubic-bezier(.16,1,.3,1)', fill: 'both' };
    const parts = [el.dev, el.refl, el.over, ...(same ? [] : [el.a, el.b])], text = p => p === el.a || p === el.b;
    await Promise.all(parts.map(p => p.animate({ opacity: [1, 0], translate: ['0 0', `${text(p) ? -dir * 40 : 0}px 0`] }, out).finished)).catch(() => {});
    drawStage();
    parts.forEach(p => {
      p.getAnimations().forEach(q => q.cancel());
      if (p === el.over) { p.animate({ opacity: [0, 0, 1] }, { duration: 620, fill: 'both' }); return; }
      p.animate({ opacity: [0, 1], translate: [text(p) ? `${p === el.b ? 60 : -60}px 0` : '0 46px', '0 0'] }, inn);
    });
  }

  $('stars').innerHTML = STAGE.map((s, i) => `<button data-i="${i}" aria-label="${by[s.id].name}" title="${by[s.id].name}"><svg><use href="#star"/></svg></button>`).join('');
  $('stars').onclick = e => { const b = e.target.closest('button'); if (b) show(+b.dataset.i, 0, b); };
  $('looks').onclick = e => { const b = e.target.closest('button'); if (b) show(cur, +b.dataset.look, b); };
  el.stage.addEventListener('keydown', e => { if (e.target.closest('#stars') && /^Arrow(Left|Right)$/.test(e.key)) { const n = (cur + (e.key === 'ArrowRight' ? 1 : 4)) % 5; show(n, 0, $('stars').children[n]); $('stars').children[n].focus(); } });
  let sx = null, swiped = false;
  $('scene').addEventListener('pointerdown', e => { sx = e.clientX; swiped = false; });
  addEventListener('pointerup', e => { if (sx === null) return; const d = e.clientX - sx; sx = null; if (Math.abs(d) > 50) { swiped = true; const n = (cur + (d < 0 ? 1 : 4)) % 5; show(n, 0, $('stars').children[n]); } });
  if (!calm && matchMedia('(hover:hover)').matches) el.stage.addEventListener('pointermove', e => {
    el.stage.style.setProperty('--px', (e.clientX / innerWidth - .5).toFixed(3)); el.stage.style.setProperty('--py', (e.clientY / innerHeight - .5).toFixed(3));
  });
  const stageVariant = () => { const s = STAGE[cur], g = by[s.id]; return [g, g.v.findIndex(v => v[0] === s.looks[look][0])]; };
  $('st-buy').onclick = () => { const [g, i] = stageVariant(); add(g.id, i); };
  $('st-more').onclick = () => { const [g, i] = stageVariant(); picked[g.id] = i; flying = el.dev; };
  $('dev').onclick = () => { if (!swiped) $('st-more').click(); };
  el.dev.addEventListener('load', fit); addEventListener('resize', fit);
  document.fonts?.ready.then(fit); document.fonts?.load('800 100px "Sofia Sans Extra Condensed"').then(fit, () => {});

  const CATS = TYPES.slice(1), kin = t => GOODS.filter(g => t === 'all' || g.type === t);
  $('cats').innerHTML = CATS.map(([t, h, n, id]) => `<a href="#${h}"><img src="${pic(photo(by[id], lead(by[id])[0]))}" alt="" style="--h:${by[id].h}"><span><b>${n}</b>от ${rub(Math.min(...kin(t).map(from)))}</span></a>`).join('');
  $('menu-c').innerHTML = CATS.map(([, h, n]) => `<a href="#${h}">${n}</a>`).join('');

  /* ---------- Каталог ---------- */
  const MAX = 8500, state = { type: 'all', brand: '', sort: 'pick', max: MAX, page: 0 };
  const KIND = { phone: 'смартфон', audio: 'наушники', watch: 'умные часы', tablet: 'планшет', laptop: 'ноутбук' };
  $('types').innerHTML = TYPES.map(([t, h, n]) => `<a href="#${h}" data-t="${t}">${t === 'all' ? 'Всё' : n}</a>`).join('');

  const cell = g => {
    const v = lead(g), p = from(g), many = uniq(g.v.map(x => x[3])).length > 1, colors = uniq(g.v.map(x => x[0]).filter(Boolean)), mem = uniq(g.v.map(x => x[1]).filter(Boolean));
    return `<article class="cell" data-id="${g.id}" data-p="${p}">
      <a class="thing" href="#${g.id}" tabindex="-1" aria-hidden="true"><img src="${pic(photo(g, v[0]))}" alt="" loading="lazy" style="--h:${g.h}"></a>
      <div class="edge"></div>
      <div class="card">
        <h3><a href="#${g.id}">${g.name}</a></h3>
        <p class="sub">${mem.length ? (mem.length > 1 ? `${mem[0]} – ${mem.at(-1)}`.replace(/ (ГБ|ТБ) – (.+) \1$/, '–$2 $1') : mem[0]) : g.spec[0]?.[1] || KIND[g.type]}${g.gift ? ' <em>+ подарок</em>' : ''}</p>
        ${colors.length > 1 ? `<p class="cl" aria-label="Цвета: ${colors.join(', ')}">${colors.map(c => `<i style="background:${COLORS[c]}" title="${c}"></i>`).join('')}</p>` : `<p class="cl">${g.old ? `<s>${rub(g.old)}</s>` : ''}</p>`}
        <div class="pr${g.old ? ' sale' : ''}"><b>${many ? '<small>от</small> ' : ''}${big(p)}</b></div>
        ${g.v.length > 1 ? `<a class="btn add" href="#${g.id}" aria-label="Выбрать ${g.name}">Выбрать</a>` : `<button class="btn add" data-add aria-label="${g.name}, в корзину">В корзину</button>`}
      </div>
    </article>`;
  };
  const pool = () => kin(state.type).filter(g => !state.brand || g.brand === state.brand);
  function list() {
    const r = pool().filter(g => from(g) <= state.max);
    return state.sort === 'up' ? r.sort((a, b) => from(a) - from(b)) : state.sort === 'down' ? r.sort((a, b) => from(b) - from(a)) : r;
  }
  function fill(box) { // полка тянется до края экрана, даже если товаров не хватает на ряд
    const c = getComputedStyle(box).gridTemplateColumns.split(' ').length, n = box.querySelectorAll('.cell').length;
    box.querySelectorAll('.void').forEach(x => x.remove());
    if (n) for (let i = 0; i < (c - n % c) % c; i++) box.insertAdjacentHTML('beforeend', '<div class="void"><span></span><div class="edge"></div></div>');
  }
  const count = n => { $('found').textContent = `${n} ${plural(n, 'модель', 'модели', 'моделей')} на полке`; };
  function paint() {
    const r = list(), c = getComputedStyle($('shelves')).gridTemplateColumns.split(' ').length || 5, per = c > 3 ? c * 3 : 12, pages = Math.ceil(r.length / per);
    state.page = Math.min(state.page, Math.max(pages - 1, 0));
    $('pager').innerHTML = pages > 1 ? Array.from({ length: pages }, (_, i) => `<button data-n="${i}" aria-label="Страница ${i + 1}" ${i === state.page ? 'aria-current="page"' : ''}>${i + 1}</button>`).join('') : '';
    $('shelves').innerHTML = r.length ? r.slice(state.page * per, (state.page + 1) * per).map(cell).join('') : '<p class="none">За эти деньги на полке пока пусто. Поднимите бюджет или выберите другой бренд.</p>';
    fill($('shelves')); count(r.length);
  }
  function marks() { // каждая модель стоит на линейке у своей цены; шаг подписей и столбиков зависит от ширины
    const w = $('ticks').clientWidth, dot = innerWidth <= 620 ? 8 : 12; if (!w) return;
    const step = [1000, 2000, 4000].find(s => w * s / MAX >= 62) || 4000;
    $('ticks').innerHTML = Array.from({ length: Math.floor(MAX / step) + 1 }, (_, i) => `<span style="--x:${i * step / MAX}">${nf(i * step)}</span>`).join('');
    const bin = (dot + 2) / w * MAX, stacks = {};
    $('dots').innerHTML = pool().sort((a, b) => from(a) - from(b)).map(g => {
      const p = from(g), k = Math.round(p / bin); stacks[k] = (stacks[k] ?? -1) + 1;
      return `<i data-p="${p}" class="${p > state.max ? 'off' : ''}" title="${g.name}, ${byn(p)}" style="--x:${(k * bin / MAX).toFixed(4)};--y:${stacks[k]};--c:${COLORS[lead(g)[0]] || '#c9ccd3'}"></i>`;
    }).join('');
    $('dots').parentElement.style.setProperty('--rows', Math.max(1, ...Object.values(stacks).map(n => n + 1)));
  }
  function slide() {
    const v = state.max = +$('budget').value;
    $('upto').textContent = nf(v); $('budget').style.setProperty('--v', v / MAX);
    document.querySelectorAll('#dots i,#shelves .cell').forEach(d => d.classList.toggle('off', +d.dataset.p > v));
    count(list().length);
  }
  const vt = (kind, fn) => {
    if (!document.startViewTransition || calm) { fn(); return null; }
    document.documentElement.dataset.vt = kind;
    const t = document.startViewTransition(fn); t.finished.finally(() => { delete document.documentElement.dataset.vt; }); return t;
  };
  const name = on => $('shelves').querySelectorAll('.cell').forEach(c => { c.style.viewTransitionName = on ? 'c-' + c.dataset.id : ''; });
  const shift = () => { name(true); const t = vt('filter', () => { paint(); name(true); }); t ? t.finished.finally(() => name(false)) : name(false); };
  $('budget').addEventListener('input', slide);
  $('budget').addEventListener('change', () => { state.page = 0; shift(); });
  $('pager').onclick = e => { const b = e.target.closest('button'); if (!b) return; state.page = +b.dataset.n; vt('page', () => { paint(); scrollTo({ top: $('shelves').getBoundingClientRect().top + scrollY - 90, behavior: 'instant' }); }); $('pager').querySelector('[aria-current]')?.focus({ preventScroll: true }); };
  $('brand').onchange = e => { state.brand = e.target.value; state.page = 0; marks(); slide(); shift(); };
  $('sort').onchange = e => { state.sort = e.target.value; state.page = 0; shift(); };
  function openCatalog(t) {
    if (t !== state.type) { state.type = t; state.brand = ''; state.page = 0; }
    const row = TYPES.find(x => x[0] === t);
    $('cat-t').textContent = row[2];
    [...$('types').children].forEach(a => a.dataset.t === t ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
    $('brand').innerHTML = '<option value="">любой</option>' + uniq(kin(t).map(g => g.brand)).sort((a, b) => a.localeCompare(b, 'ru')).map(b => `<option${b === state.brand ? ' selected' : ''}>${b}</option>`).join('');
    marks(); slide(); paint();
    return row[2];
  }
  const shelfWatch = new ResizeObserver(es => es.forEach(e => fill(e.target)));
  shelfWatch.observe($('shelves'));
  const rulerWatch = new ResizeObserver(marks);
  rulerWatch.observe($('ticks'));

  /* ---------- Страница товара ---------- */
  const picked = {}; let pg = null;
  function openProduct(id) {
    pg = by[id]; const [bg] = tint(pg, pg.v[picked[id] ??= pg.v.indexOf(lead(pg))][0]);
    const near = GOODS.filter(g => g !== pg && g.type === pg.type).sort((a, b) => Math.abs(from(a) - from(pg)) - Math.abs(from(b) - from(pg))).slice(0, 5);
    const more = near.length > 2 ? near : GOODS.filter(g => g !== pg && g.brand === pg.brand).slice(0, 5);
    const cat = TYPES.find(t => t[0] === pg.type);
    $('product').innerHTML = `
      <div class="prod">
        <div class="ps" id="ps"><div class="wall" id="pw" style="--c:${bg}"></div><img id="pi" alt=""><img id="pr" class="prefl" alt="" aria-hidden="true"><p id="pnote"></p></div>
        <div class="info"><p class="crumb"><a href="#${cat[1]}">${cat[2]}</a></p><h1 tabindex="-1">${pg.name}</h1><div id="pb"></div></div>
      </div>
      ${more.length ? `<section class="more"><h2 class="wrap">${near.length > 2 ? 'Рядом по цене' : `Ещё от ${pg.brand}`}</h2><div class="shelves" id="near">${more.map(cell).join('')}</div></section>` : ''}
      <div class="stick" id="stick"></div>`;
    drawProduct();
    if ($('near')) { fill($('near')); shelfWatch.observe($('near')); }
    return pg.name;
  }
  function drawProduct() {
    const g = pg, i = picked[g.id], v = g.v[i], colors = uniq(g.v.map(x => x[0]).filter(Boolean)), mems = uniq(g.v.map(x => x[1]).filter(Boolean)), sims = uniq(g.v.map(x => x[2]).filter(Boolean));
    const score = x => (x[0] === v[0]) * 2 + (x[1] === v[1]) * 2 + (x[2] === v[2]);
    const best = (k, val) => g.v.map((x, j) => [x, j]).filter(([x]) => x[k] === val).sort((a, b) => score(b[0]) - score(a[0]))[0][1];
    const exact = (k, val) => g.v.some(x => x[k] === val && [0, 1, 2].every(j => j === k || x[j] === v[j]));
    const opts = (k, arr, title, body) => arr.length > 1 ? `<fieldset><legend>${title}: <b>${v[k]}</b></legend><div class="ops">${arr.map(o => `<button type="button" aria-pressed="${o === v[k]}" data-v="${best(k, o)}" class="${exact(k, o) ? '' : 'far'}">${body(o)}</button>`).join('')}</div></fieldset>` : '';
    const real = g.img[v[0]] !== undefined, shown = Object.keys(g.img)[0], src = pic(photo(g, v[0])), ink = tint(g, v[0])[1];
    if ($('pi').getAttribute('src') !== src) $('pi').src = $('pr').src = src;
    $('pi').alt = g.name + (shown ? ', ' + (real ? v[0] : shown) : ''); $('pi').className = 'k-' + g.type;  $('pr').className = 'prefl k-' + g.type;
    $('pnote').textContent = real ? '' : `На фото ${shown}, ваш выбор: ${v[0]}`; $('pnote').style.color = ink;
    const rows = [['Бренд', g.brand], ...g.spec, ...(mems.length && g.type !== 'watch' ? [['Встроенная память', mems.join(', ')]] : []), ...(colors.length === 1 ? [['Цвет', colors[0]]] : [])];
    $('pb').innerHTML = `
      ${opts(0, colors, 'Цвет', o => `<i style="background:${COLORS[o]}"></i>${o}`)}
      ${opts(1, mems, g.type === 'watch' ? 'Размер ремешка' : 'Память', o => o)}
      ${opts(2, sims, 'SIM', o => o)}
      <div class="pline"><p class="pbig${g.old ? ' sale' : ''}">${big(v[3])}</p><p>${g.old ? `<s>${rub(g.old)}</s><br>` : ''}${v[4] ? 'Скоро в продаже' : 'Есть в наличии'}</p></div>
      ${v[4] ? '<a class="btn main wide" href="#contacts">Спросить о поступлении</a>' : '<button class="btn main wide" data-buy>В корзину</button>'}
      <ul class="perks">
        ${g.gift ? '<li>Защитное стекло HD Glass 5D и чехол в подарок</li>' : ''}
        <li>${nextText()}, ${v[3] < 300 ? rub(15) : 'бесплатно'}</li>
        <li>Проверите при курьере, потом оплатите</li>
      </ul>
      <dl>${rows.map(s => `<div><dt>${s[0]}</dt><dd>${s[1]}</dd></div>`).join('')}</dl>`;
    $('stick').innerHTML = `<b>${big(v[3])}</b>${v[4] ? '<a class="btn main" href="#contacts">Спросить</a>' : '<button class="btn main" data-buy>В корзину</button>'}`;
  }
  $('product').addEventListener('click', e => {
    const o = e.target.closest('[data-v]');
    if (o) {
      const was = tint(pg, pg.v[picked[pg.id]][0])[0]; picked[pg.id] = +o.dataset.v;
      const now = tint(pg, pg.v[picked[pg.id]][0])[0]; if (now !== was) wipe($('ps'), $('pw'), now, o);
      drawProduct(); $('pb').querySelector(`[data-v="${picked[pg.id]}"][aria-pressed=true]`)?.focus({ preventScroll: true });
    } else if (e.target.closest('[data-buy]')) add(pg.id, picked[pg.id]);
  });
  // ссылки и кнопки на любой полке
  $('main').addEventListener('click', e => {
    const c = e.target.closest('.cell'); if (!c) return;
    if (e.target.closest('[data-add]')) add(c.dataset.id, 0);
    else if (e.target.closest('a')) { delete picked[c.dataset.id]; flying = c.querySelector('.thing img'); }
  });

  /* ---------- Корзина ---------- */
  let cart = (store.get('5zv-cart') || []).filter(x => by[x.id]?.v[x.i]), hideAdded;
  const sum = () => cart.reduce((s, x) => s + by[x.id].v[x.i][3] * x.n, 0);
  function add(id, i) {
    const x = cart.find(c => c.id === id && c.i === i), g = by[id]; x ? x.n++ : cart.push({ id, i, n: 1 });
    $('done').hidden = true; saveCart();
    const a = $('added'); a.hidden = false;
    a.innerHTML = `<span class="th" style="background:${tint(g, g.v[i][0])[0]}"><img src="${pic(photo(g, g.v[i][0]))}" alt=""></span><p><b>${g.name}</b> в корзине</p><a class="btn main" href="#cart">Оформить</a><button class="ic" aria-label="Закрыть"><svg><use href="#i-x"/></svg></button>`;
    clearTimeout(hideAdded); hideAdded = setTimeout(() => { a.hidden = true; }, 7000);
  }
  $('added').onclick = e => { if (e.target.closest('button,a')) $('added').hidden = true; };
  function saveCart() { store.set('5zv-cart', cart); drawCart(); }
  function drawCart() {
    const n = cart.reduce((s, x) => s + x.n, 0), b = $('cart-n'); b.hidden = !n; b.textContent = n; $('cart-link').setAttribute('aria-label', n ? `Корзина, товаров: ${n}` : 'Корзина');
    $('order').hidden = !$('done').hidden; $('cart-side').hidden = !n;
    if (!n) { $('cart-in').innerHTML = '<p class="empty">Пока пусто. Выберите что-нибудь на полках, и товар появится здесь.</p><a class="btn main" href="#catalog">Открыть каталог</a>'; return; }
    const s = sum(), d = s < 300 ? 15 : 0;
    $('cart-in').innerHTML = cart.map((x, k) => { const g = by[x.id], v = g.v[x.i]; return `<div class="ci"><a class="th" href="#${g.id}" data-k="${k}" style="background:${tint(g, v[0])[0]}"><img src="${pic(photo(g, v[0]))}" alt=""></a><div><a href="#${g.id}" data-k="${k}">${g.name}</a><p>${vtext(v)}</p><div class="qty"><button data-q="-1" data-k="${k}" aria-label="Убрать одну штуку, ${g.name}">−</button><span>${x.n}</span><button data-q="1" data-k="${k}" aria-label="Добавить ещё, ${g.name}">+</button></div></div><p class="cp">${big(v[3] * x.n)}</p></div>`; }).join('') +
      `<div class="tot"><p><span>Доставка по Минску</span><span>${d ? rub(d) : 'бесплатно'}</span></p><p class="ts"><span>Итого</span><b>${big(s + d)}</b></p><p class="nd">${nextText()}. Точное время согласует менеджер.</p></div>`;
  }
  $('cart-in').onclick = e => {
    const b = e.target.closest('[data-k]'); if (!b) return; const k = +b.dataset.k;
    if (!b.dataset.q) { picked[cart[k].id] = cart[k].i; return; }
    cart[k].n += +b.dataset.q; if (cart[k].n < 1) cart.splice(k, 1); $('done').hidden = true; saveCart();
  };
  async function copy(text) { try { await navigator.clipboard.writeText(text); return true; } catch { return false; } }
  $('order').onsubmit = e => {
    e.preventDefault();
    const s = sum(), d = s < 300 ? 15 : 0, pay = $('o-p1').checked ? 'наличными' : 'картой';
    const text = ['Заказ с демо-версии сайта 5zv.by', ...cart.map(x => { const g = by[x.id], v = g.v[x.i], t = vtext(v); return `${g.name}${t ? ' (' + t + ')' : ''}, ${x.n} шт., ${byn(v[3] * x.n)}`; }), `Доставка: ${d ? byn(d) : 'бесплатно'}. Итого: ${byn(s + d)}, оплата ${pay}`, `Имя: ${$('o-name').value}`, `Телефон: ${$('o-phone').value}`, `Адрес: ${$('o-addr').value}`].join('\n');
    const box = $('done'); box.hidden = false; $('order').hidden = true;
    box.innerHTML = `<h2>Заявка собрана</h2><p>Скопируйте её и пришлите нам в мессенджер. Менеджер проверит наличие и согласует время.</p><pre tabindex="0"></pre><button class="btn main wide" id="cp">Скопировать заявку</button><div class="row"><a class="btn line" href="https://t.me/shop_5zv_by">Открыть Telegram</a><a class="btn line" href="tel:+375291333123">+375 29 133-31-23</a></div><button class="back" id="bk">Изменить данные</button>`;
    box.querySelector('pre').textContent = text;
    $('cp').onclick = async () => { $('cp').textContent = await copy(text) ? 'Заявка скопирована' : 'Выделите текст и скопируйте вручную'; };
    $('bk').onclick = () => { box.hidden = true; $('order').hidden = false; };
    if (innerWidth < 960) box.scrollIntoView({ block: 'start' });
  };

  /* ---------- Диалоги и поиск ---------- */
  document.querySelectorAll('dialog').forEach(d => d.addEventListener('click', e => { if (e.target === d || e.target.closest('[data-close],a')) d.close(); }));
  $('open-menu').onclick = () => { $('menu-d').showModal(); $('menu-t').focus(); };
  $('skip').onclick = () => document.querySelector('.page:not([hidden]) h1')?.focus();
  const norm = s => s.toLowerCase().replace(/ё/g, 'е');
  const alias = [[/iPhone/, 'эпл айфон'], [/AirPods/, 'эпл аирподс эирподс'], [/Watch Series/, 'эпл вотч apple watch'], [/MacBook/, 'эпл макбук'], [/Galaxy/, 'самсунг галакси'], [/Redmi|Xiaomi/, 'сяоми ксиоми редми'], [/Mate|Pura/, 'хуавей'], [/Pixel/, 'гугл пиксель'], [/Xperia/, 'сони'], [/HONOR/, 'хонор'], [/POCO/, 'поко'], [/Nothing/, 'насинг'], [/Amazfit/, 'амазфит'], [/Яндекс/, 'yandex']];
  const index = GOODS.map(g => [g, norm([g.name, g.brand, ...alias.filter(a => a[0].test(g.name)).map(a => a[1]), TYPES.find(t => t[0] === g.type)[2], ...g.v.map(v => v[0] + ' ' + v[1])].join(' '))]);
  function find() {
    const words = norm($('q').value).split(/\s+/).filter(Boolean), r = index.filter(([, t]) => words.every(w => t.includes(w))).map(x => x[0]);
    $('res').innerHTML = (words.length ? '' : '<p class="hint">Часто смотрят</p>') + ((words.length ? r : r.slice(0, 6)).map(g => `<a href="#${g.id}"><span class="th" style="background:${g.bg}"><img src="${pic(photo(g, lead(g)[0]))}" alt=""></span><span>${g.name}</span><b>${g.v.length > 1 ? 'от ' : ''}${big(from(g))}</b></a>`).join('') || `<p class="empty">По запросу «${esc($('q').value)}» на витрине ничего нет. Позвоните нам: ассортимент шире, чем полка.</p>`);
  }
  $('open-search').onclick = () => { $('q').value = ''; find(); $('search').showModal(); $('q').focus(); };
  $('q').addEventListener('input', find);
  $('q').addEventListener('keydown', e => {
    if (e.key === 'Escape') { e.preventDefault(); $('search').close(); }
    if (e.key === 'Enter') { e.preventDefault(); $('res').querySelector('a')?.click(); }
  });

  /* ---------- Trade-in ---------- */
  const YOURS = { 'Смартфон': 'Ваш телефон', 'Планшет': 'Ваш планшет', 'Умные часы': 'Ваши часы', 'MacBook': 'Ваш MacBook' };
  $('t-new').innerHTML = GOODS.filter(g => g.type !== 'audio').map(g => `<option value="${g.id}">${g.name}, от ${byn(from(g))}</option>`).join('');
  function eq() { const g = by[$('t-new').value]; $('eq-old').textContent = $('t-model').value.trim() || YOURS[$('t-kind').value]; $('eq-img').src = pic(photo(g, lead(g)[0])); }
  ['t-new', 't-model', 't-kind'].forEach(i => $(i).addEventListener('input', eq)); eq();
  $('tform').onsubmit = async e => {
    e.preventDefault();
    if (!$('t-model').value.trim()) { $('t-msg').textContent = 'Напишите модель: без неё мы не сможем оценить устройство.'; $('t-model').focus(); return; }
    const c = document.querySelector('[name=cond]:checked').value, g = by[$('t-new').value];
    const ok = await copy(`Trade-in: сдаю ${$('t-kind').value.toLowerCase()} ${$('t-model').value.trim()}, состояние: ${c}. Хочу взамен ${g.name}. Сколько будет доплата?`);
    $('t-msg').innerHTML = ok ? 'Заявка скопирована. Вставьте её в чат: <a href="https://t.me/shop_5zv_by">открыть Telegram</a>.' : 'Браузер не дал скопировать текст. Напишите нам в <a href="https://t.me/shop_5zv_by">Telegram</a> или позвоните: +375 29 133-31-23.';
  };

  /* ---------- Время в Минске (UTC+3) ---------- */
  const minsk = () => new Date(Date.now() + 3 * 36e5);
  const MON = ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'];
  const CUTOFF = 17; // до этого часа обещаем доставку в тот же вечер, уточнить у магазина
  function nextText() {
    const d = minsk(); let k = 0;
    if (d.getUTCHours() >= CUTOFF) { d.setUTCDate(d.getUTCDate() + 1); k++; }
    if (d.getUTCDay() === 0) { d.setUTCDate(d.getUTCDate() + 1); k++; }
    const day = `${d.getUTCDate()} ${MON[d.getUTCMonth()]}`;
    return `Привезём ${['сегодня', `завтра, ${day}`][k] || day}, с 18:00 до 23:00`;
  }
  function clock() {
    const n = minsk(), h = n.getUTCHours() + n.getUTCMinutes() / 60, w = n.getUTCDay(), we = w === 0 || w === 6, [a, b] = we ? [10, 18] : [9, 21], on = h >= a && h < b;
    $('next').textContent = nextText();
    $('open').textContent = on ? `Сейчас открыто, до ${b}:00` : 'Сейчас закрыто';
    $('open2').textContent = (on ? 'Сейчас открыто. ' : 'Сейчас закрыто. ') + 'Пн–Пт 9:00–21:00, Сб–Вс 10:00–18:00';
    const m = $('now'); m.hidden = h < 8 || h > 23.9; m.style.setProperty('--a', Math.min(h, 23.9)); m.title = 'Сейчас в Минске';
    $('day').querySelector('.shop').style.cssText = `--a:${a};--b:${b}`; const l = $('day').querySelector('.hrs span'); l.textContent = `${a}:00`; l.style.setProperty('--a', a);
  }
  clock(); setInterval(clock, 6e4); drawCart();

  /* ---------- Страницы ---------- */
  const STATIC = { 'trade-in': 'Trade-in', delivery: 'Доставка и оплата', warranty: 'Гарантия и возврат', contacts: 'Контакты', cart: 'Корзина' };
  const OLD = { promises: 'delivery', questions: 'delivery' };
  const HOME = document.title, seen = new Map(); let here = null, flying = null, linked = false;
  try { history.scrollRestoration = 'manual'; } catch { /* браузер решит сам */ }

  function render(key) {
    const type = TYPES.find(t => t[1] === key); let view = 'home', title = '';
    if (type) { view = 'catalog'; document.querySelector('[data-view=catalog]').hidden = false; title = openCatalog(type[0]); }
    else if (by[key]) { view = 'product'; title = openProduct(key); }
    else if (STATIC[key]) { view = key; title = STATIC[key]; if (key === 'cart') { $('done').hidden = true; drawCart(); } }
    document.body.dataset.page = view;
    document.querySelectorAll('.page').forEach(p => { p.hidden = p.dataset.view !== view; });
    document.querySelectorAll('#nav a').forEach(a => { const h = a.hash.slice(1); (h === key || (h === 'catalog' && (view === 'catalog' || view === 'product'))) ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'); });
    document.title = title ? `${title} | 5 звёзд, демо` : HOME;
    if (view === 'home') { fit(); drawStage(); }
    return view;
  }
  function go() {
    let key = decodeURIComponent(location.hash.slice(1)).replace(/^p-/, ''); key = OLD[key] || key || 'home';
    if (key !== 'home' && !by[key] && !STATIC[key] && !TYPES.some(t => t[1] === key)) key = 'home';
    $('added').hidden = true;
    if (key === here) { linked = false; return; }
    const first = here === null, back = !linked, src = flying; linked = false; flying = null;
    const top = back ? seen.get(key) || 0 : 0;
    if (src && by[key]) src.style.viewTransitionName = 'dev';
    const swap = () => {
      if (src) src.style.viewTransitionName = '';
      const view = render(key); here = key; scrollTo({ top, behavior: 'instant' }); solid();
      if (src && view === 'product') $('pi').style.viewTransitionName = 'dev';
    };
    if (first) { swap(); return; }
    const t = vt('page', swap), after = () => { if ($('pi')) $('pi').style.viewTransitionName = ''; if (!back) document.querySelector('.page:not([hidden]) h1')?.focus({ preventScroll: true }); };
    t ? t.finished.finally(after) : after();
  }
  const solid = () => hdr.classList.toggle('solid', document.body.dataset.page !== 'home' || scrollY > 30);
  addEventListener('scroll', () => { if (here && !document.documentElement.dataset.vt) seen.set(here, scrollY); solid(); }, { passive: true });
  document.addEventListener('click', e => { const a = e.target.closest('a[href^="#"]'); if (a) { linked = true; if (a.hash.slice(1) === here) scrollTo({ top: 0, behavior: 'smooth' }); } });
  addEventListener('hashchange', go);
  drawStage(); go();
}

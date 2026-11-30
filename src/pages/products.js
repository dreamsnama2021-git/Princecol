// Products — banner hero, the range in four switchable layouts, a compare table,
// and a "find your bond" filter driven only by stated product data.
import { bootPage, heroIntro, reduced } from '../site/boot.js';
import { products, applications, properties, productFeaturesFull } from '../data/site.js';

/* The range — four layouts on the page, swapped by an "Option 1 | 2 | 3 | 4" switch
   (remembered for the visit; ?option=1|2|3|4 also works).
   1: detailed cards · 2: minimal cards · 3: scroll-driven name wheel + one large preview (holds up to ~10 products) ·
   4: pill tabs + image + details (holds up to ~10 products). */
function range(gsap, ScrollTrigger) {
  const views = { 1: document.getElementById('rangeCards'), 2: document.getElementById('rangeGrid'), 3: document.getElementById('rangeIndex'), 4: document.getElementById('rangePills') };
  if (Object.values(views).some((el) => !el)) return;
  const bar = document.createElement('div');
  bar.className = 'rswitch prange__switch';
  bar.innerHTML = `<span class="mono rswitch__label" id="optLabel">Layout</span>
    <div class="rswitch__group" role="group" aria-labelledby="optLabel">
      ${['1', '2', '3', '4'].map((v) => `<button type="button" class="mono" data-v="${v}" aria-label="Option ${v}"><span class="rswitch__w">Option</span>${v}</button>`).join('')}
    </div>`;
  views[1].before(bar);

  // option 3: the names form a wheel beside the preview. On desktop the block pins while the page scrolls,
  // and scrolling moves the wheel name by name — the name in the middle is the product shown on the right.
  // (Works for any count: the scroll length grows with the number of products.) Phones: a plain tile grid.
  const idx = views[3];
  const list = idx.querySelector('.pidx__list');
  const items = [...idx.querySelectorAll('.pidx__item')];
  const imgs = [...idx.querySelectorAll('.pidx__img')];
  const cur = idx.querySelector('.pidx__cur');
  const capName = idx.querySelector('.pidx__capname');
  const capSub = idx.querySelector('.pidx__capsub');
  const wide = window.matchMedia('(min-width: 761px)');
  let active = -1;
  const show = (i, instant) => {
    if (i === active) return;
    active = i;
    const p = products[i];
    items.forEach((el, k) => el.classList.toggle('is-on', k === i));
    imgs.forEach((el, k) => el.classList.toggle('is-on', k === i));
    cur.textContent = String(i + 1).padStart(2, '0');
    capName.textContent = p.code;
    capSub.textContent = p.name;
    if (wide.matches) {
      const row = items[i].parentElement;
      const y = -(row.offsetTop + row.offsetHeight / 2);
      gsap.to(list, { y, duration: instant || reduced ? 0 : 0.7, ease: 'power3.out', overwrite: true });
    }
  };
  let wheel = null;
  const idxScroll = (on) => {
    wheel?.kill(true);
    wheel = null;
    if (!on || !wide.matches || items.length < 2) { gsap.set(list, { clearProps: 'transform' }); active = -1; show(0, true); return; }
    active = -1;
    show(0, true);
    wheel = ScrollTrigger.create({
      trigger: idx,
      start: 'center center',
      end: () => '+=' + Math.round(window.innerHeight * 0.4 * (items.length - 1)),
      pin: true,
      onUpdate: (s) => show(Math.min(items.length - 1, Math.round(s.progress * (items.length - 1)))),
    });
  };
  wide.addEventListener('change', () => idxScroll(!idx.hidden));

  // option 4: pill tabs — hover (desktop) or click/tap a pill to show that product; arrow keys move between pills
  const tabs = views[4];
  const pills = [...tabs.querySelectorAll('.ptab__pill')];
  const tImgs = [...tabs.querySelectorAll('.ptab__img')];
  const bodies = [...tabs.querySelectorAll('.ptab__body')];
  const panel = tabs.querySelector('.ptab__info');
  const pick = (i, focus) => {
    pills.forEach((b, k) => { const on = k === i; b.classList.toggle('is-on', on); b.setAttribute('aria-selected', String(on)); b.tabIndex = on ? 0 : -1; });
    tImgs.forEach((el, k) => el.classList.toggle('is-on', k === i));
    bodies.forEach((el, k) => {
      const on = k === i;
      el.classList.toggle('is-on', on);
      el.toggleAttribute('aria-hidden', !on);
      el.querySelector('.ptab__btn').tabIndex = on ? 0 : -1;
    });
    panel.setAttribute('aria-labelledby', pills[i].id);
    if (focus) pills[i].focus();
    if (!wide.matches) { // phones: slide the pill row so the chosen pill is centred (row only, never the page)
      const row = pills[i].parentElement;
      const x = pills[i].getBoundingClientRect().left - row.getBoundingClientRect().left + row.scrollLeft;
      row.scrollTo({ left: x - (row.clientWidth - pills[i].offsetWidth) / 2, behavior: reduced ? 'auto' : 'smooth' });
    }
  };
  const hover = window.matchMedia('(hover: hover) and (pointer: fine)');
  pills.forEach((b, i) => {
    b.addEventListener('click', () => pick(i));
    b.addEventListener('pointerenter', () => { if (hover.matches) pick(i); });
    b.addEventListener('keydown', (e) => {
      const d = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key];
      if (d) { e.preventDefault(); pick((i + d + pills.length) % pills.length, true); }
      else if (e.key === 'Home') { e.preventDefault(); pick(0, true); }
      else if (e.key === 'End') { e.preventDefault(); pick(pills.length - 1, true); }
    });
  });

  const revealed = new Set();
  const reveal = (v) => {
    if (reduced || revealed.has(v)) return;
    revealed.add(v);
    const els = v === '3' || v === '4' ? [views[v]] : [...views[v].children];
    els.forEach((el, i) => gsap.from(el, { y: v === '3' ? 30 : 60, opacity: 0, duration: 1.1, ease: 'expo.out', delay: v === '3' ? 0 : (i % 3) * 0.08, clearProps: 'transform,opacity', scrollTrigger: { trigger: el, start: 'top 92%', once: true } }));
  };
  const set = (v, animate) => {
    Object.entries(views).forEach(([k, el]) => { el.hidden = k !== v; });
    idxScroll(v === '3');
    bar.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.v === v)));
    try { sessionStorage.setItem('pa-prange', v); } catch (e) { /* storage blocked: still switches */ }
    if (animate) {
      revealed.add(v); // already on screen: one fade instead of the scroll reveal
      if (!reduced) gsap.fromTo(views[v], { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: 0.6, ease: 'power3.out', clearProps: 'opacity,transform' });
    } else reveal(v);
    ScrollTrigger.refresh(); // section height changes, so everything below re-measures
  };
  bar.addEventListener('click', (e) => {
    const b = e.target.closest('button[data-v]');
    if (b && b.getAttribute('aria-pressed') !== 'true') set(b.dataset.v, true);
  });
  let initial = new URLSearchParams(location.search).get('option');
  if (!initial) { try { initial = sessionStorage.getItem('pa-prange'); } catch (e) { /* ignore */ } }
  set(['1', '2', '3', '4'].includes(initial) ? initial : '1', false);
}

/* Compare: rows slide in once the table is in view. */
function compare(gsap) {
  const rows = document.querySelectorAll('.pcmp tbody tr');
  if (!rows.length || reduced) return;
  gsap.from(rows, { y: 26, opacity: 0, stagger: 0.07, duration: 0.9, ease: 'power3.out', clearProps: 'transform,opacity', scrollTrigger: { trigger: '.pcompare__wrap', start: 'top 85%', once: true } });
}

function finder(gsap) {
  const chips = [
    ...applications.filter((a) => a.products.length).map((a) => ({ key: `app:${a.id}`, label: a.name, test: (p) => a.products.includes(p.id) })),
    ...properties.map((pr) => ({ key: `prop:${pr.key}`, label: pr.label, test: (p) => productFeaturesFull[p.id].some(pr.match) })),
  ].filter((c) => products.some(c.test)); // never offer a filter nothing matches
  const host = document.getElementById('finderChips');
  const grid = document.getElementById('finderGrid');
  host.innerHTML = chips.map((c) => `<button class="fchip mono" type="button" aria-pressed="false" data-key="${c.key}">${c.label}</button>`).join('')
    + '<button class="fchip fchip--clear mono" type="button" data-clear>Clear</button>';
  grid.innerHTML = products.map((p) => `
    <li class="fcard" data-id="${p.id}" style="--c:${p.accent}">
      <a href="${p.url}">
        <span class="fcard__img"><img src="${p.image}" alt="" loading="lazy" decoding="async" /></span>
        <span class="fcard__code">${p.code}</span>
        <span class="mono fcard__cat">${p.category}</span>
        <span class="fcard__why mono"></span>
      </a>
    </li>`).join('');
  const active = new Set();
  const update = () => {
    const tests = chips.filter((c) => active.has(c.key));
    let shown = 0;
    grid.querySelectorAll('.fcard').forEach((card) => {
      const p = products.find((x) => x.id === card.dataset.id);
      const ok = tests.every((c) => c.test(p));
      if (ok) shown++;
      card.querySelector('.fcard__why').textContent = tests.length && ok ? `✓ ${tests.map((c) => c.label).join(' · ')}` : '';
      gsap.to(card, { opacity: ok ? 1 : 0.14, scale: ok ? 1 : 0.94, filter: ok ? 'grayscale(0)' : 'grayscale(1)', duration: 0.6, ease: 'expo.out' });
      card.toggleAttribute('aria-hidden', !ok);
    });
    grid.dataset.empty = shown ? '' : 'No single product matches every filter — clear one, or ask our team.';
  };
  host.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.hasAttribute('data-clear')) { active.clear(); host.querySelectorAll('[aria-pressed]').forEach((x) => x.setAttribute('aria-pressed', 'false')); }
    else { const on = b.getAttribute('aria-pressed') !== 'true'; b.setAttribute('aria-pressed', String(on)); on ? active.add(b.dataset.key) : active.delete(b.dataset.key); }
    update();
  });
  gsap.from(grid.children, { y: 50, opacity: 0, stagger: 0.07, duration: 1, ease: 'expo.out', scrollTrigger: { trigger: grid, start: 'top 85%' } });
}

bootPage(({ gsap, ScrollTrigger }) => {
  heroIntro(document.querySelector('.phero'));
  range(gsap, ScrollTrigger);
  compare(gsap);
  finder(gsap);
});

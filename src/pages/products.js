// Products — banner hero, the range as detailed cards, a compare table,
// and a "find your bond" filter driven only by stated product data.
import { bootPage, heroIntro, reduced } from '../site/boot.js';
import { products, applications, properties, productFeaturesFull } from '../data/site.js';

/* The range: detailed cards, each rising in as it scrolls into view. */
function range(gsap) {
  const cards = document.getElementById('rangeCards');
  if (!cards || reduced) return;
  [...cards.children].forEach((el, i) => gsap.from(el, { y: 60, opacity: 0, duration: 1.1, ease: 'expo.out', delay: (i % 3) * 0.08, clearProps: 'transform,opacity', scrollTrigger: { trigger: el, start: 'top 92%', once: true } }));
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

bootPage(({ gsap }) => {
  heroIntro(document.querySelector('.phero'));
  range(gsap);
  compare(gsap);
  finder(gsap);
});

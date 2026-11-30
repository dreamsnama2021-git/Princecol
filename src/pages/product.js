// Product detail template — one script for every /products/<slug>/ page.
// The page HTML is rendered at build time from src/site/templates.js#productPage.
import { bootPage, heroIntro, reduced, fontsReady } from '../site/boot.js';
import { revealImages, drawIcons, staggers, tilt, paintMotifs } from '../site/components.js';
import { productBySlug } from '../data/site.js';
import { Stage } from '../gl/stage.js';

const slug = document.body.dataset.product;
const p = productBySlug[slug];

async function hero3D(gsap, ScrollTrigger) {
  await fontsReady();
  const canvas = document.getElementById('pdgl');
  let stage;
  try { stage = new Stage(canvas, [p]); } catch (e) { document.documentElement.classList.add('no-gl'); return; }
  const pr = stage.items[p.id].proxy;
  const m = stage.mobile;
  Object.assign(pr, { x: m ? 0 : 1.75, y: m ? 1.15 : -0.05, z: 0, rx: 0.1, ry: -0.35, rz: 0, s: m ? 0.78 : 1 });
  stage.global.intro = 0; stage.global.idle = 1; stage.global.glow = 0.45;
  stage.setAccent(p.accent);
  stage.renderer.compile(stage.scene, stage.camera);
  stage.start();
  gsap.to(stage.global, { intro: 1, duration: 2.4, ease: 'expo.out', delay: 0.25 });

  if (!reduced) {
    // scroll: the pack turns, the lid lifts and the pouch slides out as you leave the hero
    gsap.timeline({ scrollTrigger: { trigger: '.pd-hero', start: 'top top', end: 'bottom top', scrub: 0.4 } })
      .to(pr, { ry: 1.1, y: pr.y + 0.9, s: pr.s * 0.9, explode: 0.8, ease: 'none' }, 0)
      .to(stage.global, { glow: 0.15, ease: 'none' }, 0);
  }
  ScrollTrigger.create({ trigger: '.pd-hero', start: 'top bottom', end: 'bottom top', onToggle: (s) => { stage.active = s.isActive; } });
}

/* Below the hero the page comes in two layouts, swapped by an "Option 1 | 2" switch at the top-right
   (remembered for the visit; ?option=1|2 also works). 1: one section per topic · 2: a single product sheet
   (sticky image + thumbs, all details in one column) and a compact "more from the range" row. */
function layoutSwitch(gsap, ScrollTrigger) {
  const v1 = [...document.querySelectorAll('.pd-overview, .pd-features, .pd-apps, .pd-specs, .pd-related')];
  const v2 = document.getElementById('pdV2');
  if (!v1.length || !v2) return;
  const row = document.createElement('div');
  row.className = 'pd-switchrow';
  row.innerHTML = `<div class="rswitch prange__switch who-switch">
    <span class="mono rswitch__label" id="pdLabel">Layout</span>
    <div class="rswitch__group" role="group" aria-labelledby="pdLabel">
      ${['1', '2'].map((v) => `<button type="button" class="mono" data-v="${v}" aria-label="Option ${v}"><span class="rswitch__w">Option</span>${v}</button>`).join('')}
    </div></div>`;
  v1[0].before(row);
  const specs1 = document.querySelector('.pd-specs');
  const specs2 = v2.querySelector('[data-specs]');
  const set = (v, animate) => {
    v1.forEach((el) => { el.hidden = v !== '1'; });
    v2.hidden = v !== '2';
    // the hero's "Specifications" button (#specs) always points at the visible table
    specs1.id = v === '1' ? 'specs' : '';
    specs2.id = v === '2' ? 'specs' : '';
    row.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.v === v)));
    try { sessionStorage.setItem('pa-pd', v); } catch (e) { /* storage blocked: still switches */ }
    if (animate && !reduced) gsap.fromTo(v === '2' ? [v2.querySelector('.pd2__media'), ...v2.querySelectorAll('.pd2__block')] : v1[0].children,
      { opacity: 0, y: 24 }, { opacity: 1, y: 0, stagger: 0.06, duration: 0.7, ease: 'power3.out', clearProps: 'opacity,transform' });
    ScrollTrigger.refresh();
  };
  row.addEventListener('click', (e) => {
    const b = e.target.closest('button[data-v]');
    if (b && b.getAttribute('aria-pressed') !== 'true') set(b.dataset.v, true);
  });
  let initial = new URLSearchParams(location.search).get('option');
  if (!initial) { try { initial = sessionStorage.getItem('pa-pd'); } catch (e) { /* ignore */ } }
  set(initial === '2' ? '2' : '1', false);

  // option 2: thumbnails swap the big picture
  const mains = [...v2.querySelectorAll('.pd2__main')];
  const thumbs = [...v2.querySelectorAll('.pd2__thumb')];
  thumbs.forEach((t, i) => t.addEventListener('click', () => {
    mains.forEach((m, k) => m.classList.toggle('is-on', k === i));
    thumbs.forEach((b, k) => { b.classList.toggle('is-on', k === i); b.setAttribute('aria-pressed', String(k === i)); });
  }));
  // option 2: the detail blocks and the related row rise in as they scroll into view
  if (!reduced) {
    v2.querySelectorAll('.pd2__block, .pd2-more__row').forEach((el) => gsap.from(el, { y: 36, opacity: 0, duration: 1, ease: 'expo.out', scrollTrigger: { trigger: el, start: 'top 88%' } }));
  }
}

bootPage(async ({ gsap, ScrollTrigger }) => {
  if (!p) return;
  layoutSwitch(gsap, ScrollTrigger);
  heroIntro(document.querySelector('.pd-hero'), { delay: 0.4 });
  gsap.from('.pd-hero__text > *:not(h1)', { y: 26, opacity: 0, stagger: 0.07, duration: 1, ease: 'power3.out', delay: 0.7 });
  await hero3D(gsap, ScrollTrigger);

  revealImages();
  if (!reduced) gsap.fromTo('.pd-overview__pouch', { yPercent: 20, rotate: 6 }, { yPercent: -10, rotate: -3, ease: 'none', scrollTrigger: { trigger: '.pd-overview', start: 'top bottom', end: 'bottom top', scrub: 0.4 } });

  document.querySelector('.feat-grid')?.setAttribute('data-stagger', '');
  document.querySelector('.related')?.setAttribute('data-stagger', '');
  staggers();
  drawIcons();
  paintMotifs();
  document.querySelectorAll('.related__card').forEach((c) => tilt(c, { target: c.querySelector('.related__img img'), max: 8 }));
  gsap.from('.surfaces__list li', { y: 20, opacity: 0, stagger: 0.03, duration: 0.6, ease: 'power3.out', scrollTrigger: { trigger: '.surfaces', start: 'top 85%' } });
  gsap.from('.spec-table tr', { x: -30, opacity: 0, stagger: 0.05, duration: 0.8, ease: 'expo.out', scrollTrigger: { trigger: '.spec-table', start: 'top 85%' } });
});

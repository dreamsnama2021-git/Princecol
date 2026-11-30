// About Us — banner hero, who we are (two switchable layouts), horizontal journey,
// vision & mission statements.
import { bootPage, heroIntro, reduced } from '../site/boot.js';
import { parallax, revealImages, counters, staggers, drawIcons } from '../site/components.js';
import { journey } from '../data/site.js';

/* "Who we are" comes in two layouts, swapped by an "Option 1 | 2" switch at the top of the section
   (remembered for the visit; ?who=1|2 also works). 1: text + photo collage · 2: text + four numbered cards. */
function whoSwitch(gsap, ScrollTrigger) {
  const views = { 1: document.getElementById('who'), 2: document.getElementById('who2') };
  if (!views[1] || !views[2]) return;
  const bar = document.createElement('div');
  bar.className = 'rswitch prange__switch who-switch';
  bar.innerHTML = `<span class="mono rswitch__label" id="whoLabel">Layout</span>
    <div class="rswitch__group" role="group" aria-labelledby="whoLabel">
      ${['1', '2'].map((v) => `<button type="button" class="mono" data-v="${v}" aria-label="Option ${v}"><span class="rswitch__w">Option</span>${v}</button>`).join('')}
    </div>`;
  const cards = [...views[2].querySelectorAll('.who2__card')];
  const set = (v, animate) => {
    Object.entries(views).forEach(([k, el]) => { el.hidden = k !== v; });
    // both options: top-right of the section, level with the eyebrow, so switching never moves the switch
    views[v].querySelector(v === '2' ? '.who2__intro' : '.intro-split__media').prepend(bar);
    bar.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.v === v)));
    try { sessionStorage.setItem('pa-who', v); } catch (e) { /* storage blocked: still switches */ }
    if (animate && !reduced) {
      const els = (v === '2' ? [views[2].querySelector('.who2__head'), ...views[2].querySelector('.who2__intro').children, ...cards] : [views[1].querySelector('.intro-split__text'), ...views[1].querySelectorAll('.intro-split__media figure:not([data-parallax])')]).filter((el) => el !== bar);
      gsap.fromTo(els, { opacity: 0, y: 24 }, { opacity: 1, y: 0, stagger: 0.06, duration: 0.7, ease: 'power3.out', clearProps: 'opacity,transform' });
    }
    ScrollTrigger.refresh();
  };
  bar.addEventListener('click', (e) => {
    const b = e.target.closest('button[data-v]');
    if (b && b.getAttribute('aria-pressed') !== 'true') set(b.dataset.v, true);
  });
  let initial = new URLSearchParams(location.search).get('who');
  if (!initial) { try { initial = sessionStorage.getItem('pa-who'); } catch (e) { /* ignore */ } }
  set(initial === '2' ? '2' : '1', false);

  // option 2: the cards rise in once when the grid scrolls into view
  if (!reduced) gsap.from(cards, { y: 40, opacity: 0, stagger: 0.08, duration: 1, ease: 'expo.out', scrollTrigger: { trigger: views[2].querySelector('.who2__grid'), start: 'top 85%' } });
}

bootPage(({ gsap, ScrollTrigger }) => {
  heroIntro(document.querySelector('.ghero'));

  whoSwitch(gsap, ScrollTrigger);
  parallax(); revealImages(); counters(); staggers();

  /* ---- journey: horizontal pinned track on desktop, vertical list on phones ---- */
  const track = document.getElementById('journeyTrack');
  track.innerHTML = journey.map((j) => `
    <li class="jstep">
      <span class="jstep__n">${j.n}</span>
      <span class="jstep__dot" aria-hidden="true"></span>
      <h3 class="jstep__title">${j.title}</h3>
      <p>${j.body}</p>
    </li>`).join('');

  const mm = gsap.matchMedia();
  mm.add('(min-width: 900px) and (prefers-reduced-motion: no-preference)', () => {
    const dist = () => track.scrollWidth - track.parentElement.clientWidth + parseFloat(getComputedStyle(track).paddingLeft);
    const tween = gsap.to(track, {
      x: () => -dist(), ease: 'none',
      scrollTrigger: { trigger: '.journey', start: 'top top', end: () => `+=${dist()}`, pin: '.journey__pin', scrub: 0.4, invalidateOnRefresh: true },
    });
    gsap.to('.journey__progress i', { scaleX: 1, ease: 'none', scrollTrigger: { trigger: '.journey', start: 'top top', end: () => `+=${dist()}`, scrub: 0.4 } });
    track.querySelectorAll('.jstep').forEach((s) => {
      gsap.from(s.children, { y: 40, opacity: 0, stagger: 0.06, duration: 0.9, ease: 'expo.out', scrollTrigger: { trigger: s, containerAnimation: tween, start: 'left 85%' } });
    });
  });
  mm.add('(max-width: 899px)', () => {
    track.querySelectorAll('.jstep').forEach((s) => gsap.from(s, { y: 40, opacity: 0, duration: 1, ease: 'expo.out', scrollTrigger: { trigger: s, start: 'top 85%' } }));
  });

  /* ---- why choose us: each card eases back as the next one slides over it ---- */
  const cards = gsap.utils.toArray('.wstack__card');
  if (!reduced) cards.forEach((card, i) => {
    const next = cards[i + 1];
    if (!next) return;
    gsap.fromTo(card, { scale: 1 }, {
      scale: 0.94, ease: 'none', immediateRender: false,
      scrollTrigger: { trigger: next, start: 'top 85%', end: () => `top ${parseFloat(getComputedStyle(next).top) + 20}px`, scrub: 0.3, invalidateOnRefresh: true },
    });
  });
  gsap.from('.wstack__side > *', { y: 30, opacity: 0, stagger: 0.08, duration: 1, ease: 'expo.out', scrollTrigger: { trigger: '.wstack', start: 'top 75%' } });

  /* ---- vision & mission statements ---- */
  gsap.utils.toArray('.vmx__item').forEach((el) => {
    gsap.from(el.children, { y: 30, opacity: 0, stagger: 0.1, duration: 1, ease: 'expo.out', scrollTrigger: { trigger: el, start: 'top 82%' } });
  });

  drawIcons(document, 'svg.icon-draw');
});

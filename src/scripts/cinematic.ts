import Lenis from 'lenis';
import 'lenis/dist/lenis.css';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

// Smooth scroll plus depth: a few planes move at different speeds while they cross the screen.
// Content is never hidden or faded in, so the page reads the same before, during and without this
// layer. Only transform (and the hero copy's opacity) is animated.

gsap.registerPlugin(ScrollTrigger);

const $$ = <T extends Element = HTMLElement>(sel: string, root: ParentNode = document) =>
  Array.from(root.querySelectorAll<T>(sel));

function splitWords(el: HTMLElement) {
  if (el.dataset.split === 'ready') return $$('.sw', el);
  const nodes = Array.from(el.childNodes);
  el.textContent = '';
  for (const node of nodes) {
    if (node.nodeType !== Node.TEXT_NODE) {
      el.appendChild(node);
      continue;
    }
    for (const part of (node.textContent || '').split(/(\s+)/)) {
      if (!part) continue;
      if (/^\s+$/.test(part)) {
        el.appendChild(document.createTextNode(part));
      } else {
        const w = document.createElement('span');
        w.className = 'sw';
        w.style.display = 'inline-block';
        w.textContent = part;
        el.appendChild(w);
      }
    }
  }
  el.dataset.split = 'ready';
  return $$('.sw', el);
}

// Positive shift = nearer than the page (moves faster); negative = farther away (moves slower).
// It is zero when the trigger is centred, so nothing ends up out of place where it is read.
function plane(target: Element | null, trigger: Element, shift: number) {
  if (!target) return;
  gsap.fromTo(
    target,
    { y: shift },
    {
      y: -shift,
      ease: 'none',
      scrollTrigger: { trigger, start: 'top bottom', end: 'bottom top', scrub: true, invalidateOnRefresh: true }
    }
  );
}

export function init() {
  const root = document.documentElement;
  const desktop = matchMedia('(min-width: 900px)');

  const lenis = new Lenis({ lerp: 0.1, smoothWheel: true, wheelMultiplier: 0.95, anchors: true });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add(t => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);
  root.classList.add('has-cinematic');

  // Arriving with a #hash (e.g. "Back" from a project): starting Lenis can cancel the browser's own
  // smooth jump, so finish it here. Reloads and back/forward keep their restored position.
  const nav = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined;
  const target = location.hash.length > 1 ? document.getElementById(decodeURIComponent(location.hash.slice(1))) : null;
  if (target && nav?.type === 'navigate') lenis.scrollTo(target, { immediate: true, force: true });

  const depth = desktop.matches ? 1 : 0.5;

  for (const header of $$('.theme-header')) plane(header.querySelector('.theme-plane'), header, -150 * depth);
  for (const media of $$('.featured-media')) {
    plane(media.querySelector('.featured-plate'), media, -34 * depth);
    plane(media.querySelector('.featured-image'), media, 26 * depth);
  }

  // About: tagline-style word activation. Words go muted -> ink one by one as they cross a
  // trigger line; colour (not opacity) so contrast stays AA in both states and themes.
  const wordObserver = new IntersectionObserver(
    entries => {
      for (const e of entries) {
        const above = e.boundingClientRect.top < (e.rootBounds?.height ?? innerHeight) * 0.6;
        e.target.classList.toggle('sw-lit', e.isIntersecting || above);
      }
    },
    { rootMargin: '0px 0px -40% 0px' }
  );
  for (const p of $$('.about-bio p')) {
    p.classList.add('sw-tagline');
    splitWords(p).forEach(w => wordObserver.observe(w));
  }

  // Hero: the video is the far plane (see Hero.astro), the copy lags behind the scroll and the
  // chart leaves first, so the three separate as you scroll away.
  const hero = document.querySelector<HTMLElement>('.hero');
  if (hero) {
    const leave = { trigger: hero, start: 'top top', end: 'bottom top', scrub: true };
    gsap.to('.hero-content', { y: 150 * depth, opacity: 0.2, ease: 'none', scrollTrigger: { ...leave } });
    gsap.to('.hero-chart', { y: -110 * depth, ease: 'none', scrollTrigger: { ...leave } });
    gsap.to('.chart-back', { y: 26, ease: 'none', scrollTrigger: { ...leave } });
  }

  const refresh = () => ScrollTrigger.refresh();
  window.addEventListener('load', refresh, { once: true });
  document.fonts?.ready.then(refresh);
  desktop.addEventListener('change', refresh);

}

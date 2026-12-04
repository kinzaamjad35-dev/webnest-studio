/* ==========================================================================
   Webnest Studio · script.js
   --------------------------------------------------------------------------
   Uses GSAP + ScrollTrigger + Lenis from the CDN when available. If they fail
   to load, the page still works: everything stays visible, just without motion.

    1. Setup & helpers          8. Counters
    2. Text splitting           9. How-it-works timeline
    3. Loader + hero intro     10. Case study wipe (pinned)
    4. Smooth scroll (Lenis)   11. Cursor, magnetic buttons, tilt cards
    5. Navbar                  12. Chatbot demo
    6. Scroll progress         13. Demo modals (café, clinic, shop)
    7. Reveals & parallax
   ========================================================================== */
(() => {
  'use strict';

  /* ---------- 1. Setup & helpers ---------- */
  const WHATSAPP_NUMBER = '923244503535';   // +92 324 4503535

  const $ = (sel, ctx = document) => ctx.querySelector(sel);
  const $$ = (sel, ctx = document) => [...ctx.querySelectorAll(sel)];
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  const hasGSAP = !!(window.gsap && window.ScrollTrigger);
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const waLink = (text) => `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(text)}`;
  const rupees = (n) => 'Rs ' + n.toLocaleString('en-US');

  if (hasGSAP) {
    gsap.registerPlugin(ScrollTrigger);
    gsap.defaults({ ease: 'power3.out' });
  }

  /* ---------- 2. Text splitting (for word / letter animations) ---------- */
  // Wraps each word of an element (keeping <em> etc.) in <span class="word">.
  function splitWords(el) {
    const walk = (node) => {
      [...node.childNodes].forEach((child) => {
        if (child.nodeType === 3) {
          const frag = document.createDocumentFragment();
          child.textContent.split(/(\s+)/).forEach((part) => {
            if (!part) return;
            if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(part)); return; }
            const span = document.createElement('span');
            span.className = 'word';
            span.textContent = part;
            frag.appendChild(span);
          });
          child.replaceWith(frag);
        } else if (child.nodeType === 1) {
          walk(child);
        }
      });
    };
    walk(el);
    return $$('.word', el);
  }

  // Wraps each letter in <span class="char">, keeping words unbroken.
  // The element gets an aria-label so screen readers read the whole text.
  function splitChars(el) {
    el.setAttribute('aria-label', el.textContent.replace(/\s+/g, ' ').trim());
    const walk = (node) => {
      [...node.childNodes].forEach((child) => {
        if (child.nodeType === 3) {
          const frag = document.createDocumentFragment();
          child.textContent.split(/(\s+)/).forEach((part) => {
            if (!part) return;
            if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(' ')); return; }
            const word = document.createElement('span');
            word.style.display = 'inline-block';
            word.style.whiteSpace = 'nowrap';
            word.setAttribute('aria-hidden', 'true');
            [...part].forEach((ch) => {
              const c = document.createElement('span');
              c.className = 'char';
              c.textContent = ch;
              word.appendChild(c);
            });
            frag.appendChild(word);
          });
          child.replaceWith(frag);
        } else if (child.nodeType === 1) {
          walk(child);
        }
      });
    };
    walk(el);
    return $$('.char', el);
  }

  /* ---------- 8 (defined early). Count-up numbers ---------- */
  // Any element with data-count="1234" counts up when it scrolls into view.
  // Non-numbers (like "[RESULT 1]") are left exactly as written.
  function prepareCounter(el, { immediate = false } = {}) {
    const raw = (el.dataset.count || '').replace(/,/g, '');
    const target = parseFloat(raw);
    if (Number.isNaN(target)) return null;
    const decimals = (raw.split('.')[1] || '').length;
    const suffix = el.dataset.suffix || '';
    const fmt = (n) => n.toLocaleString('en-US', { minimumFractionDigits: decimals, maximumFractionDigits: decimals }) + suffix;
    // Keep the already-rendered final value in the HTML so nothing flashes as 0 on load.
    return () => {
      if (immediate) {
        el.textContent = fmt(target);
        return;
      }
      const obj = { v: 0 };
      el.textContent = fmt(0);
      gsap.to(obj, {
        v: target, duration: target >= 100 ? 1.5 : 1, ease: 'power2.out',
        onUpdate: () => { el.textContent = fmt(obj.v); },
        onComplete: () => { el.textContent = fmt(target); },
      });
    };
  }

  /* ==========================================================================
     NO-ANIMATION FALLBACK: GSAP didn't load → remove the loader and stop here
     for motion (interactive demos below still run).
     ========================================================================== */
  const loader = $('#loader');

  if (!hasGSAP) {
    loader && loader.remove();
  } else {
    initMotion();
  }

  /* ==========================================================================
     All GSAP-powered motion lives in here.
     ========================================================================== */
  function initMotion() {
    const mm = gsap.matchMedia();

    /* ---------- 3a. Prepare hero intro (hidden states are set right away) ---------- */
    const heroChars = splitChars($('.hero-brand-name'));
    $('.hero-brand').setAttribute('aria-hidden', 'true');     // decorative; nav already names the brand
    const heroWords = splitWords($('.hero-title'));
    const heroCounters = $$('.hero [data-count]').map((el) => prepareCounter(el, { immediate: true })).filter(Boolean);

    // GSAP owns the 3D transforms of the devices so floating & tilt can combine.
    gsap.set('.laptop', { clearProps: 'transform' });
    gsap.set('.laptop', { rotationY: -14, rotationX: 6, rotationZ: 1, transformPerspective: 1400 });
    gsap.set('.phone', { clearProps: 'transform' });
    gsap.set('.phone', { z: 80, rotationY: -10, rotationZ: -2 });
    gsap.set('.float-chip', { clearProps: 'transform' });
    gsap.set('.float-chip', { z: 120 });

    const intro = gsap.timeline({ paused: true });
    if (reduceMotion) {
      intro.fromTo(['.hero-brand', '.hero-title', '.hero-fade', '#devices'], { opacity: 0 }, { opacity: 1, duration: .6, stagger: .08 })
           .call(() => heroCounters.forEach((run) => run()));
    } else {
      intro
        // Nest draws itself, fills in, then the golden egg drops softly into it
        .fromTo('.hero-logo .draw', { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: .9, stagger: .12, ease: 'power2.inOut' })
        .fromTo('.hero-logo .logo-bowl', { fillOpacity: 0 }, { fillOpacity: 1, duration: .5 }, '-=.55')
        .fromTo('.hero-logo .logo-egg', { y: -16, opacity: 0 }, { y: 0, opacity: 1, duration: .7, ease: 'back.out(2.2)' }, '-=.35')
        .fromTo(heroChars, { y: 16, opacity: 0 }, { y: 0, opacity: 1, duration: .7, stagger: .03 }, '-=.8')
        .fromTo('.hero-brand-loc', { opacity: 0, x: -8 }, { opacity: 1, x: 0, duration: .6 }, '-=.4')
        .fromTo(heroWords,
          { yPercent: 55, opacity: 0, filter: 'blur(10px)' },
          { yPercent: 0, opacity: 1, filter: 'blur(0px)', duration: 1, stagger: .045, clearProps: 'filter' }, '-=.95')
        .fromTo('.hero-fade', { y: 26, opacity: 0 }, { y: 0, opacity: 1, duration: .9, stagger: .12 }, '-=.75')
        .call(() => heroCounters.forEach((run) => run()), null, '-=.5')
        .fromTo('#devices', { y: 70, opacity: 0, rotationX: 14 }, { y: 0, opacity: 1, rotationX: 0, duration: 1.6, ease: 'expo.out' }, .55)
        .fromTo('.float-chip', { opacity: 0, scale: .8 }, { opacity: 1, scale: 1, duration: .8, stagger: .25, ease: 'back.out(1.6)' }, '-=.9')
        .add(startHeroAmbient);
    }
    gsap.set('.scroll-cue', { opacity: 0 });
    intro.to('.scroll-cue', { opacity: 1, duration: .8 }, '-=.3');

    /* ---------- 3b. Loader (logo draws + gold bar, ~1.2s) then lift ---------- */
    if (loader) {
      loader.style.animation = 'none';                 // cancel the CSS safety net
      const lt = gsap.timeline({ onComplete: () => loader.remove() });
      if (reduceMotion) {
        lt.to(loader, { opacity: 0, duration: .4, delay: .2, onStart: () => intro.play() });
      } else {
        lt.fromTo($$('.draw', loader), { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: .8, stagger: .1, ease: 'power2.inOut' })
          .fromTo($('.logo-bowl', loader), { fillOpacity: 0 }, { fillOpacity: 1, duration: .35 }, '-=.4')
          .fromTo($('.logo-egg', loader), { y: -14, opacity: 0 }, { y: 0, opacity: 1, duration: .5, ease: 'back.out(2.2)' }, '-=.25')
          .fromTo('#loaderBar', { scaleX: 0 }, { scaleX: 1, duration: 1.05, ease: 'power1.inOut' }, 0)
          .to('.loader-inner', { y: -20, opacity: 0, duration: .4, ease: 'power2.in' }, 1.1)
          .to(loader, { yPercent: -100, duration: .8, ease: 'expo.inOut', onStart: () => intro.play() }, 1.2);
      }
    } else {
      intro.play();
    }

    /* ---------- 3c. Hero ambient: floating devices, mouse tilt, leaves ---------- */
    function startHeroAmbient() {
      gsap.to('.laptop', { y: -12, duration: 4.2, yoyo: true, repeat: -1, ease: 'sine.inOut' });
      gsap.to('.phone', { y: -18, duration: 3.4, yoyo: true, repeat: -1, ease: 'sine.inOut', delay: .6 });
      gsap.to('.chip-a', { y: -10, duration: 3, yoyo: true, repeat: -1, ease: 'sine.inOut' });
      gsap.to('.chip-b', { y: 8, duration: 3.6, yoyo: true, repeat: -1, ease: 'sine.inOut', delay: .4 });

      if (finePointer) {
        const visual = $('#heroVisual');
        const rx = gsap.quickTo('#devices', 'rotationX', { duration: 1, ease: 'power3' });
        const ry = gsap.quickTo('#devices', 'rotationY', { duration: 1, ease: 'power3' });
        const px = gsap.quickTo('.phone', 'x', { duration: 1.2, ease: 'power3' });
        $('.hero').addEventListener('pointermove', (e) => {
          const r = visual.getBoundingClientRect();
          const nx = (e.clientX - (r.left + r.width / 2)) / window.innerWidth;   // -0.5 → 0.5
          const ny = (e.clientY - (r.top + r.height / 2)) / window.innerHeight;
          ry(nx * 16);
          rx(-ny * 10);
          px(nx * 18);
        });
        $('.hero').addEventListener('pointerleave', () => { rx(0); ry(0); px(0); });
      }
    }

    // Leaf & twig particles drifting slowly behind the hero
    const particleBox = $('#particles');
    const particleTweens = [];
    const count = window.innerWidth < 640 ? 7 : 13;
    for (let i = 0; i < count; i++) {
      const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      const use = document.createElementNS('http://www.w3.org/2000/svg', 'use');
      const isTwig = i % 4 === 0;
      use.setAttribute('href', isTwig ? '#twig' : '#leaf');
      svg.appendChild(use);
      svg.setAttribute('class', 'particle' + (i % 3 === 0 ? ' gold' : ''));
      const size = gsap.utils.random(18, isTwig ? 56 : 40);
      svg.style.width = size + 'px';
      svg.style.height = size + 'px';
      svg.style.left = gsap.utils.random(2, 96) + '%';
      svg.style.top = gsap.utils.random(4, 92) + '%';
      particleBox.appendChild(svg);
      gsap.set(svg, { rotation: gsap.utils.random(0, 360) });
      if (!reduceMotion) {
        particleTweens.push(gsap.to(svg, {
          x: `+=${gsap.utils.random(-90, 90)}`,
          y: `+=${gsap.utils.random(-120, 60)}`,
          rotation: `+=${gsap.utils.random(-70, 70)}`,
          duration: gsap.utils.random(12, 22),
          ease: 'sine.inOut', yoyo: true, repeat: -1,
        }));
      }
    }
    // Pause the particles when the hero is off-screen (saves battery)
    ScrollTrigger.create({
      trigger: '.hero', start: 'top top', end: 'bottom top',
      onLeave: () => particleTweens.forEach((t) => t.pause()),
      onEnterBack: () => particleTweens.forEach((t) => t.resume()),
    });

    /* ---------- 4. Lenis smooth scrolling (synced with ScrollTrigger) ---------- */
    let lenis = null;
    if (!reduceMotion && window.Lenis) {
      lenis = new Lenis({ lerp: .16, wheelMultiplier: 1.3, smoothWheel: true, syncTouch: false, touchMultiplier: 1 });
      lenis.on('scroll', ScrollTrigger.update);
      gsap.ticker.add((time) => lenis.raf(time * 1000));
      gsap.ticker.lagSmoothing(0);
    }
    window.__lenis = lenis;      // shared with the modal & menu code below

    /* ---------- 6. Thin gold scroll progress line ---------- */
    const bar = $('#scrollProgress');
    ScrollTrigger.create({
      start: 0, end: 'max',
      onUpdate: (self) => gsap.set(bar, { scaleX: self.progress }),
    });

    /* ---------- 7a. Sections "settle in": fade + slide up + slight scale ---------- */
    const fromVars = reduceMotion ? { opacity: 0 } : { opacity: 0, y: 50, scale: .97 };
    const toVars = reduceMotion ? { opacity: 1 } : { opacity: 1, y: 0, scale: 1 };

    $$('[data-reveal]').forEach((el) => {
      gsap.fromTo(el, fromVars, {
        ...toVars, duration: 1.2,
        scrollTrigger: { trigger: el, start: 'top 87%', once: true },
      });
    });

    // Cards appear in a gentle stagger
    $$('[data-stagger]').forEach((group) => {
      const items = [...group.children];
      gsap.set(items, reduceMotion ? { opacity: 0 } : { opacity: 0, y: 70, scale: .95 });
      ScrollTrigger.batch(items, {
        start: 'top 90%', once: true,
        onEnter: (batch) => gsap.to(batch, { ...toVars, duration: 1.1, stagger: .12, overwrite: 'auto' }),
      });
    });

    /* ---------- 7b. Parallax layers (decor moves slower than content) ---------- */
    if (!reduceMotion) {
      $$('[data-speed]').forEach((el) => {
        const speed = parseFloat(el.dataset.speed) || 0;
        gsap.set(el, { rotation: parseFloat(el.dataset.rot) || 0 });
        gsap.fromTo(el, { y: () => -speed * 250 }, {
          y: () => speed * 250, ease: 'none',
          scrollTrigger: { trigger: el.closest('section') || el, start: 'top bottom', end: 'bottom top', scrub: true, invalidateOnRefresh: true },
        });
      });
      // Hero background drifts slower than the hero content
      gsap.to('.hero-bg', { yPercent: 16, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });
      gsap.to('.hero-visual', { y: -70, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });
    } else {
      $$('[data-rot]').forEach((el) => gsap.set(el, { rotation: parseFloat(el.dataset.rot) || 0 }));
    }

    /* ---------- 8. Counters outside the hero ---------- */
    $$('[data-count]').forEach((el) => {
      if (el.closest('.hero')) return;
      const run = prepareCounter(el);
      if (!run) return;
      if (reduceMotion) { el.textContent = el.dataset.count.replace(/\B(?=(\d{3})+(?!\d))/g, ',') + (el.dataset.suffix || ''); return; }
      ScrollTrigger.create({ trigger: el, start: 'top 92%', once: true, onEnter: run });
    });

    /* ---------- 9. "How it works": the line draws and lights each step ---------- */
    const steps = $$('.step');
    const lightSteps = (p) => steps.forEach((s, i) => s.classList.toggle('is-lit', p >= (i / (steps.length - 1)) * .97 + .01));
    const timelineAnim = (prop) => {
      if (reduceMotion) { gsap.set('#timelineFill', { scaleX: 1, scaleY: 1 }); lightSteps(1); return; }
      gsap.fromTo('#timelineFill', { scaleX: prop === 'scaleX' ? 0 : 1, scaleY: prop === 'scaleY' ? 0 : 1 }, {
        [prop]: 1, ease: 'none',
        scrollTrigger: {
          trigger: '#timeline', start: 'top 72%', end: 'bottom 58%', scrub: .6,
          onUpdate: (self) => lightSteps(self.progress),
        },
      });
    };
    mm.add('(min-width: 641px)', () => timelineAnim('scaleX'));
    mm.add('(max-width: 640px)', () => timelineAnim('scaleY'));

    /* ---------- 10. Case study: pinned "before → after" wipe ---------- */
    const after = $('#shotAfter');
    const handle = $('#wipeHandle');
    if (reduceMotion) {
      // Calm version: a static half-and-half split
      gsap.set(after, { clipPath: 'inset(0 50% 0 0)' });
      gsap.set(handle, { left: '50%', opacity: 1 });
      gsap.set('.case-hint', { display: 'none' });
    } else {
      const buildWipe = (st) => {
        const tl = gsap.timeline({ scrollTrigger: st });
        tl.fromTo(after, { clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0% 0 0)', ease: 'none', duration: 1 })
          .fromTo(handle, { left: '0%', opacity: 1 }, { left: '100%', ease: 'none', duration: 1 }, 0)
          .to(handle, { opacity: 0, duration: .08 }, .94)
          .to('.case-hint', { opacity: 0, duration: .2 }, .7);
        return tl;
      };
      // Laptop: pin the section while the wipe plays
      mm.add('(min-width: 961px)', () => {
        buildWipe({ trigger: '#casePin', start: 'top top', end: '+=120%', pin: true, scrub: .8, anticipatePin: 1 });
      });
      // Mobile/tablet: no pin, the wipe follows the frame as it scrolls past
      mm.add('(max-width: 960px)', () => {
        buildWipe({ trigger: '.case-visual', start: 'top 75%', end: 'bottom 35%', scrub: .8 });
      });
    }

    /* ---------- Footer flourish & big contact headline ---------- */
    const contactChars = splitChars($('.contact-title'));
    gsap.fromTo(contactChars, reduceMotion ? { opacity: .2 } : { opacity: .12, y: 40 }, {
      opacity: 1, y: 0, stagger: .05, ease: 'none',
      scrollTrigger: { trigger: '.contact-title', start: 'top 88%', end: 'top 38%', scrub: 1 },
    });
    if (!reduceMotion) {
      gsap.fromTo('.footer-word span', { yPercent: 70, opacity: 0 }, {
        yPercent: 0, opacity: 1, ease: 'none',
        scrollTrigger: { trigger: '.footer', start: 'top bottom', end: 'top 45%', scrub: 1 },
      });
    }

    /* ---------- 11a. Custom cursor: gold dot + trailing ring ---------- */
    if (finePointer && !reduceMotion) {
      document.documentElement.classList.add('has-cursor');
      const dot = $('.cursor-dot');
      const ring = $('.cursor-ring');
      gsap.set([dot, ring], { x: -100, y: -100 });
      const dx = gsap.quickTo(dot, 'x', { duration: .12, ease: 'power3' });
      const dy = gsap.quickTo(dot, 'y', { duration: .12, ease: 'power3' });
      const rx = gsap.quickTo(ring, 'x', { duration: .5, ease: 'power3' });
      const ry = gsap.quickTo(ring, 'y', { duration: .5, ease: 'power3' });
      window.addEventListener('pointermove', (e) => { dx(e.clientX); dy(e.clientY); rx(e.clientX); ry(e.clientY); }, { passive: true });

      const interactive = 'a, button, [role="button"], input, .tilt, label';
      document.addEventListener('pointerover', (e) => { if (e.target.closest(interactive)) ring.classList.add('is-hover'); });
      document.addEventListener('pointerout', (e) => {
        if (e.target.closest(interactive) && !(e.relatedTarget && e.relatedTarget.closest && e.relatedTarget.closest(interactive))) ring.classList.remove('is-hover');
      });
      document.addEventListener('pointerdown', () => ring.classList.add('is-down'));
      document.addEventListener('pointerup', () => ring.classList.remove('is-down'));
      document.documentElement.addEventListener('pointerleave', () => gsap.to([dot, ring], { opacity: 0, duration: .3 }));
      document.documentElement.addEventListener('pointerenter', () => gsap.to([dot, ring], { opacity: 1, duration: .3 }));
    }

    /* ---------- 11b. Magnetic buttons ---------- */
    if (finePointer && !reduceMotion) {
      $$('.magnetic').forEach((el) => {
        const xTo = gsap.quickTo(el, 'x', { duration: .7, ease: 'elastic.out(1, .5)' });
        const yTo = gsap.quickTo(el, 'y', { duration: .7, ease: 'elastic.out(1, .5)' });
        el.addEventListener('pointermove', (e) => {
          const r = el.getBoundingClientRect();
          xTo((e.clientX - (r.left + r.width / 2)) * .28);
          yTo((e.clientY - (r.top + r.height / 2)) * .38);
        });
        el.addEventListener('pointerleave', () => { xTo(0); yTo(0); });
      });
    }

    /* ---------- 11c. Cards: gentle 3D tilt + lift ---------- */
    if (finePointer && !reduceMotion) {
      $$('.tilt').forEach((card) => {
        gsap.set(card, { transformPerspective: 900 });
        const rX = gsap.quickTo(card, 'rotationX', { duration: .7, ease: 'power3' });
        const rY = gsap.quickTo(card, 'rotationY', { duration: .7, ease: 'power3' });
        card.addEventListener('pointerenter', () => gsap.to(card, { z: 26, duration: .6 }));
        card.addEventListener('pointermove', (e) => {
          const r = card.getBoundingClientRect();
          rY(((e.clientX - r.left) / r.width - .5) * 9);
          rX(-((e.clientY - r.top) / r.height - .5) * 9);
        });
        card.addEventListener('pointerleave', () => { rX(0); rY(0); gsap.to(card, { z: 0, duration: .8 }); });
      });
    }

    // Recalculate trigger positions once web fonts have settled
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => ScrollTrigger.refresh());
  }

  /* ==========================================================================
     Everything below works with or without GSAP.
     ========================================================================== */

  const lenis = () => window.__lenis || null;

  /* ---------- Liquid button fill starts where the cursor enters ---------- */
  $$('.btn').forEach((btn) => {
    const setOrigin = (e) => {
      const r = btn.getBoundingClientRect();
      btn.style.setProperty('--x', `${e.clientX - r.left}px`);
      btn.style.setProperty('--y', `${e.clientY - r.top}px`);
    };
    btn.addEventListener('pointerenter', setOrigin);
    btn.addEventListener('pointerleave', setOrigin);
  });

  /* ---------- 4b. Smooth anchor scrolling ---------- */
  $$('a[href^="#"]').forEach((a) => {
    a.addEventListener('click', (e) => {
      const id = a.getAttribute('href');
      if (id.length < 2) return;
      const target = $(id);
      if (!target) return;
      e.preventDefault();
      closeMenu();
      const navH = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--nav-h')) || 84;
      const offset = id === '#top' ? 0 : -(navH + 12);
      if (lenis()) {
        lenis().scrollTo(id === '#top' ? 0 : target, { offset, duration: .65, easing: (t) => 1 - Math.pow(1 - t, 3) });
      } else {
        const y = id === '#top' ? 0 : target.getBoundingClientRect().top + window.scrollY + offset;
        window.scrollTo({ top: y, behavior: reduceMotion ? 'auto' : 'smooth' });
      }
      // Move keyboard focus to the section without jumping
      if (id !== '#top') {
        target.setAttribute('tabindex', '-1');
        target.focus({ preventScroll: true });
      }
    });
  });

  /* ---------- 5. Navbar: frosted + shrinks on scroll, active link, mobile menu ---------- */
  const nav = $('#nav');
  const onScroll = () => nav.classList.toggle('is-scrolled', window.scrollY > 30);
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  // Highlight the nav link for the section in view
  const navMap = new Map($$('.nav-links a').map((a) => [a.getAttribute('href').slice(1), a]));
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        const link = navMap.get(en.target.id);
        if (link && en.isIntersecting) {
          navMap.forEach((l) => l.classList.remove('is-active'));
          link.classList.add('is-active');
        }
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    navMap.forEach((_, id) => { const s = document.getElementById(id); if (s) io.observe(s); });
  }

  const toggle = $('#navToggle');
  const links = $('#navLinks');
  function closeMenu() {
    if (!links.classList.contains('is-open')) return;
    links.classList.remove('is-open');
    toggle.setAttribute('aria-expanded', 'false');
    toggle.setAttribute('aria-label', 'Open menu');
    lenis() && lenis().start();
  }
  toggle.addEventListener('click', () => {
    const open = !links.classList.contains('is-open');
    links.classList.toggle('is-open', open);
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    if (lenis()) open ? lenis().stop() : lenis().start();
    if (open && hasGSAP && !reduceMotion) {
      gsap.fromTo($$('a', links), { y: 24, opacity: 0 }, { y: 0, opacity: 1, duration: .6, stagger: .06, delay: .1 });
    }
  });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeMenu(); });

  // Scroll progress fallback without GSAP
  if (!hasGSAP) {
    const bar = $('#scrollProgress');
    window.addEventListener('scroll', () => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      bar.style.transform = `scaleX(${max > 0 ? window.scrollY / max : 0})`;
    }, { passive: true });
  }

  /* ==========================================================================
     12. CHATBOT DEMO (scripted, rule-based, no API key)
     ========================================================================== */
  const chatLog = $('#chatLog');
  const chatForm = $('#chatForm');
  const chatInput = $('#chatInput');
  const soundBtn = $('#chatSound');
  let soundOn = false;
  let audioCtx = null;
  let queue = Promise.resolve();

  const CTA_WA = (label = 'Continue on WhatsApp', text = 'Hi Webnest! I tried your chatbot demo and would like to know more.') =>
    `<a class="msg-cta" href="${waLink(text)}" target="_blank" rel="noopener">${label} →</a>`;

  // Each intent: words/phrases that trigger it, and the reply (HTML we control).
  const intents = [
    { id: 'thanks', keys: ['thanks', 'thank you', 'thx', 'shukriya', 'shukria', 'jazakallah', 'jazak'],
      reply: () => `<p>Anytime! If you'd like to talk it through properly, Kinza is one tap away.</p>${CTA_WA()}` },
    { id: 'salam', keys: ['salam', 'salaam', 'aoa', 'assalam', 'asalam'],
      reply: () => `<p>Wa Alaikum Assalam! How can I help today? You can ask about prices, timelines or WhatsApp ordering.</p>` },
    { id: 'hi', keys: ['hi', 'hello', 'hey', 'hiya', 'good morning', 'good evening'],
      reply: () => `<p>Hello and welcome! I can tell you what we build, what it costs and how long it takes. What would you like to know?</p>` },
    { id: 'audit', keys: ['website check', 'free check', 'audit', 'review my site', 'check my site', 'check my website', 'look at my site'],
      reply: () => `<p>Yes — send us the link to your site and we'll do a <b>free website check</b>, then share clear, practical notes.</p>${CTA_WA('Get a free website check', "Hi Webnest, I'd like a free website check for: ")}` },
    { id: 'booking', keys: ['booking', 'appointment', 'salon', 'clinic', 'slot', 'slots'],
      reply: () => `<p>Yes! For salons and clinics we build <b>online booking</b>: clients pick a day and time on their phone, and the booking lands on the business's WhatsApp, already written.</p><p>It's available as an add-on from <b>Rs 20,000</b>.</p>${CTA_WA('Ask about booking', 'Hi Webnest, I would like to know more about online booking for my salon or clinic.')}` },
    { id: 'qr', keys: ['qr', 'qr code', 'digital menu', 'qr menu', 'qr ordering', 'table qr'],
      reply: () => `<p>We make <b>digital menus with QR ordering</b> for cafés. A QR code on each table opens the menu on a phone, and orders go to the café's WhatsApp with items and totals.</p><p>It's available as an add-on from <b>Rs 20,000</b>.</p>${CTA_WA('Ask about a QR menu', 'Hi Webnest, I would like to know more about a digital menu and QR ordering for my café.')}` },
    { id: 'whatsapp', keys: ['whatsapp', 'whats app', 'order on', 'ordering', 'orders'],
      reply: () => `<p>Yes, it's one of our favourites! Customers browse your menu or products, tap <b>Order on WhatsApp</b>, and the order lands in your chat already written: items, quantities and total. No app, no commission.</p><p>Want to see it? Try the café demo below.</p><a class="msg-cta" href="#demos" data-open-demo="demoCafe">Open café demo →</a>` },
    { id: 'language', keys: ['urdu', 'roman', 'language', 'zaban', 'zuban', 'english'],
      reply: () => `<p>Ji bilkul! Our chatbots chat in English, Urdu and Roman Urdu, so your customers can type however they're comfortable.</p>` },
    { id: 'time', keys: ['how long', 'kitne din', 'kitna time', 'kab tak', 'kab', 'timeline', 'weeks', 'days', 'deadline', 'fast', 'quick', 'jaldi'],
      reply: () => `<p>Most business websites go live in <b>2–3 weeks</b>. Online stores usually take <b>3–4 weeks</b>, and a WhatsApp + AI add-on is about <b>a week</b>.</p><p>We'll give you a clear timeline on our first call.</p>` },
    { id: 'price', keys: ['price', 'prices', 'cost', 'how much', 'kitna', 'kitne', 'kitni', 'qeemat', 'keemat', 'rate', 'budget', 'charges', 'charge', 'fee', 'paise', 'package', 'packages'],
      reply: () => `<p>Here are our starting prices:</p><p>• Business Website: from <b>Rs 45,000</b><br>• Online Store: from <b>Rs 90,000</b><br>• WhatsApp + AI Add-on: from <b>Rs 20,000</b><br>• Online booking or a café QR menu, as an add-on: from <b>Rs 20,000</b><br>• Care Plan: from <b>Rs 12,000/month</b></p><p>Website checks are free. You get a fixed quote after a free call, and a 50% deposit gets us started.</p>` },
    { id: 'store', keys: ['shopify', 'woocommerce', 'store', 'shop', 'ecommerce', 'e-commerce', 'cod', 'cash on delivery', 'jazzcash', 'easypaisa', 'products'],
      reply: () => `<p>We build Shopify and WooCommerce stores with <b>Cash on Delivery, JazzCash and Easypaisa</b>, plus WhatsApp enquiries and live chat so customers can ask before they buy.</p><p>Online stores start from Rs 90,000.</p>` },
    { id: 'bot', keys: ['chatbot', 'chat bot', 'bot', 'ai', 'assistant', 'automation', 'automate'],
      reply: () => `<p>Our AI chatbots answer common questions, share menus and prices, take bookings and send serious customers to your WhatsApp, day and night. We also set up automations like instant lead replies, review requests and daily reports.</p><p>You're chatting with a simple demo right now!</p>` },
    { id: 'seo', keys: ['google', 'seo', 'maps', 'search', 'rank', 'found', 'business profile'],
      reply: () => `<p>We set up and polish your <b>Google Business Profile</b> and local SEO, so people searching "near me" in DHA or Gulberg find you first.</p>` },
    { id: 'workshop', keys: ['workshop', 'webinar', 'learn', 'class', 'course', 'teach', 'training'],
      reply: () => `<p>Our online workshop <b>"Learn to build your own online store"</b> starts in February 2027. Seats are limited and fees start from Rs 1,500.</p><a class="msg-cta" href="#workshops">See workshop details →</a>` },
    { id: 'who', keys: ['who', 'kinza', 'founder', 'team', 'about you', 'lahore', 'where'],
      reply: () => `<p>Webnest Studio is a Lahore-based studio founded by <b>Kinza Amjad</b>, a 19-year-old developer. You work with her directly, from the first call to launch.</p>` },
    { id: 'book', keys: ['book', 'call', 'meet', 'meeting', 'contact', 'talk', 'baat', 'number', 'reach', 'hire', 'start'],
      reply: () => `<p>Lovely! The quickest way is WhatsApp. Say hi and Kinza will reply personally to set up a <b>free call</b> at a time that suits you.</p>${CTA_WA('Book a free call on WhatsApp', 'Hi Webnest! I would like to book a free call about my business.')}` },
    { id: 'build', keys: ['build', 'make', 'create', 'service', 'services', 'what do you', 'offer', 'banate', 'website', 'websites', 'design', 'logo', 'menu'],
      reply: () => `<p>We help Lahore businesses get more customers online. We build:</p><p>• Websites and landing pages<br>• Online stores with COD, JazzCash and Easypaisa<br>• AI chatbots for websites and WhatsApp<br>• Online booking for salons and clinics, and QR menus for cafés<br>• WhatsApp ordering, Google profile setup and branding</p><p>We also offer a free website check if you already have a site. What kind of business do you run?</p>` },
  ];
  const fallback = () => `<p>Good question! I'm only a demo, so I know the basics: what we build, prices, timelines and WhatsApp ordering. For anything else, Kinza can answer you directly.</p>${CTA_WA()}`;

  // Pre-build one regex per intent (word boundaries so "hi" doesn't match "this")
  const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  intents.forEach((it) => { it.re = new RegExp(`(^|[^a-z])(${it.keys.map(escapeRe).join('|')})(?=$|[^a-z])`, 'i'); });

  function matchIntent(text) {
    const t = text.toLowerCase();
    // Greetings/thanks only win when the message is short (e.g. "hi!" not "hi, how much…")
    const short = t.split(/\s+/).length <= 3;
    for (const it of intents) {
      if (['thanks', 'salam', 'hi'].includes(it.id) && !short) continue;
      if (it.re.test(t)) return it;
    }
    return null;
  }

  function scrollChat() {
    const go = () => { chatLog.scrollTop = chatLog.scrollHeight; };
    go();
    requestAnimationFrame(() => { go(); requestAnimationFrame(go); });
  }

  function pop(el) {
    if (hasGSAP && !reduceMotion) {
      gsap.fromTo(el, { opacity: 0, scale: .82, y: 12 }, {
        opacity: 1, scale: 1, y: 0, duration: .55, ease: 'back.out(1.7)',
        onUpdate: scrollChat,
        onComplete: scrollChat,
      });
    }
    scrollChat();
  }

  function addMessage(html, who) {
    const el = document.createElement('div');
    el.className = `msg ${who}`;
    if (who === 'user') el.textContent = html; else el.innerHTML = html;
    chatLog.appendChild(el);
    pop(el);
    scrollChat();
    return el;
  }

  function playPing() {
    if (!soundOn) return;
    try {
      audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
      const now = audioCtx.currentTime;
      [[880, 0], [1320, .09]].forEach(([freq, delay]) => {
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.type = 'sine';
        osc.frequency.value = freq;
        gain.gain.setValueAtTime(0.0001, now + delay);
        gain.gain.exponentialRampToValueAtTime(0.05, now + delay + .02);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + delay + .35);
        osc.connect(gain).connect(audioCtx.destination);
        osc.start(now + delay);
        osc.stop(now + delay + .4);
      });
    } catch (err) { /* sound is optional */ }
  }

  function botReply(html) {
    queue = queue.then(async () => {
      const typing = document.createElement('div');
      typing.className = 'msg bot typing';
      typing.setAttribute('aria-label', 'Assistant is typing');
      typing.innerHTML = '<i></i><i></i><i></i>';
      chatLog.appendChild(typing);
      pop(typing);
      scrollChat();
      const plainLength = html.replace(/<[^>]+>/g, '').length;
      await wait(Math.min(1500, 550 + plainLength * 4));
      typing.remove();
      addMessage(html, 'bot');
      playPing();
    });
    return queue;
  }

  function ask(text, intentId) {
    const clean = text.trim();
    if (!clean) return;
    addMessage(clean, 'user');
    const it = intentId ? intents.find((i) => i.id === intentId) : matchIntent(clean);
    botReply(it ? it.reply() : fallback());
  }

  $$('#chatQuick button').forEach((b) => b.addEventListener('click', () => ask(b.textContent, b.dataset.q)));
  chatForm.addEventListener('submit', (e) => {
    e.preventDefault();
    ask(chatInput.value);
    chatInput.value = '';
  });

  // Links inside bot messages: in-page anchors scroll smoothly, demo links open the demo
  chatLog.addEventListener('click', (e) => {
    const a = e.target.closest('a[href^="#"]');
    if (!a) return;
    e.preventDefault();
    if (a.dataset.openDemo) { openModal(a.dataset.openDemo, a); return; }
    const target = $(a.getAttribute('href'));
    const navH = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--nav-h')) || 84;
    if (lenis()) lenis().scrollTo(target, { offset: -(navH + 12), duration: .65 });
    else target.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth' });
  });

  soundBtn.addEventListener('click', () => {
    soundOn = !soundOn;
    soundBtn.setAttribute('aria-pressed', String(soundOn));
    soundBtn.setAttribute('aria-label', `Notification sound: ${soundOn ? 'on' : 'off'}`);
    if (soundOn) playPing();
  });

  // Welcome message the first time the chat scrolls into view
  let welcomed = false;
  const welcome = () => {
    if (welcomed) return;
    welcomed = true;
    botReply('<p>Hi! I\'m the Webnest assistant. Ask me anything about websites, prices or WhatsApp ordering, or tap a question below.</p>');
  };
  if ('IntersectionObserver' in window) {
    const cio = new IntersectionObserver((en) => { if (en[0].isIntersecting) { welcome(); cio.disconnect(); } }, { threshold: .35 });
    cio.observe($('#chat'));
  } else { welcome(); }

  /* ==========================================================================
     13. DEMO MODALS
     ========================================================================== */
  function openModal(id) {
    const dialog = document.getElementById(id);
    if (!dialog || dialog.open) return;
    dialog.showModal();
    lenis() && lenis().stop();
    document.documentElement.classList.remove('has-cursor');     // the dialog sits above the custom cursor
    dialog.dataset.cursor = finePointer && !reduceMotion && hasGSAP ? '1' : '';
    const panel = $('.modal-panel', dialog);
    if (hasGSAP && !reduceMotion) {
      gsap.fromTo(panel, { opacity: 0, scale: .86, y: 30 }, { opacity: 1, scale: 1, y: 0, duration: .75, ease: 'expo.out' });
      gsap.fromTo($('.device-phone, .device-browser', panel), { y: 40, rotationX: 10, opacity: 0 }, { y: 0, rotationX: 0, opacity: 1, duration: 1, delay: .12, ease: 'expo.out', transformPerspective: 1000 });
    }
  }

  function closeModal(dialog) {
    if (!dialog.open || dialog.dataset.closing) return;
    const done = () => {
      dialog.close();
      delete dialog.dataset.closing;
      lenis() && lenis().start();
      if (dialog.dataset.cursor) document.documentElement.classList.add('has-cursor');
    };
    if (hasGSAP && !reduceMotion) {
      dialog.dataset.closing = '1';
      gsap.to($('.modal-panel', dialog), { opacity: 0, scale: .94, y: 20, duration: .35, ease: 'power2.in', onComplete: done });
    } else { done(); }
  }

  $$('[data-demo]').forEach((card) => card.addEventListener('click', () => openModal(card.dataset.demo)));
  $$('.modal').forEach((dialog) => {
    $('.modal-close', dialog).addEventListener('click', () => closeModal(dialog));
    dialog.addEventListener('cancel', (e) => { e.preventDefault(); closeModal(dialog); });  // Esc key
    dialog.addEventListener('click', (e) => { if (e.target === dialog) closeModal(dialog); }); // click backdrop
  });

  /* ---------- (a) Café menu with WhatsApp ordering ---------- */
  const cafeItems = [
    { id: 'c1', cat: 'chai', name: 'Doodh Patti', desc: 'Slow-brewed, extra creamy', price: 250, bg: 'linear-gradient(135deg,#d9b98a,#a87a46)' },
    { id: 'c2', cat: 'chai', name: 'Kashmiri Chai', desc: 'Pink tea, pistachio, almond', price: 350, bg: 'linear-gradient(135deg,#f0c4c4,#c98b8b)' },
    { id: 'c3', cat: 'chai', name: 'Karak Chai', desc: 'Strong, spiced, cardamom', price: 300, bg: 'linear-gradient(135deg,#c79a63,#7a4f26)' },
    { id: 'b1', cat: 'bites', name: 'Club Sandwich', desc: 'Grilled chicken, egg, fries', price: 650, bg: 'linear-gradient(135deg,#c5d3a6,#6f8f5b)' },
    { id: 'b2', cat: 'bites', name: 'Chicken Tikka Panini', desc: 'Smoky tikka, cheese, mint mayo', price: 750, bg: 'linear-gradient(135deg,#e8b26a,#b5652a)' },
    { id: 'b3', cat: 'bites', name: 'Loaded Fries', desc: 'Cheese sauce, jalapeño', price: 550, bg: 'linear-gradient(135deg,#f3d77a,#d19a2a)' },
    { id: 's1', cat: 'sweet', name: 'Molten Lava Cake', desc: 'Warm centre, vanilla scoop', price: 550, bg: 'linear-gradient(135deg,#7a4a33,#3a2117)' },
    { id: 's2', cat: 'sweet', name: 'Gulab Jamun Cheesecake', desc: 'Our house favourite', price: 650, bg: 'linear-gradient(135deg,#f1dcc0,#b8743f)' },
  ];
  const cart = {};
  let cafeCat = 'all';
  const cafeMenu = $('#cafeMenu');
  const cafeBar = $('#cafeBar');

  function renderCafe() {
    cafeMenu.innerHTML = '';
    cafeItems.filter((i) => cafeCat === 'all' || i.cat === cafeCat).forEach((item) => {
      const qty = cart[item.id] || 0;
      const li = document.createElement('li');
      li.className = 'cafe-item';
      li.innerHTML = `
        <span class="cafe-thumb" style="background:${item.bg}" aria-hidden="true"></span>
        <div><b>${item.name}</b><small>${item.desc}</small><small class="cafe-price">${rupees(item.price)}</small></div>
        <div class="cafe-qty">
          ${qty ? `<button type="button" data-act="minus" data-id="${item.id}" aria-label="Remove one ${item.name}">−</button><span>${qty}</span>` : ''}
          <button type="button" class="add" data-act="plus" data-id="${item.id}" aria-label="Add ${item.name}">+</button>
        </div>`;
      cafeMenu.appendChild(li);
    });
    const count = Object.values(cart).reduce((a, b) => a + b, 0);
    const total = cafeItems.reduce((sum, i) => sum + (cart[i.id] || 0) * i.price, 0);
    cafeBar.disabled = count === 0;
    $('#cafeBarText').textContent = count ? `Order on WhatsApp · ${rupees(total)}` : 'Add items to order';
    cafeBar.setAttribute('aria-label', count ? `Order ${count} item${count > 1 ? 's' : ''} on WhatsApp, total ${rupees(total)}` : 'Add items to order');
  }

  cafeMenu.addEventListener('click', (e) => {
    const b = e.target.closest('button[data-act]');
    if (!b) return;
    const id = b.dataset.id;
    cart[id] = Math.max(0, (cart[id] || 0) + (b.dataset.act === 'plus' ? 1 : -1));
    renderCafe();
    const again = cafeMenu.querySelector(`button[data-act="plus"][data-id="${id}"]`);
    if (again) again.focus({ preventScroll: true });
    if (hasGSAP && !reduceMotion) gsap.fromTo(cafeBar, { scale: .97 }, { scale: 1, duration: .5, ease: 'back.out(2)' });
  });

  $$('#cafeApp .cafe-tabs button').forEach((t) => t.addEventListener('click', () => {
    $$('#cafeApp .cafe-tabs button').forEach((x) => x.classList.toggle('is-on', x === t));
    cafeCat = t.dataset.cat;
    renderCafe();
    if (hasGSAP && !reduceMotion) gsap.fromTo('#cafeMenu .cafe-item', { opacity: 0, y: 12 }, { opacity: 1, y: 0, stagger: .05, duration: .45 });
  }));

  cafeBar.addEventListener('click', () => {
    const lines = cafeItems.filter((i) => cart[i.id]).map((i) => `${cart[i.id]} × ${i.name} (${rupees(cart[i.id] * i.price)})`);
    const total = cafeItems.reduce((sum, i) => sum + (cart[i.id] || 0) * i.price, 0);
    $('#cafeWaMsg').textContent = `Assalam-o-Alaikum! I'd like to order:\n${lines.join('\n')}\nTotal: ${rupees(total)}\nPickup, please.`;
    const wa = $('#cafeWa');
    const reply = $('#cafeWaReply');
    reply.style.visibility = 'hidden';
    wa.classList.add('is-open');
    wa.setAttribute('aria-hidden', 'false');
    $('#cafeBack').focus();
    setTimeout(() => { reply.style.visibility = 'visible'; pop(reply); }, 1300);
  });
  $('#cafeBack').addEventListener('click', () => {
    const wa = $('#cafeWa');
    wa.classList.remove('is-open');
    wa.setAttribute('aria-hidden', 'true');
    cafeBar.focus();
  });
  renderCafe();

  /* ---------- (b) Clinic appointment booking ---------- */
  const daysBox = $('#clinicDays');
  const slotsBox = $('#clinicSlots');
  const confirmBtn = $('#clinicConfirm');
  const SLOTS = ['10:00 am', '10:30 am', '11:30 am', '12:00 pm', '4:00 pm', '4:30 pm', '5:30 pm', '6:30 pm'];
  const booking = { service: 'Check-up', day: null, dayIndex: 0, slot: null };

  // Next six working days (clinic closed on Sundays in this demo)
  const days = [];
  for (let d = new Date(), i = 0; days.length < 6 && i < 14; i++) {
    const day = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1 + i);
    if (day.getDay() !== 0) days.push(day);
  }

  function chipGroup(box, onPick) {
    box.addEventListener('click', (e) => {
      const chip = e.target.closest('.chip');
      if (!chip || chip.disabled) return;
      $$('.chip', box).forEach((c) => { c.classList.toggle('is-on', c === chip); c.setAttribute('aria-pressed', String(c === chip)); });
      onPick(chip);
    });
  }

  function renderSlots() {
    slotsBox.innerHTML = '';
    SLOTS.forEach((s, i) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'chip';
      b.textContent = s;
      b.setAttribute('aria-pressed', 'false');
      if ((i + booking.dayIndex) % 3 === 0) { b.disabled = true; b.setAttribute('aria-label', `${s}, already booked`); }
      slotsBox.appendChild(b);
    });
    booking.slot = null;
    updateConfirm();
  }

  function updateConfirm() {
    const ready = booking.day && booking.slot;
    confirmBtn.disabled = !ready;
    confirmBtn.querySelector('span').textContent = ready
      ? `Confirm · ${booking.day.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' })}, ${booking.slot}`
      : booking.day ? 'Choose a time' : 'Choose a day and time';
  }

  days.forEach((d, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'chip';
    b.setAttribute('aria-pressed', 'false');
    b.dataset.index = i;
    b.innerHTML = `<small>${d.toLocaleDateString('en-GB', { weekday: 'short' })}</small><b>${d.getDate()}</b>`;
    b.setAttribute('aria-label', d.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' }));
    daysBox.appendChild(b);
  });

  chipGroup($('#clinicServices'), (chip) => { booking.service = chip.textContent; });
  chipGroup(daysBox, (chip) => { booking.dayIndex = +chip.dataset.index; booking.day = days[booking.dayIndex]; renderSlots(); });
  chipGroup(slotsBox, (chip) => { booking.slot = chip.textContent; updateConfirm(); });
  renderSlots();

  confirmBtn.addEventListener('click', () => {
    $('#clinicSummary').textContent = `${booking.service} on ${booking.day.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })} at ${booking.slot}.`;
    $('#clinicForm').hidden = true;
    $('#clinicDone').hidden = false;
    if (hasGSAP && !reduceMotion) {
      gsap.fromTo('#clinicDone .done-tick', { scale: 0, rotation: -30 }, { scale: 1, rotation: 0, duration: .7, ease: 'back.out(2)' });
      gsap.fromTo('#clinicDone > :not(.done-tick)', { opacity: 0, y: 14 }, { opacity: 1, y: 0, stagger: .08, duration: .5, delay: .2 });
    }
    $('#clinicReset').focus();
  });
  $('#clinicReset').addEventListener('click', () => {
    $('#clinicDone').hidden = true;
    $('#clinicForm').hidden = false;
    booking.day = null;
    $$('.chip', daysBox).forEach((c) => { c.classList.remove('is-on'); c.setAttribute('aria-pressed', 'false'); });
    renderSlots();
  });

  /* ---------- (c) Clothing storefront ---------- */
  const products = [
    { name: 'Noor Lawn 3-Piece', cat: 'lawn', price: 6450, sizes: ['S', 'M', 'L'], bg: 'radial-gradient(circle at 30% 30%, #f6f1e7 0 10%, transparent 11%) 0 0/28px 28px, linear-gradient(160deg,#8fb39a,#3E6B4E)' },
    { name: 'Gulnar Printed Lawn', cat: 'lawn', price: 5900, sizes: ['S', 'M', 'L'], bg: 'repeating-linear-gradient(45deg,#e7c6a7 0 8px,#d9a77f 8px 16px)' },
    { name: 'Saba Embroidered Kurta', cat: 'kurta', price: 4200, sizes: ['S', 'M', 'L'], bg: 'radial-gradient(circle,#C9A227 0 2px,transparent 3px) 0 0/14px 14px, linear-gradient(#1F3D2B,#16301F)' },
    { name: 'Classic Cotton Kurta', cat: 'kurta', price: 3600, sizes: ['S', 'M', 'L'], bg: 'linear-gradient(90deg,#efe6d4 0 50%,#e6dac2 50%) 0 0/12px 12px' },
    { name: 'Chikankari Dupatta', cat: 'dupatta', price: 2800, sizes: [], bg: 'radial-gradient(circle at 50% 50%, #fff 0 18%, transparent 20%) 0 0/20px 20px, linear-gradient(#e8dfee,#c9b8d6)' },
    { name: 'Organza Dupatta', cat: 'dupatta', price: 3200, sizes: [], bg: 'linear-gradient(120deg,#f3d9a4,#C9A227 60%,#a8851a)' },
  ];
  const shopGrid = $('#shopGrid');
  const shopToast = $('#shopToast');
  let bagCount = 0;
  let toastTimer;

  function renderShop(cat = 'all') {
    shopGrid.innerHTML = '';
    products.forEach((p, idx) => {
      if (cat !== 'all' && p.cat !== cat) return;
      const li = document.createElement('li');
      li.className = 'shop-item';
      li.innerHTML = `
        <div class="shop-swatch" style="background:${p.bg}" role="img" aria-label="${p.name} fabric"></div>
        <div class="shop-info">
          <b>${p.name}</b><small>${rupees(p.price)}</small>
          <div class="shop-sizes">${p.sizes.length
            ? p.sizes.map((s, i) => `<button type="button" class="${i === 1 ? 'is-on' : ''}" aria-pressed="${i === 1}" aria-label="Size ${s}">${s}</button>`).join('')
            : '<small>One size</small>'}</div>
          <button type="button" class="shop-add" data-idx="${idx}">Add to bag</button>
        </div>`;
      shopGrid.appendChild(li);
    });
  }

  shopGrid.addEventListener('click', (e) => {
    const size = e.target.closest('.shop-sizes button');
    if (size) {
      $$('button', size.parentElement).forEach((b) => { b.classList.toggle('is-on', b === size); b.setAttribute('aria-pressed', String(b === size)); });
      return;
    }
    const add = e.target.closest('.shop-add');
    if (!add) return;
    const p = products[+add.dataset.idx];
    const chosen = add.closest('.shop-info').querySelector('.shop-sizes .is-on');
    bagCount += 1;
    $('#shopCount').textContent = bagCount;
    if (hasGSAP && !reduceMotion) gsap.fromTo('.shop-bag', { scale: 1.35 }, { scale: 1, duration: .6, ease: 'back.out(3)' });
    shopToast.textContent = `Added: ${p.name}${chosen ? ` (${chosen.textContent})` : ''}`;
    shopToast.classList.add('is-on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => shopToast.classList.remove('is-on'), 1800);
  });

  $$('#shopApp .shop-tabs button').forEach((t) => t.addEventListener('click', () => {
    $$('#shopApp .shop-tabs button').forEach((x) => x.classList.toggle('is-on', x === t));
    renderShop(t.dataset.cat);
    if (hasGSAP && !reduceMotion) gsap.fromTo('#shopGrid .shop-item', { opacity: 0, y: 14 }, { opacity: 1, y: 0, stagger: .06, duration: .45 });
  }));
  renderShop();
})();

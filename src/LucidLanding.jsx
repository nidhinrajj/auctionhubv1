// Sign-in landing in the lucid style: a floodlit arena at night behind misted glass, wiped clear by an auctioneer's
// gavel while the counter runs to 100%. The gavel strikes, the counter reads SOLD and the arena turns to day;
// scrolling dissolves it tile by tile into the dark sections below. The artwork is drawn in code (landingArt.js).
// Motion uses the Web Animations API and requestAnimationFrame (no animation library).
import React, {useEffect, useRef, useState} from 'react';
import {stadiumSVG, gavelSVG, GAVEL} from './landingArt.js';

// The finger's spiral in the 1920 × 1080 comp, and the middle of the wiped patch (origin of the expansion).
const PATH =
  'M919.486 547.507C899.916 481.274 1030.31 451.248 1074.72 498.165C1090.28 514.612 1103.31 591.523 1019.5 625.5' +
  'C927 663 762.922 637.74 788.275 514.612C804.037 438.067 910.59 386.617 961.741 377.257' +
  'C1088.06 354.142 1125.09 413.127 1153 440.379C1230.39 515.943 1236.2 660.976 992.431 730.647' +
  'C831.999 776.5 631.999 620.5 754 448.5';
const CENTER = {x: 958, y: 555};
const COMP = {w: 1920, h: 1080};
const RES = 0.5;            // fog canvas resolution
const BRUSH = 300;          // wipe width, comp px
const SWEEP = 1.2;          // seconds for a full wipe at full speed
const RAMP = 0.35;          // seconds to reach full speed
const WIPE_DELAY = 0.8;     // after the preloader starts
const FOG_BLUR = 17.3;      // comp px
const GRAIN_BLUR = 4.2;     // comp px
const EXPAND_TO = 7;
const TILE = {desktop: 180, mobile: 104};

// GSAP-equivalent easings: as CSS for WAAPI, as functions for rAF tweens.
const CB = {
  p1o: 'cubic-bezier(0.5,1,0.89,1)', p1i: 'cubic-bezier(0.11,0,0.5,0)', p1io: 'cubic-bezier(0.45,0,0.55,1)',
  p2o: 'cubic-bezier(0.33,1,0.68,1)', p2i: 'cubic-bezier(0.32,0,0.67,0)', p2io: 'cubic-bezier(0.65,0,0.35,1)',
};
const EZ = {
  p2o: t => 1 - (1 - t) ** 3, p2i: t => t ** 3,
  p2io: t => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2),
};
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const smoothstep = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
const reducedMotion = () => typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;

// A number tween on requestAnimationFrame. Returns a cancel function.
function tween({from, to, duration, delay = 0, ease = EZ.p2o, onUpdate, onDone}) {
  let raf = 0, start = 0;
  const step = now => {
    if (!start) start = now;
    const t = (now - start) / 1000 - delay;
    if (t < 0) { raf = requestAnimationFrame(step); return; }
    const k = clamp(t / duration, 0, 1);
    onUpdate(from + (to - from) * ease(k));
    if (k < 1) raf = requestAnimationFrame(step); else onDone?.();
  };
  raf = requestAnimationFrame(step);
  return () => cancelAnimationFrame(raf);
}

const blurIn = (el, delay, {blur = 10, duration = 0.6, y = null} = {}) => {
  if (!el) return null;
  el.style.opacity = '1';
  const from = {opacity: 0, filter: `blur(${blur}px)`}, to = {opacity: 1, filter: 'blur(0px)'};
  if (y != null) { from.transform = `translateY(${y})`; to.transform = 'translateY(0)'; }
  return el.animate([from, to], {duration: duration * 1000, delay: delay * 1000, easing: CB.p2o, fill: 'backwards'});
};
const revealChars = (root, delay) => {
  if (!root) return;
  root.style.opacity = '1';
  root.querySelectorAll('[data-line]').forEach(line => line.querySelectorAll('[data-char]').forEach((c, i) =>
    c.animate([{opacity: 0, filter: 'blur(18px)', transform: 'translateX(-30%)'}, {opacity: 1, filter: 'blur(0px)', transform: 'translateX(0)'}],
      {duration: 800, delay: (delay + i * 0.035) * 1000, easing: CB.p2o, fill: 'backwards'})));
};

function Chars({text}) {
  return [...text].map((ch, i) => <span key={i} data-char="" style={{display: 'inline-block', whiteSpace: 'pre'}}>{ch}</span>);
}
const ArrowUpRight = () => <svg viewBox="0 0 11.8536 11.8536" fill="none" stroke="currentColor" strokeWidth="1" aria-hidden="true"><path d="M11.3536 11.5V0.5H0.353553M11.3536 0.5L0.353553 11.5"/></svg>;

// Deterministic shuffle, so the tiles whiten in the same order on every visit.
function order(n) {
  let seed = 7;
  const rand = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
  const ranks = Array.from({length: n}, (_, i) => i);
  for (let i = n - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [ranks[i], ranks[j]] = [ranks[j], ranks[i]]; }
  return ranks;
}

export default function LucidLanding({auth}) {
  const reduced = useRef(reducedMotion()).current;
  const [urls, setUrls] = useState({});
  const [fog, setFog] = useState(null);          // decoded night image for the fog
  const [preloader, setPreloader] = useState(false);
  const [sceneOn, setSceneOn] = useState(false);
  const [wiped, setWiped] = useState(false);
  const [settled, setSettled] = useState(false); // reduced motion / failed load: shown without the intro
  const w = useRef({loaded: 0, ready: false, failed: false, shown: 0, expand: 1});
  const root = useRef(null), scene = useRef(null), tiles = useRef(null), clarity = useRef(null), nav = useRef(null);
  const pre = useRef({});

  // M0 · loading
  useEffect(() => {
    let alive = true;
    const made = [];
    const html = document.documentElement;
    html.classList.add('l-locked');
    try { history.scrollRestoration = 'manual'; } catch { /* old browsers */ }
    scrollTo(0, 0);
    const url = b => { const u = URL.createObjectURL(b); made.push(u); return u; };
    const fail = e => {
      if (!alive) return;
      console.error(e);
      w.current.failed = true;
      setPreloader(false);
      setSettled(true);
    };
    // the artwork is drawn in code, so there is nothing to download: decode it, then start
    const svg = text => url(new Blob([text], {type: 'image/svg+xml'}));
    const nightUrl = svg(stadiumSVG('night')), dayUrl = svg(stadiumSVG('day')), handUrl = svg(gavelSVG());
    w.current.loaded = 1;
    (async () => {
      try {
        const ni = new Image(); ni.src = nightUrl; await ni.decode();
        const c = document.createElement('canvas'); c.width = 1920; c.height = 1080;
        c.getContext('2d').drawImage(ni, 0, 0, 1920, 1080);
        const bmp = await createImageBitmap(c);
        if (!alive) return;
        if (!reduced) { setUrls(u => ({...u, night: nightUrl, hand: handUrl})); setFog(bmp); setPreloader(true); }
        const di = new Image(); di.src = dayUrl;
        try { await di.decode(); } catch { /* shown anyway */ }
        await Promise.all(['400 1em "Geist"', '500 1em "Geist"', 'italic 400 1em "Instrument Serif"']
          .map(f => document.fonts?.load(f).catch(() => null)));
        if (!alive) return;
        setUrls(u => ({...u, day: dayUrl, night: nightUrl}));
        w.current.ready = true;
        if (reduced) setSettled(true);
      } catch (e) { fail(e); }
    })();
    return () => { alive = false; html.classList.remove('l-locked'); made.forEach(u => URL.revokeObjectURL(u)); };
  }, [reduced]);

  // Reduced motion or a failed load: everything appears together, no preloader, day field at once.
  useEffect(() => {
    if (!settled) return;
    const el = root.current;
    setSceneOn(true);
    scene.current?.style.setProperty('--sun', '1');
    document.documentElement.classList.remove('l-locked');
    el?.querySelectorAll('[data-reveal]').forEach(n => {
      if (n.dataset.reveal.startsWith('clarity')) return;
      n.style.opacity = '1';
      n.animate([{opacity: 0}, {opacity: 1}], {duration: 400, easing: CB.p1o, fill: 'backwards'});
    });
  }, [settled]);

  // M1 · preloader: fog canvas, hand, counter, the wipe
  useEffect(() => {
    if (!preloader || !fog) return;
    const p = pre.current;
    const {wrap, canvas, comp, handOuter, hand, press, num, path} = p;
    if (!canvas || !path) return;
    const ctx = canvas.getContext('2d');
    const length = path.getTotalLength();
    const stroke = new Path2D(PATH);
    const hasFilter = 'filter' in CanvasRenderingContext2D.prototype;
    let fit = {s: 1, ox: 0, oy: 0}, base = null, raf = 0, last = 0, t0 = 0, fired = false;
    setSceneOn(true);

    const build = () => {
      const W = innerWidth, H = innerHeight;
      const s = Math.max(W / COMP.w, H / COMP.h);
      fit = {s, ox: (W - COMP.w * s) / 2, oy: (H - COMP.h * s) / 2};
      comp.style.transform = `translate(${fit.ox}px, ${fit.oy}px) scale(${s})`;
      canvas.width = Math.max(1, Math.round(W * RES));
      canvas.height = Math.max(1, Math.round(H * RES));
      const cw = canvas.width, ch = canvas.height;
      base = document.createElement('canvas'); base.width = cw; base.height = ch;
      const b = base.getContext('2d');
      const blur = FOG_BLUR * s * RES, pad = 3 * blur;
      const bw = cw + 2 * pad, bh = ch + 2 * pad;
      const k = Math.max(bw / fog.width, bh / fog.height);
      const dw = fog.width * k, dh = fog.height * k, dx = -pad + (bw - dw) / 2, dy = -pad + (bh - dh) / 2;
      if (hasFilter) { b.filter = `blur(${blur}px)`; b.drawImage(fog, dx, dy, dw, dh); b.filter = 'none'; }
      else {
        const small = document.createElement('canvas');
        small.width = Math.max(1, Math.round(bw / 12)); small.height = Math.max(1, Math.round(bh / 12));
        const sc = small.getContext('2d'); sc.imageSmoothingQuality = 'high';
        sc.drawImage(fog, (dx + pad) / 12, (dy + pad) / 12, dw / 12, dh / 12);
        b.imageSmoothingQuality = 'high'; b.drawImage(small, -pad, -pad, bw, bh);
      }
      b.fillStyle = 'rgba(217,217,217,0.15)'; b.fillRect(0, 0, cw, ch);
      const grain = document.createElement('canvas'); grain.width = cw; grain.height = ch;
      const g = grain.getContext('2d'), data = g.createImageData(cw, ch);
      for (let i = 0; i < data.data.length; i += 4) if (Math.random() < 0.5) { data.data[i] = data.data[i + 1] = data.data[i + 2] = 255; data.data[i + 3] = 26; }
      g.putImageData(data, 0, 0);
      if (hasFilter) b.filter = `blur(${GRAIN_BLUR * s * RES}px)`;
      b.drawImage(grain, 0, 0);
      b.filter = 'none';
    };
    build();
    addEventListener('resize', build);

    // entrance
    wrap.animate([{opacity: 0}, {opacity: 1}], {duration: 600, easing: CB.p1o, fill: 'forwards'});
    hand.animate([{opacity: 0, transform: 'translateY(160px)'}, {opacity: 1, transform: 'translateY(0)'}], {duration: 600, easing: CB.p2o, fill: 'forwards'});
    press.animate([{opacity: 0}, {opacity: 1}], {duration: 300, delay: 400, fill: 'both'});

    const frame = now => {
      raf = requestAnimationFrame(frame);
      if (!t0) { t0 = now; last = now; }
      const dt = Math.min(0.1, (now - last) / 1000); last = now;
      const t = (now - t0) / 1000, st = w.current;
      if (t > WIPE_DELAY && st.shown < 1) {
        const speed = (1 / SWEEP) * clamp((t - WIPE_DELAY) / RAMP, 0, 1);
        const cap = st.ready ? 1 : st.loaded * 0.9;
        st.shown = Math.max(st.shown, Math.min(st.shown + speed * dt, cap, 1));
      }
      num.textContent = st.sold ? 'SOLD' : `${String(Math.round(st.shown * 100)).padStart(2, '0')}%`;
      const drawn = st.shown * length;
      const pt = path.getPointAtLength(drawn);
      handOuter.style.transform = `translate(${pt.x - GAVEL.contact.x}px, ${pt.y - GAVEL.contact.y}px)`;
      if (!canvas.width || !canvas.height || !base) return;
      const e = st.expand;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.globalCompositeOperation = 'source-over';
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(base, 0, 0, canvas.width, canvas.height);
      if (drawn > 0.5) {
        const k = fit.s * e * RES;
        ctx.setTransform(k, 0, 0, k, (fit.ox + fit.s * CENTER.x * (1 - e)) * RES, (fit.oy + fit.s * CENTER.y * (1 - e)) * RES);
        ctx.globalCompositeOperation = 'destination-out';
        ctx.lineCap = 'round'; ctx.lineJoin = 'round';
        ctx.lineWidth = BRUSH * (0.35 + 0.65 * smoothstep(st.shown / 0.2));
        ctx.setLineDash([drawn, length + 1]);
        ctx.shadowColor = '#000';
        ctx.shadowBlur = GRAIN_BLUR * 2 * k;
        ctx.stroke(stroke);
        ctx.setLineDash([]);
        ctx.shadowBlur = 0;
      }
      if (!fired && st.ready && st.shown >= 1) { fired = true; setWiped(true); }
    };
    raf = requestAnimationFrame(frame);
    return () => { cancelAnimationFrame(raf); removeEventListener('resize', build); };
  }, [preloader, fog]);

  // M2 · intro — plays once from the moment the wipe finishes.
  useEffect(() => {
    if (!wiped) return;
    const el = root.current, p = pre.current, stops = [];
    const q = s => el.querySelector(s);
    // the gavel lifts and strikes, the counter reads SOLD, then it drops away and the intro plays
    const S = 0.62, timers = [];
    p.handImg?.animate([
      {transform: 'rotate(0deg)', easing: CB.p2o},
      {transform: 'rotate(17deg)', offset: 0.5, easing: CB.p2i},
      {transform: 'rotate(-2deg)', offset: 0.72, easing: CB.p1o},
      {transform: 'rotate(0deg)'}], {duration: 560, fill: 'forwards'});
    timers.push(setTimeout(() => {
      w.current.sold = true;
      p.impact?.animate([{opacity: 0.9, transform: 'scale(.3)'}, {opacity: 0, transform: 'scale(2.6)'}], {duration: 520, easing: CB.p2o, fill: 'forwards'});
      p.counter?.animate([{transform: 'translateX(-50%) scale(1)'}, {transform: 'translateX(-50%) scale(1.18)'}, {transform: 'translateX(-50%) scale(1)'}], {duration: 320, easing: CB.p2o});
    }, 400));
    p.hand?.animate([{transform: 'translateY(0)'}, {transform: 'translateY(900px)'}], {duration: 550, delay: S * 1000, easing: CB.p2i, fill: 'forwards'});
    p.counter?.animate([{opacity: 1}, {opacity: 0}], {duration: 350, delay: (S + 0.35) * 1000, easing: CB.p1i, fill: 'forwards'});
    blurIn(nav.current, S + 0.2, {blur: 8, duration: 0.5});
    stops.push(tween({from: 1, to: EXPAND_TO, duration: 0.7, delay: S + 0.3, ease: EZ.p2i, onUpdate: v => { w.current.expand = v; },
      onDone: () => { setPreloader(false); document.documentElement.classList.remove('l-locked'); }}));
    revealChars(q('[data-reveal="headline"]'), S + 0.75);
    blurIn(q('[data-reveal="lead"]'), S + 1.3);
    blurIn(q('[data-reveal="demo"]'), S + 1.5);
    q('[data-glow]')?.animate([{opacity: 0, easing: CB.p1o}, {opacity: 1, offset: 0.45 / 1.35, easing: CB.p1io}, {opacity: 0}], {duration: 1350, delay: (S + 1.6) * 1000});
    stops.push(tween({from: 0, to: 1, duration: 1.1, delay: S + 1.75, ease: EZ.p2io, onUpdate: v => scene.current?.style.setProperty('--sun', String(v))}));
    blurIn(q('[data-reveal="card"]'), S + 1.9, {duration: 0.7, y: '6%'});
    blurIn(q('[data-reveal="discover"]'), S + 1.95);
    stops.push(() => timers.forEach(clearTimeout));
    return () => stops.forEach(s => s());
  }, [wiped]);

  // M3 + M5 · nav theme and the field-to-white tiles, scroll-linked.
  useEffect(() => {
    const box = tiles.current, section = clarity.current;
    if (!box || !section) return;
    let els = [], rank = [], raf = 0;
    const build = () => {
      const size = innerWidth < 1024 ? TILE.mobile : TILE.desktop;
      const cols = Math.ceil(innerWidth / size), rows = Math.ceil(innerHeight / size);
      box.textContent = '';
      els = [];
      for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
        const d = document.createElement('div');
        const left = Math.round(c * size), top = Math.round(r * size);
        Object.assign(d.style, {left: `${left}px`, top: `${top}px`, width: `${Math.round((c + 1) * size) - left + 1}px`, height: `${Math.round((r + 1) * size) - top + 1}px`});
        box.appendChild(d); els.push(d);
      }
      rank = order(els.length);
    };
    const update = () => {
      raf = 0;
      const top = section.getBoundingClientRect().top;
      const q = clamp(1 - top / innerHeight, 0, 1), n = Math.max(1, els.length - 1);
      els.forEach((d, i) => { const start = 0.2 + (0.55 * rank[i]) / n; d.style.opacity = String(clamp((q - start) / 0.15, 0, 1)); });
      if (nav.current) nav.current.dataset.theme = top <= innerHeight * 0.1 ? 'light' : 'dark';
    };
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(update); };
    const onResize = () => { build(); update(); };
    build(); update();
    addEventListener('scroll', onScroll, {passive: true});
    addEventListener('resize', onResize);
    return () => { cancelAnimationFrame(raf); removeEventListener('scroll', onScroll); removeEventListener('resize', onResize); };
  }, []);

  // M4 · section 2 reveal, once, when it reaches the top.
  useEffect(() => {
    const section = clarity.current;
    if (!section) return;
    let played = false, raf = 0;
    const observers = [];
    const play = () => {
      played = true;
      const q = s => section.querySelector(s);
      const cards = [...section.querySelectorAll('[data-reveal="clarity-card"]')];
      if (reduced) { section.querySelectorAll('[data-reveal]').forEach(n => { n.style.opacity = '1'; n.animate([{opacity: 0}, {opacity: 1}], {duration: 400, easing: CB.p1o, fill: 'backwards'}); }); return; }
      revealChars(q('[data-reveal="clarity-headline"]'), 0);
      blurIn(q('[data-reveal="clarity-text"]'), 0.45);
      const rise = (c, delay) => { c.style.opacity = '1'; c.animate([{opacity: 0, transform: 'translateY(40px)'}, {opacity: 1, transform: 'translateY(0)'}], {duration: 700, delay: delay * 1000, easing: CB.p2o, fill: 'backwards'}); };
      let k = 0;
      cards.forEach(c => {
        if (c.getBoundingClientRect().top < innerHeight) rise(c, 0.6 + 0.2 * k++);
        else { const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { rise(c, 0); io.disconnect(); } }); io.observe(c); observers.push(io); }
      });
    };
    const check = () => { raf = 0; if (!played && section.getBoundingClientRect().top <= innerHeight * 0.1) play(); };
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(check); };
    addEventListener('scroll', onScroll, {passive: true});
    addEventListener('resize', onScroll);
    check();
    return () => { cancelAnimationFrame(raf); removeEventListener('scroll', onScroll); removeEventListener('resize', onScroll); observers.forEach(o => o.disconnect()); };
  }, [reduced]);

  const toSignIn = e => { e?.preventDefault(); scrollTo({top: 0, behavior: reduced ? 'auto' : 'smooth'}); setTimeout(() => root.current?.querySelector('[data-reveal="card"] input')?.focus({preventScroll: true}), reduced ? 0 : 450); };

  return <div className="lucid-landing" ref={root}>
    <div className={`l-scene${sceneOn ? ' on' : ''}`} ref={scene} aria-hidden="true">
      {urls.night && <img className="l-night" src={urls.night} alt=""/>}
      {urls.day && <img className="l-day" src={urls.day} alt=""/>}
      <div className="l-glow" data-glow=""/>
      <div className="l-shade"/>
      <div className="l-tiles" ref={tiles}/>
    </div>

    <header className="l-nav" data-reveal="nav" data-theme="dark" ref={nav}>
      <a className="l-brand" href="#top" aria-label="Player Auction home"><span className="l-brand-mark" aria-hidden="true">◆</span><span>Player Auction</span></a>
      <nav className="l-pill" aria-label="Primary navigation"><a href="#clarity">Why it works</a><a href="#how">How it works</a><a href="#roles">Roles</a><a href="#questions">Questions</a></nav>
      <a className="l-cta" href="#top" onClick={toSignIn}><span className="l-cta-label">Sign in</span><span className="l-cta-arrow"><ArrowUpRight/></span></a>
    </header>

    <main>
      <section className="l-hero" id="top">
        <h1 className="l-display l-hero-title" aria-label="Run the Auction In One Place" data-reveal="headline">
          <span data-line="" aria-hidden="true"><Chars text="Run the "/><span className="serif"><Chars text="Auction"/></span></span>
          <span data-line="" aria-hidden="true" className="l-indent"><Chars text="In One Place"/></span>
        </h1>
        <div className="l-lead" data-reveal="lead">
          <p>Player auctions rarely stall because of the players.</p>
          <p>They stall when nobody can see the purse, the pool and the bid at once. Player Auction puts all of it on one screen.</p>
        </div>
        <div className="l-demo-row"><a className="l-demo" href="#how" data-reveal="demo"><span className="l-demo-label">See how it works</span><span className="l-demo-arrow"><ArrowUpRight/></span></a></div>
        <aside className="l-card" data-reveal="card" aria-label="Account access">{auth}</aside>
        <a className="l-discover" href="#clarity" data-reveal="discover"><span className="l-discover-pill" aria-hidden="true">↓</span><span>Discover more</span></a>
      </section>

      <section className="l-clarity" id="clarity" ref={clarity}>
        <h2 className="l-display l-clarity-title" aria-label="From Registration to Sold Player" data-reveal="clarity-headline">
          <span data-line="" aria-hidden="true"><Chars text="From "/><span className="serif"><Chars text="Registration"/></span></span>
          <span data-line="" aria-hidden="true" className="l-sky"><Chars text="to Sold Player"/></span>
        </h2>
        <p className="l-clarity-text" data-reveal="clarity-text">Player Auction turns registrations, team purses, live nominations and final sales into one picture everyone can follow. Instead of spreadsheets passed around the room, admins, captains and guests all watch the same auction, live.</p>
        <div className="l-cards">
          {[['3', 'Roles on one board: admins run the auction, captains follow their squad, guests watch the link.', '01'],
            ['20', 'Recent sales an admin can reverse when the room changes its mind, set in Configuration.', '02'],
            ['Live', 'Every bid, purse and squad updates for captains and the public link the moment it changes.', '03']].map(([v, t, n], i) =>
            <div className="l-card-wrap" data-reveal="clarity-card" key={n}><StatCard value={v} text={t} index={n} highlight={i === 2}/></div>)}
        </div>
      </section>

      <section className="l-more" id="how">
        <p className="l-eyebrow">How it works</p>
        <h2 className="l-display l-more-title">Three steps, <span className="serif">one room</span></h2>
        <ol className="l-steps">
          <li><b>01</b><h3>Prepare</h3><p>Admins register the tournament and its teams, load players and set purses, squad sizes and price limits.</p></li>
          <li><b>02</b><h3>Nominate</h3><p>Spin the wheel or pick a player. The number shows first; reveal the player when the auctioneer is ready.</p></li>
          <li><b>03</b><h3>Confirm sales</h3><p>Record the winning team and price within the limits. Captains and the public board update instantly.</p></li>
        </ol>
      </section>

      <section className="l-more" id="roles">
        <p className="l-eyebrow">Role based access</p>
        <h2 className="l-display l-more-title">The right screen for <span className="serif">everyone</span></h2>
        <div className="l-roles">
          <article><h3>Administrators</h3><p>Register tournaments and teams, approve captains and managers, configure the auction and run it.</p></article>
          <article><h3>Captains &amp; managers</h3><p>Sign up for their tournament and team, then follow the live auction, purses and squads read-only.</p></article>
          <article><h3>Guests</h3><p>Watch a tournament's live board from its public link, with no sign-in and no contact details.</p></article>
        </div>
      </section>

      <section className="l-more" id="questions">
        <p className="l-eyebrow">Common questions</p>
        <h2 className="l-display l-more-title">Before the <span className="serif">first bid</span></h2>
        <div className="l-faq">
          {[['Can admins edit the player list?', 'Yes. Admins add, edit and remove players or import them from an Excel workbook, and set each player’s serial number.'],
            ['Can a player be nominated manually?', 'Yes. Admins can pick a player directly from Live Auction or Presentation mode instead of spinning.'],
            ['How is team spending controlled?', 'Every sale must sit between the player’s base price and the winning team’s maximum, based on its purse and squad.'],
            ['Can the auction go on a projector?', 'Yes. Presentation mode shows the large wheel, the number and then the revealed player profile.'],
            ['How do captains join?', 'They create an account, choose the tournament and team, and the tournament’s admin approves them.']].map(([q, a]) =>
            <details key={q}><summary>{q}</summary><p>{a}</p></details>)}
        </div>
        <a className="l-final" href="#top" onClick={toSignIn}><span className="l-cta-label">Sign in to run your auction</span><span className="l-cta-arrow"><ArrowUpRight/></span></a>
      </section>
      <footer className="l-footer"><span>Player Auction</span><a href="#top">Back to top</a></footer>
    </main>

    {preloader && !reduced && <div className="l-preloader" aria-hidden="true">
      <div className="l-pre-scene" ref={n => { pre.current.wrap = n; }}>
        <canvas className="l-fog" ref={n => { pre.current.canvas = n; }}/>
        <div className="l-comp" ref={n => { pre.current.comp = n; }}>
          <div className="l-hand-outer" ref={n => { pre.current.handOuter = n; }}>
            <div className="l-hand" data-hand="" ref={n => { pre.current.hand = n; }}>
              {urls.hand && <img src={urls.hand} alt="" ref={n => { pre.current.handImg = n; }} style={{transformOrigin: `${GAVEL.pivot.x}px ${GAVEL.pivot.y}px`}}/>}
              <span className="l-impact" ref={n => { pre.current.impact = n; }}/>
              <span className="l-press" data-press="" ref={n => { pre.current.press = n; }}/>
            </div>
          </div>
        </div>
      </div>
      <p className="l-counter" data-counter="" ref={n => { pre.current.counter = n; }}>[<span ref={n => { pre.current.num = n; }}>00%</span>]</p>
      <svg className="l-path" width="0" height="0"><path d={PATH} ref={n => { pre.current.path = n; }}/></svg>
    </div>}
    {!preloader && !settled && !wiped && <p className="l-counter l-counter-wait" aria-hidden="true">[<span>{'00%'}</span>]</p>}
  </div>;
}

function StatCard({value, text, index, highlight}) {
  const id = React.useId().replace(/:/g, '');
  return <div className={`l-stat${highlight ? ' hi' : ''}`}>
    <svg className="l-stat-bg" viewBox="0 0 448 403" preserveAspectRatio="none" aria-hidden="true">
      <defs>{highlight
        ? <linearGradient id={id} gradientUnits="userSpaceOnUse" x1="224" y1="0" x2="253.204" y2="400.872"><stop stopColor="#40A3FF"/><stop offset="1" stopColor="#A6D4FF"/></linearGradient>
        : <linearGradient id={id} gradientUnits="userSpaceOnUse" x1="224" y1="0" x2="224" y2="403"><stop stopColor="#F6F6F6"/><stop offset="1" stopColor="#EAEAEA"/></linearGradient>}</defs>
      <path fill={`url(#${id})`} d="M0 28C0 12.536 12.536 0 28 0H345.455C352.252 0 358.817 2.472 363.925 6.956L438.47 72.386C444.527 77.702 448 85.37 448 93.43V375C448 390.464 435.464 403 420 403H102.545C95.748 403 89.183 400.528 84.075 396.044L9.53 330.614C3.473 325.298 0 317.63 0 309.57V28Z"/>
    </svg>
    <p className="l-stat-value">{value}</p>
    <p className="l-stat-text">{text}</p>
    <p className="l-stat-index">{index}</p>
  </div>;
}

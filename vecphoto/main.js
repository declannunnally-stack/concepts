(() => {
  const root = document.documentElement;
  const q = (s) => document.querySelector(s);
  const qa = (s) => Array.prototype.slice.call(document.querySelectorAll(s));
  const noIntro = /[?&]intro=0\b/.test(location.search);
  const gsap = window.gsap;
  const ST = window.ScrollTrigger;

  const go = () => root.classList.add("go");

  /* Reduced motion, or the animation libraries did not load: the static layout from the css is the page. */
  if (!root.classList.contains("anim") || !gsap || !ST) {
    root.classList.remove("anim", "intro");
    go();
    return;
  }
  gsap.registerPlugin(ST);

  const track = q(".track");
  const stage = q(".stage");
  const copy = q(".copy");
  const bar = q(".bar");
  const tiles = qa(".tile");
  const hero = q(".hero-tile");
  const ins = qa(".tile .in");

  const DIAMOND = "polygon(50% 3.5%, 96.5% 50%, 50% 96.5%, 3.5% 50%)"; // top, right, bottom, left (a little inset: the gap between tiles)
  const RECT = "polygon(100% 0%, 100% 100%, 0% 100%, 0% 0%)";            // the same four corners, so the diamond turns into the card
  const hash = (n) => { const x = Math.sin(n * 91.7 + 3.1) * 43758.5453; return x - Math.floor(x); };

  let ctx = null;
  let mainTl = null;

  function build() {
    if (ctx) ctx.revert();
    ctx = gsap.context(() => {
      const SW = stage.clientWidth;
      const SH = stage.clientHeight;
      const mobile = SW <= 860;
      const barH = bar.offsetHeight;

      let s, cx, cy, cw, ch, ccx, ccy;
      if (!mobile) {
        s = Math.min((SH - barH - 40) / 5, SW / 8.2, 176);
        cx = SW * 0.65;
        cy = (SH + barH) / 2;
        ch = Math.min(SH - barH - 52, 740);
        cw = Math.min(ch * 0.76, SW * 0.36);
        ccx = Math.min(SW * 0.72, SW - cw / 2 - SW * 0.04);
        ccy = cy;
      } else {
        const top = copy.offsetTop + copy.offsetHeight + 12;
        const avail = SH - top - 16;
        s = Math.min(SW / 5.3, avail / 5, 86);
        cx = SW / 2;
        cy = top + avail / 2;
        ch = Math.min(avail, SW * 0.7 * 1.28);
        cw = Math.min(ch / 1.28, SW * 0.7);
        ccx = SW / 2;
        ccy = cy;
      }

      let maxD = 0;
      const rows = tiles.map((el, n) => {
        const i = +el.dataset.i, j = +el.dataset.j;
        const dx = ((i - j) * s) / 2, dy = ((i + j - 4) * s) / 2;
        const d = Math.hypot(dx, dy);
        maxD = Math.max(maxD, d);
        return { el, n, i, j, dx, dy, d, isHero: el === hero };
      });

      rows.forEach((r) => {
        gsap.set(r.el, { left: 0, top: 0, right: "auto", bottom: "auto", width: s, height: s, x: cx + r.dx - s / 2, y: cy + r.dy - s / 2, clipPath: DIAMOND, rotation: 0, scale: 1, opacity: 1 });
      });

      const tl = gsap.timeline({
        defaults: { ease: "none" },
        scrollTrigger: { trigger: track, start: "top top", end: "bottom bottom", scrub: 0.6, invalidateOnRefresh: true },
      });

      rows.forEach((r) => {
        if (r.isHero) return;
        const norm = r.d / (maxD || 1);
        const left = r.dx < -s * 0.2; // tiles on the text side drift up or down and fade, instead of sliding behind the words
        const outX = left ? 1.1 : 3.4;
        const at = (1 - norm) * 0.14;
        tl.to(r.el, { x: cx + r.dx * outX - s / 2, y: cy + r.dy * 3.4 - s / 2, rotation: (hash(r.n) - 0.5) * 34, scale: left ? 1.1 : 1.5, ease: "power2.in", duration: 0.62 }, at);
        tl.to(r.el, { opacity: 0, ease: "power1.in", duration: left ? 0.26 : 0.3 }, at + (left ? 0.1 : 0.34));
      });

      const h = rows.find((r) => r.isHero);
      tl.to(h.el, { x: ccx - cw / 2, y: ccy - ch / 2, width: cw, height: ch, clipPath: RECT, ease: "power3.inOut", duration: 0.7 }, 0.08);
      tl.fromTo(h.el.querySelector("img"), { scale: 1.45 }, { scale: 1, ease: "power2.out", duration: 0.7 }, 0.08);
      mainTl = tl;
      tl.to({}, { duration: 0.22 }, 0.78); // hold the finished picture for the last of the scroll
    });
    ST.refresh();
  }

  /* intro: the diamond pops in from the middle, the headline lines rise */
  function intro() {
    const done = () => { root.classList.remove("intro"); };
    gsap.set(ins, { clearProps: "transform,opacity" });
    root.classList.add("ready");
    go();
    gsap.to(ins, {
      opacity: 1, scale: 1, duration: 1, ease: "power3.out",
      stagger: { each: 0.028, from: "center", grid: [5, 5] },
      delay: 0.15, overwrite: true, onComplete: done,
    });
    setTimeout(done, 3200);
  }

  function start() {
    build();
    if (noIntro) {
      const st = document.createElement("style");
      st.textContent = "*{transition:none!important;animation-delay:0s!important}";
      document.head.appendChild(st);
      root.classList.add("noanimintro", "ready");
      gsap.set(ins, { opacity: 1, scale: 1 });
      go();
    } else {
      intro();
    }
  }

  const fontsReady = document.fonts && document.fonts.ready
    ? Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 900))])
    : Promise.resolve();
  fontsReady.then(() => requestAnimationFrame(start));

  /* The email popup freezes the page (body fixed, scroll position reads 0). Hold the scrubbed hero where it is meanwhile. */
  const holdWhileLocked = () => {
    const sts = ST.getAll();
    if (root.classList.contains("locked")) {
      sts.forEach((t) => t.disable(false));
      if (mainTl) mainTl.progress(1); // the popup only opens once the hero is scrolled past, so it is finished
    } else {
      // the popup closed: wake the scroll triggers and re-read the scroll position, otherwise the hero stays stuck at the end and does not play back on scroll-up
      sts.forEach((t) => t.enable(false));
      if (window.ScrollTrigger) { ScrollTrigger.refresh(); ScrollTrigger.update(); }
    }
  };
  new MutationObserver(holdWhileLocked).observe(root, { attributes: true, attributeFilter: ["class"] });

  let lastW = window.innerWidth;
  let t = null;
  window.addEventListener("resize", () => {
    if (Math.abs(window.innerWidth - lastW) < 2) return;
    lastW = window.innerWidth;
    clearTimeout(t);
    t = setTimeout(build, 250);
  });
})();

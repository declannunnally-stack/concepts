(() => {
  const root = document.documentElement;
  const q = (s) => document.querySelector(s);
  const qa = (s) => Array.prototype.slice.call(document.querySelectorAll(s));
  const noIntro = /[?&]intro=0\b/.test(location.search);
  const gsap = window.gsap;
  const ST = window.ScrollTrigger;

  const go = () => root.classList.add("go");

  /* Reduced motion, or the animation libraries did not load: the stacked layout from the css is the page. */
  if (!root.classList.contains("anim") || !gsap || !ST) {
    root.classList.remove("anim", "intro");
    go();
    return;
  }
  gsap.registerPlugin(ST);

  const track = q(".track");
  const stage = q(".stage");
  const bg = q(".bg");
  const bgimg = q(".bgimg");
  const w1 = q(".w1");
  const w2 = q(".w2");
  const introCopy = q(".intro-copy");
  const mark = q(".mark");
  const plum = q(".plum");
  const statement = q(".statement");
  const words = qa(".sw");
  const close = q(".close");
  const win = q(".window");
  const strip = q(".strip");

  let ctx = null;
  let mainTl = null;
  let drift = null;

  function build() {
    if (ctx) ctx.revert();
    ctx = gsap.context(() => {
      const SW = stage.clientWidth;
      const SH = stage.clientHeight;
      const mobile = SW <= 860;

      gsap.set(statement, { yPercent: -50, visibility: "hidden" });
      if (!mobile) gsap.set(close, { yPercent: -50 });
      gsap.set(win, { visibility: "visible" });

      const winW = win.clientWidth;
      const stripW = strip.scrollWidth;
      const startX = winW;
      const endX = Math.min(winW * 0.02, winW * (mobile ? 1 : 0.97) - stripW);
      gsap.set(strip, { x: startX });

      const tl = gsap.timeline({
        defaults: { ease: "none" },
        scrollTrigger: { trigger: track, start: "top top", end: "bottom bottom", scrub: 0.6, invalidateOnRefresh: true },
      });

      /* 1. the opening: wordmark halves leave their corners, the picture pushes in, the plum curtain rises */
      tl.to(introCopy, { opacity: 0, y: -24, duration: 0.07 }, 0);
      tl.to(w1, { yPercent: -150, duration: 0.2, ease: "power2.in" }, 0.01);
      tl.to(w2, { yPercent: 150, duration: 0.2, ease: "power2.in" }, 0.01);
      tl.to(bg, { scale: 1.2, duration: 0.3 }, 0);
      tl.to(plum, { y: 0, yPercent: 0, duration: 0.24, ease: "power2.inOut" }, 0.07);
      tl.to(mark, { opacity: 1, duration: 0.05 }, 0.3);

      /* 2. the statement lights up word by word */
      tl.set(statement, { visibility: "visible" }, 0.1);
      words.forEach((w, i) => tl.to(w, { opacity: 1, duration: 0.05 }, 0.26 + (i * 0.2) / words.length));
      tl.to(statement, { y: mobile ? -SH * 0.2 : -SH * 0.18, opacity: 0, duration: 0.1, ease: "power1.in" }, 0.53);

      /* 3. picture panels slide through the window while the closing words arrive */
      tl.to(strip, { x: endX, duration: 0.4, ease: "power1.inOut" }, 0.55);
      tl.fromTo(close, { opacity: 0, y: 36 }, { opacity: 1, y: 0, duration: 0.1, ease: "power1.out" }, 0.64);
      tl.to({}, { duration: 0.05 }, 0.95);
      mainTl = tl;
    });
    ST.refresh();
  }

  function intro() {
    const done = () => { root.classList.remove("intro"); };
    root.classList.add("ready");
    go();
    gsap.fromTo(bgimg, { scale: 1.14 }, { scale: 1, duration: 3.2, ease: "power2.out", onComplete: startDrift });
    setTimeout(done, 2900);
  }

  function startDrift() {
    if (drift) return;
    drift = gsap.to(bgimg, { xPercent: -1.8, duration: 16, ease: "sine.inOut", yoyo: true, repeat: -1 });
  }

  function start() {
    build();
    if (noIntro) {
      const st = document.createElement("style");
      st.textContent = "*{transition:none!important;animation-delay:0s!important}";
      document.head.appendChild(st);
      root.classList.add("noanimintro", "ready");
      go();
      startDrift();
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
      if (mainTl) mainTl.progress(1);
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

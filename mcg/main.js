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
  const big = q(".big");
  const lns = qa(".ln");
  const ground = q(".ground");
  const pw = q(".pw");
  const copy = q(".intro-copy");
  const statement = q(".statement");
  const words = qa(".sw");
  const note = q(".note");
  const close = q(".close");
  const keyw = q(".keyw");
  const idl = q(".id");

  let ctx = null;
  let mainTl = null;
  let swing = null;

  function build() {
    if (ctx) ctx.revert();
    ctx = gsap.context(() => {
      const SW = stage.clientWidth;
      const SH = stage.clientHeight;
      const mobile = SW <= 860;

      gsap.set([big, pw, ground, copy], { x: 0, y: 0, scale: 1, rotation: 0 });
      gsap.set(lns, { x: 0, y: 0, rotation: 0 });
      gsap.set(idl, { opacity: 1 });
      gsap.set(statement, { visibility: "hidden", y: 0, opacity: 1 });
      gsap.set(words, { opacity: 0.2 });
      gsap.set(note, { visibility: "hidden", opacity: 0, y: 0 });
      gsap.set(close, { opacity: 0, y: 0 });

      /* where the portrait settles: left half on desktop, top centre on a phone */
      const pr = pw.getBoundingClientRect();
      const sr = stage.getBoundingClientRect();
      const c0x = pr.left - sr.left + pr.width / 2;
      const c0y = pr.top - sr.top + pr.height / 2;
      let c1x, c1y, sc;
      if (mobile) {
        sc = Math.min(1, (SH * 0.5 - 68) / pr.height);
        c1x = SW * 0.5;
        c1y = 62 + (pr.height * sc) / 2 + 6;
      } else {
        sc = Math.min(1.3, (SH * 0.8) / pr.height);
        c1x = SW * 0.255;
        c1y = SH * 0.5;
      }
      if (mobile) {
        const textTop = Math.round(c1y + (pr.height * sc) / 2 + 22);
        gsap.set([statement, close], { top: textTop, yPercent: 0 });
        gsap.set(note, { top: textTop + statement.offsetHeight + 28, bottom: "auto" });
      } else {
        gsap.set([statement, close], { top: "50%", yPercent: -50 });
      }

      const crest = parseFloat(getComputedStyle(ground.firstElementChild).borderTopLeftRadius.split(" ").pop()) || SW * 0.15;
      const lift = -(ground.offsetTop + crest + 12);

      const tl = gsap.timeline({
        defaults: { ease: "none" },
        scrollTrigger: { trigger: track, start: "top top", end: "bottom bottom", scrub: 0.6, invalidateOnRefresh: true },
      });

      /* 1. the headline lifts away line by line, the horizon rises to fill the screen, the portrait moves into the next scene */
      tl.to(copy, { opacity: 0, y: -24, duration: 0.07 }, 0);
      tl.to(idl, { opacity: 0, duration: 0.04 }, 0);
      tl.to(idl, { opacity: 1, duration: 0.05 }, 0.32);
      lns.forEach((l, i) => tl.to(l, { y: -(SH + 40), rotation: i % 2 ? 2.5 : -2.5, duration: 0.3, ease: "power2.in" }, 0.01 + i * 0.03));
      tl.to(ground, { y: lift, duration: 0.34, ease: "power2.inOut" }, 0.02);
      tl.to(pw, { x: c1x - c0x, y: c1y - c0y, scale: sc, rotation: -2.5, duration: 0.34, ease: "power2.inOut" }, 0.02);

      /* 2. the line about the name lights up word by word, the sticky note lands */
      tl.set(statement, { visibility: "visible" }, 0.22);
      words.forEach((w, i) => tl.to(w, { opacity: 1, duration: 0.04 }, 0.3 + (i * 0.22) / words.length));
      tl.set(note, { visibility: "visible" }, 0.46);
      tl.fromTo(note, { opacity: 0, y: 46, rotation: 5 }, { opacity: 1, y: 0, rotation: 0, duration: 0.08, ease: "back.out(1.6)" }, 0.46);
      tl.to([statement, note], { y: -30, opacity: 0, duration: 0.08, ease: "power1.in" }, 0.62);

      /* 3. the closing words and the contact line arrive */
      tl.fromTo(close, { opacity: 0, y: 36 }, { opacity: 1, y: 0, duration: 0.1, ease: "power1.out" }, 0.68);
      tl.to({}, { duration: 0.05 }, 0.95);
      mainTl = tl;
    });
    ST.refresh();
  }

  function startSwing() {
    if (swing) return;
    gsap.set(keyw, { rotation: -7 });
    swing = gsap.to(keyw, { rotation: 7, duration: 1.6, ease: "sine.inOut", yoyo: true, repeat: -1 });
  }

  function finishIntro() {
    root.classList.remove("intro");
    startSwing();
  }

  function intro() {
    root.classList.add("ready");
    go();
    setTimeout(finishIntro, 2900);
  }

  function start() {
    build();
    if (noIntro) {
      root.classList.add("noanimintro", "ready");
      go();
      startSwing();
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

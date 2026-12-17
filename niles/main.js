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
  const slides = q(".slides");
  const s2 = q(".slide.s2");
  const s3 = q(".slide.s3");
  const pic1 = q(".s1 .pic");
  const pic2 = q(".s2 .pic");
  const shade = q(".shade");
  const wds = qa(".wd");
  const ms = qa(".ms");
  const heroCopy = q(".hero-copy");
  const thumbs = q(".thumbs");
  const bar1 = q(".t1 i");
  const bar2 = q(".t2 i");
  const statement = q(".statement");
  const words = qa(".sw");
  const close = q(".close");

  const HIDE = "inset(100% 0% 0% 0%)";
  const SHOW = "inset(0% 0% 0% 0%)";
  const LEAVE = "inset(0% 0% 100% 0%)";

  let ctx = null;
  let mainTl = null;
  let auto = null;
  let drift = null;
  let introDone = false;

  /* The picture slides rest on their own: the second one wipes over the first every few seconds, with a progress line under each thumbnail. */
  function startAuto() {
    if (auto || !introDone || root.classList.contains("locked")) return;
    gsap.set([bar1, bar2], { scaleX: 0 });
    auto = gsap.timeline({ repeat: -1, defaults: { ease: "none" } });
    auto.fromTo(bar1, { scaleX: 0 }, { scaleX: 1, duration: 5 });
    auto.fromTo(s2, { clipPath: HIDE }, { clipPath: SHOW, duration: 1.2, ease: "power3.inOut" }, ">");
    auto.fromTo(bar2, { scaleX: 0 }, { scaleX: 1, duration: 5 }, "<0.3");
    auto.to(s2, { clipPath: LEAVE, duration: 1.2, ease: "power3.inOut" }, ">");
    auto.set(s2, { clipPath: HIDE });
    auto.set([bar1, bar2], { scaleX: 0 });
  }
  function stopAuto() {
    if (!auto) return;
    auto.kill();
    auto = null;
    gsap.set(s2, { clipPath: HIDE });
    gsap.set([bar1, bar2], { scaleX: 0 });
  }

  function build() {
    if (ctx) ctx.revert();
    ctx = gsap.context(() => {
      const SW = stage.clientWidth;
      const SH = stage.clientHeight;
      const mobile = SW <= 860;
      const pad = Math.max(18, Math.min(46, SW * 0.03));

      /* where the picture settles: a window on the right (desktop) or under the name (phone) */
      let wTop, wLeft, wRight, wBottom;
      if (mobile) {
        wTop = 72; wLeft = pad; wRight = pad;
        wBottom = SH - (wTop + Math.round(SH * 0.4));
      } else {
        wTop = Math.max(92, Math.round(SH * 0.14)); wLeft = Math.round(SW * 0.55); wRight = pad; wBottom = Math.round(SH * 0.1);
      }

      gsap.set(wds, { x: 0, y: 0, scale: 1 });
      gsap.set(statement, { visibility: "hidden", y: 0 });
      gsap.set(s2, { clipPath: HIDE });
      gsap.set(s3, { clipPath: HIDE });

      if (mobile) {
        const textTop = wTop + Math.round(SH * 0.4) + 22;
        gsap.set([statement, close], { top: textTop, yPercent: 0 });
      } else {
        gsap.set([statement, close], { top: "50%", yPercent: -50 });
      }

      /* each big word flies to its place in the small name at the top left */
      const moves = wds.map((w, i) => {
        const box = w.getBoundingClientRect();
        const t = ms[i].getBoundingClientRect();
        const s = t.width / box.width;
        const pt = parseFloat(getComputedStyle(w).paddingTop) || 0;
        return { x: t.left - box.left, y: t.top - box.top - s * pt, scale: s };
      });

      const tl = gsap.timeline({
        defaults: { ease: "none" },
        scrollTrigger: {
          trigger: track, start: "top top", end: "bottom bottom", scrub: 0.6, invalidateOnRefresh: true,
          onUpdate: (self) => { if (self.progress > 0.004) stopAuto(); else startAuto(); },
        },
      });

      /* 1. the name gathers in the corner, the picture shrinks into a window, the headline leaves */
      tl.to(heroCopy, { opacity: 0, y: -26, duration: 0.07 }, 0);
      tl.to(thumbs, { opacity: 0, duration: 0.05 }, 0);
      wds.forEach((w, i) => tl.to(w, { x: moves[i].x, y: moves[i].y, scale: moves[i].scale, duration: 0.3, ease: "power2.inOut" }, i * 0.02));
      tl.to(slides, { left: wLeft, top: wTop, right: wRight, bottom: wBottom, borderRadius: 6, duration: 0.34, ease: "power2.inOut" }, 0);
      tl.to(shade, { opacity: 0, duration: 0.22 }, 0.04);

      /* 2. the statement lights up word by word; the first face wipes in */
      tl.set(statement, { visibility: "visible" }, 0.2);
      words.forEach((w, i) => tl.to(w, { opacity: 1, duration: 0.04 }, 0.3 + (i * 0.2) / words.length));
      tl.to(s3, { clipPath: SHOW, duration: 0.12, ease: "power2.inOut" }, 0.36);
      tl.to(statement, { y: mobile ? -22 : -34, opacity: 0, duration: 0.08, ease: "power1.in" }, 0.6);

      /* 3. the closing words and the quote button arrive while the griffin wipes in */
      tl.to(s2, { clipPath: SHOW, duration: 0.12, ease: "power2.inOut" }, 0.64);
      tl.fromTo(close, { opacity: 0, y: 34 }, { opacity: 1, y: 0, duration: 0.1, ease: "power1.out" }, 0.68);
      tl.to({}, { duration: 0.05 }, 0.95);
      mainTl = tl;
    });
    ST.refresh();
  }

  function startDrift() {
    if (drift) return;
    drift = gsap.timeline({ repeat: -1, yoyo: true, defaults: { ease: "sine.inOut" } });
    drift.to([pic1, pic2], { xPercent: -2.2, duration: 14 });
  }

  function finishIntro() {
    root.classList.remove("intro");
    introDone = true;
    if (!ST.getAll().some((t) => t.progress > 0.004)) startAuto();
  }

  function intro() {
    root.classList.add("ready");
    go();
    gsap.set([pic1, pic2], { scale: 1.08 });
    gsap.fromTo(pic1, { scale: 1.22 }, { scale: 1.08, duration: 3.2, ease: "power2.out", onComplete: startDrift });
    setTimeout(finishIntro, 2900);
  }

  function start() {
    gsap.set([pic1, pic2], { scale: 1.08 });
    build();
    if (noIntro) {
      const st = document.createElement("style");
      st.textContent = "*{transition:none!important;animation-delay:0s!important}";
      document.head.appendChild(st);
      root.classList.add("noanimintro", "ready");
      go();
      startDrift();
      introDone = true;
      startAuto();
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
      stopAuto();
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

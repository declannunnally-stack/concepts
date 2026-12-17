(() => {
  const root = document.documentElement;
  const staticMode = root.classList.contains("static");
  const noIntro = /[?&]intro=0\b/.test(location.search);

  /* ---- intro: letters rise, portraits unfold, chrome fades in (skipped with ?intro=0 or reduced motion; failsafe timers) ---- */
  const done = () => root.classList.remove("intro");
  const go = () => { root.classList.add("go"); setTimeout(done, 2200); };
  if (noIntro || staticMode) {
    root.classList.add("go");
    done();
  } else {
    const wait = document.fonts && document.fonts.ready ? Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 700))]) : Promise.resolve();
    wait.then(() => requestAnimationFrame(() => requestAnimationFrame(go)));
    setTimeout(go, 2500);
    setTimeout(done, 5000);
  }

  if (staticMode) return;
  if (!window.gsap || !window.ScrollTrigger) { root.classList.add("static"); return; }
  gsap.registerPlugin(ScrollTrigger);
  const q = (s) => document.querySelector(s);
  const qa = (s) => gsap.utils.toArray(s);
  const mobile = () => window.innerWidth <= 860;
  const pitch = () => {
    const t = q(".tile");
    const gap = parseFloat(getComputedStyle(q(".strip")).rowGap) || 10;
    return t.offsetHeight + gap;
  };

  /* ---- scroll: columns slide past each other (alternating direction, different speeds), the veil comes up, the statement rises ---- */
  const dirs = [1, -1, 1, -1, 1];           /* +1 = portraits move down, -1 = up */
  const reach = [0.85, 1.3, 1.1, 1.5, 0.8]; /* in tile heights */
  let last = 0;
  const build = () => {
    const tl = gsap.timeline({
      defaults: { ease: "none" },
      scrollTrigger: {
        trigger: ".track", start: "top top", end: "bottom bottom", scrub: 0.5, invalidateOnRefresh: true,
        onEnter: () => root.classList.add("scrub"),
        onUpdate: (self) => { if (!root.classList.contains("locked")) last = self.progress; q(".final").classList.toggle("on", self.progress > 0.86); },
      },
    });
    qa(".col .strip").forEach((s, i) => {
      tl.fromTo(s, { y: 0 }, { y: () => dirs[i] * reach[i] * pitch(), duration: 0.72, ease: "power1.inOut" }, 0);
    });
    tl.to(".wm", { yPercent: -7, scale: 1.03, transformOrigin: "50% 0%", duration: 0.72 }, 0)
      .to(".dek", { opacity: 0, y: -10, duration: 0.16 }, 0.36)
      .to(".veil", { opacity: 0.93, duration: 0.24 }, 0.56)
      .set(".final", { opacity: 1 }, 0.66)
      .fromTo(".final .ln > span", { yPercent: 112 }, { yPercent: 0, duration: 0.18, stagger: 0.05, ease: "power3.out" }, 0.66)
      .fromTo(".final .fk, .final .blk, .final .pages", { opacity: 0, y: 16 }, { opacity: 1, y: 0, duration: 0.14, stagger: 0.035 }, 0.76);
    return tl;
  };
  let tl = build();
  /* the email popup pins the body while open (scrollY reads 0): freeze the scrub so the hero keeps its frame underneath */
  new MutationObserver(() => {
    const st = tl.scrollTrigger;
    if (!st) return;
    if (root.classList.contains("locked")) { tl.progress(last); st.disable(false); }
    else { st.enable(false, false); requestAnimationFrame(() => ScrollTrigger.update()); }
  }).observe(root, { attributes: true, attributeFilter: ["class"] });
  let lastMobile = mobile();
  window.addEventListener("resize", () => {
    if (mobile() === lastMobile) return;
    lastMobile = mobile();
    tl.scrollTrigger.kill(); tl.kill();
    gsap.set(".strip, .wm, .dek, .veil, .final, .final .ln > span, .final .fk, .final .blk, .final .pages", { clearProps: "all" });
    tl = build();
  });
})();

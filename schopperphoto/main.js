(() => {
  const root = document.documentElement;
  const staticMode = root.classList.contains("static");
  const noIntro = /[?&]intro=0\b/.test(location.search);

  /* ---- intro: headline lines rise, slit opens, chrome fades in (skipped with ?intro=0 or reduced motion; failsafe) ---- */
  const done = () => root.classList.remove("intro");
  const go = () => { root.classList.add("go"); setTimeout(done, 1800); };
  if (noIntro || staticMode) {
    root.classList.add("go");
    done();
  } else {
    const wait = document.fonts && document.fonts.ready ? Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 700))]) : Promise.resolve();
    wait.then(() => requestAnimationFrame(() => requestAnimationFrame(go)));
    setTimeout(go, 2500);
    setTimeout(done, 4500);
  }

  if (staticMode || !window.gsap || !window.ScrollTrigger) return;
  gsap.registerPlugin(ScrollTrigger);
  const q = (s) => document.querySelector(s);
  const mobile = () => window.innerWidth <= 860;

  /* ---- scroll: the slit opens to the full frame, the portrait gives way to the ensemble, the second statement rises ---- */
  let last = 0;
  const build = () => {
    const open = mobile() ? "inset(0% 0% 0% 0%)" : "inset(0% 0% 0% 0%)";
    const from = mobile() ? "inset(40% 0% 40% 0%)" : "inset(37% 13% 37% 13%)";
    const tl = gsap.timeline({
      defaults: { ease: "none" },
      scrollTrigger: { trigger: ".track", start: "top top", end: "bottom bottom", scrub: 0.6, onEnter: () => root.classList.add("scrub"), onUpdate: (self) => { if (!root.classList.contains("locked")) last = self.progress; } },
    });
    tl.fromTo(".media", { clipPath: from }, { clipPath: open, duration: 0.5, ease: "power2.inOut" }, 0)
      .fromTo(".media .pa", { scale: 1.12 }, { scale: 1, duration: 0.5 }, 0)
      .to(".lines.top .ln > span", { yPercent: -130, duration: 0.36, ease: "power2.in" }, 0.04)
      .to(".lines.bot .ln > span", { yPercent: 130, duration: 0.36, ease: "power2.in" }, 0.04)
      .to(".kick", { opacity: 0, duration: 0.15 }, 0.02)
      .to(".media .pa", { opacity: 0, duration: 0.2, ease: "power1.in" }, 0.3)
      .to(".media .pb", { opacity: 1, duration: 0.22 }, 0.44)
      .set(".final", { opacity: 1 }, 0.52)
      .fromTo(".final .ln > span", { yPercent: 110 }, { yPercent: 0, duration: 0.2, stagger: 0.06, ease: "power3.out" }, 0.52)
      .fromTo(".final .fk, .final .fl", { opacity: 0, y: 16 }, { opacity: 1, y: 0, duration: 0.16, stagger: 0.04 }, 0.62)
      .fromTo(".strip, .reach", { opacity: 0, y: 26 }, { opacity: 1, y: 0, duration: 0.16, stagger: 0.04 }, 0.74);
    return tl;
  };
  let tl = build();
  /* the email popup pins the body while open (scrollY reads 0): freeze the scrub so the hero keeps its final frame underneath */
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
    gsap.set(".media, .media .pa, .media .pb, .shade, .lines .ln > span, .kick, .final, .final .ln > span, .final .fk, .final .fl, .strip, .reach", { clearProps: "all" });
    tl = build();
  });
})();

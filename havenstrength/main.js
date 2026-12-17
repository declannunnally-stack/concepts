(() => {
  const root = document.documentElement;
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---- intro: headline lines rise, the rest fades up (skipped with ?intro=0 or reduced motion; failsafe at 2.5s) ---- */
  const done = () => root.classList.remove("intro");
  const go = () => { root.classList.add("go"); setTimeout(() => { root.classList.add("done"); done(); }, 1800); };
  if (/[?&]intro=0\b/.test(location.search)) {
    const st = document.createElement("style");
    st.textContent = "*{transition:none!important;animation-delay:0s!important}";
    document.head.appendChild(st);
    go(); root.classList.add("done"); done();
  } else if (reduced) {
    go(); root.classList.add("done"); done();
  } else {
    root.classList.add("intro");
    const wait = document.fonts && document.fonts.ready ? Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 700))]) : Promise.resolve();
    wait.then(() => requestAnimationFrame(() => requestAnimationFrame(go)));
    setTimeout(go, 2500);
  }

  /* ---- scroll: pinned hero, scrubbed (GSAP + ScrollTrigger) ---- */
  if (reduced || !window.gsap || !window.ScrollTrigger) return;
  gsap.registerPlugin(ScrollTrigger);
  const q = (s) => document.querySelectorAll(s);
  const tl = gsap.timeline({
    defaults: { ease: "none" },
    scrollTrigger: { trigger: ".track", start: "top top", end: "bottom bottom", scrub: 0.6 },
  });
  tl.to(".bg-a", { scale: 1.22, duration: 1 }, 0)
    .to(".shade", { opacity: 0.85, duration: 0.6 }, 0)
    // the headline lines leave one after the other, the rest of the intro text lifts away
    .to(".head h1 .ln:nth-child(1)", { y: () => -innerHeight * 0.8, opacity: 0, duration: 0.38, ease: "power2.in" }, 0.02)
    .to(".head h1 .ln:nth-child(2)", { y: () => -innerHeight * 0.8, opacity: 0, duration: 0.38, ease: "power2.in" }, 0.1)
    .to(".lede, .go-cta", { opacity: 0, y: -40, duration: 0.28, stagger: 0.04 }, 0)
    // second photo wipes up from the bottom while it settles from a slight zoom
    .fromTo(".bg-b", { clipPath: "inset(100% 0% 0% 0%)", scale: 1.25 }, { clipPath: "inset(0% 0% 0% 0%)", scale: 1.04, duration: 0.5, ease: "power1.inOut" }, 0.28)
    .fromTo(".second", { opacity: 0, y: 50 }, { opacity: 1, y: 0, duration: 0.3 }, 0.62);

  /* the email popup locks the page by fixing the body (scrollY reads 0): freeze the scrubbed state while it is open */
  const st = tl.scrollTrigger;
  new MutationObserver(() => {
    if (root.classList.contains("locked")) st.disable(false, true);
    else { st.enable(); st.update(); }
  }).observe(root, { attributes: true, attributeFilter: ["class"] });
})();

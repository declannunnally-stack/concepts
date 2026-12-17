(() => {
  const root = document.documentElement;
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const $ = (s) => document.querySelector(s);
  const wm = $(".wm"), wls = [...document.querySelectorAll(".wl")], nav = $(".nav");

  /* ---- fit the wordmark edge to edge: one line on desktop, two stacked lines (each filling the width) on a phone ---- */
  const mobile = () => window.innerWidth <= 860;
  function fit() {
    const pad = parseFloat(getComputedStyle(wm).left) || 14;
    const avail = window.innerWidth - pad * 2;
    wm.style.fontSize = "100px";
    wls.forEach((l) => (l.style.fontSize = ""));
    const w = wls.map((l) => l.offsetWidth);
    if (mobile()) {
      wm.style.fontSize = "100px";
      wls.forEach((l, i) => (l.style.fontSize = (100 * avail) / w[i] + "px"));
    } else {
      wm.style.fontSize = avail / ((w[0] + w[1]) / 100 + 0.3) + "px";
    }
    const h = wm.offsetHeight;
    nav.style.setProperty("--wmh", h + "px");
    return h;
  }

  /* ---- intro: wordmark lines rise out of a mask, the rest fades up (skipped with ?intro=0 or reduced motion) ---- */
  const go = () => { root.classList.add("go"); setTimeout(() => root.classList.remove("intro"), 1900); };
  if (/[?&]intro=0\b/.test(location.search)) {
    const st = document.createElement("style");
    st.textContent = "*{transition:none!important}";
    document.head.appendChild(st);
    root.classList.add("go"); root.classList.remove("intro");
  } else if (reduced) {
    root.classList.add("go"); root.classList.remove("intro");
  } else {
    const wait = document.fonts && document.fonts.ready ? Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 700))]) : Promise.resolve();
    wait.then(() => requestAnimationFrame(() => requestAnimationFrame(go)));
    setTimeout(() => { if (!root.classList.contains("go")) go(); }, 2500);
  }

  let wmh = fit();
  /* the wide display font can finish loading after the first measure: fit again so the wordmark is never cut off */
  const refit = () => { wmh = fit(); window.ScrollTrigger && ScrollTrigger.refresh(); };
  if (document.fonts && document.fonts.addEventListener) document.fonts.addEventListener("loadingdone", refit);
  window.addEventListener("load", refit);
  (document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve()).then(() => { wmh = fit(); window.ScrollTrigger && ScrollTrigger.refresh(); });

  if (reduced || !window.gsap || !window.ScrollTrigger) { root.classList.add("rm"); return; }

  /* ---- scroll: the wordmark shrinks into the corner, the photo scales and gives way to the gym floor ---- */
  gsap.registerPlugin(ScrollTrigger);
  const pad = () => parseFloat(getComputedStyle(wm).left) || 14;
  const shrink = () => (mobile() ? 0.44 : 0.3);
  const tl = gsap.timeline({
    defaults: { ease: "none" },
    scrollTrigger: { trigger: ".track", start: "top top", end: "bottom bottom", scrub: 0.5, invalidateOnRefresh: true },
  });
  tl.fromTo(".wm", { scale: 1 }, { scale: shrink, ease: "power2.inOut", duration: 0.42 }, 0)
    .fromTo(".nav", { y: () => wmh + pad() + 10 }, { y: () => pad() + 2, ease: "power2.inOut", duration: 0.42 }, 0)
    .fromTo(".ph-a img", { scale: 1, yPercent: 0 }, { scale: 1.22, yPercent: -7, duration: 1 }, 0)
    .to(".labs", { opacity: 0, y: -16, duration: 0.18 }, 0)
    .fromTo(".ph-b", { clipPath: "inset(100% 0% 0% 0%)" }, { clipPath: "inset(0% 0% 0% 0%)", ease: "power2.inOut", duration: 0.42 }, 0.22)
    .fromTo(".ph-b img", { scale: 1.35 }, { scale: 1, duration: 0.5 }, 0.22)
    .fromTo(".copy", { y: 46, opacity: 0 }, { y: 0, opacity: 1, ease: "power2.out", duration: 0.2 }, 0.56)
    .fromTo(".store", { y: 46, opacity: 0 }, { y: 0, opacity: 1, ease: "power2.out", duration: 0.2 }, 0.62)
    .to({}, { duration: 0.2 }, 0.8);

  /* the email popup freezes the page (fixed body, scrollY -> 0): hold the hero where it is until it closes */
  let held = false;
  new MutationObserver(() => {
    const locked = root.classList.contains("locked");
    if (locked && !held) {
      held = true;
      const y = -(parseFloat(document.body.style.top) || 0), st = tl.scrollTrigger;
      st.disable(false);
      if (y > 0) tl.progress(Math.min(1, Math.max(0, (y - st.start) / (st.end - st.start))));
    }
    else if (!locked && held) { held = false; tl.scrollTrigger.enable(false); ScrollTrigger.refresh(); ScrollTrigger.update(); }
  }).observe(root, { attributes: true, attributeFilter: ["class"] });

  let t;
  window.addEventListener("resize", () => { clearTimeout(t); t = setTimeout(() => { wmh = fit(); ScrollTrigger.refresh(); }, 120); });
})();

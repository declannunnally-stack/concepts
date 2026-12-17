(() => {
  const root = document.documentElement;
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---- intro: the page fades up (skipped with ?intro=0 or reduced motion; failsafe at 2.5s) ---- */
  const go = () => root.classList.add("go");
  if (/[?&]intro=0\b/.test(location.search)) {
    const st = document.createElement("style");
    st.textContent = "*{transition:none!important;animation-delay:0s!important}";
    document.head.appendChild(st);
    go();
  } else if (reduced) {
    go();
  } else {
    const wait = document.fonts && document.fonts.ready ? Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 700))]) : Promise.resolve();
    wait.then(() => requestAnimationFrame(() => requestAnimationFrame(go)));
    setTimeout(go, 2500);
  }

  /* ---- the stage: scroll position p (0 .. N-1) drives which view is showing ---- */
  const track = document.querySelector(".track");
  const slides = [...document.querySelectorAll(".slide")];
  const words = [...document.querySelectorAll(".w")];
  const notes = [...document.querySelectorAll(".note")];
  const thumbs = [...document.querySelectorAll(".thumbs button")];
  const video = document.querySelector(".slide video");
  const N = slides.length;
  const STEP = 0.85; // viewport heights of scrolling per view
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  let lastKey = "";
  let playing = false;

  const progress = () => {
    const vh = window.innerHeight;
    const top = track.getBoundingClientRect().top + window.scrollY;
    return clamp((window.scrollY - top) / (STEP * vh), 0, N - 1);
  };

  const render = () => {
    const p = progress();
    const e = (k) => ease(clamp((p - k - 0.4) / 0.6)); // 0 for the first 40% of each step, then eases to 1 as view k+1 takes over
    const key = p.toFixed(3);
    if (key === lastKey) return;
    lastKey = key;

    slides.forEach((el, i) => {
      const img = el.firstElementChild;
      if (p < i - 1 || p >= i + 1) { el.style.visibility = "hidden"; return; }
      el.style.visibility = "visible";
      el.style.zIndex = i;
      if (p < i) {
        const v = i === 0 ? 1 : e(i - 1);
        el.style.clipPath = v >= 1 ? "none" : `inset(${((1 - v) * 100).toFixed(2)}% 0 0 0)`;
        if (!reduced) img.style.setProperty("--s", (1.16 - 0.16 * v).toFixed(4));
        if (v <= 0) el.style.visibility = "hidden";
      } else {
        el.style.clipPath = "none";
        if (!reduced) img.style.setProperty("--s", (1 + 0.05 * clamp(p - i)).toFixed(4));
      }
    });

    words.forEach((w, k) => {
      const inn = k === 0 ? 1 : e(k - 1);
      const out = k >= N - 1 ? 0 : e(k);
      [...w.children].forEach((ln, j) => {
        const li = clamp(inn * 1.3 - 0.3 * j);
        const lo = clamp(out * 1.3 - 0.3 * j);
        ln.firstElementChild.style.transform = `translateY(${((1 - li) * 135 - lo * 135).toFixed(2)}%)`;
      });
    });

    notes.forEach((n, k) => {
      const inn = k === 0 ? 1 : e(k - 1);
      const out = k >= N - 1 ? 0 : e(k);
      const a = clamp((inn - 0.5) * 2.2) * clamp(1 - out * 2.2);
      n.style.opacity = a.toFixed(3);
      n.style.transform = `translateY(${((1 - clamp((inn - 0.5) * 2.2)) * 14 - clamp(out * 2.2) * 10).toFixed(1)}px)`;
      n.style.pointerEvents = a > 0.5 ? "auto" : "none";
      n.style.visibility = a > 0.01 ? "visible" : "hidden";
    });

    const cur = clamp(Math.round(p + 0.3), 0, N - 1);
    thumbs.forEach((t, i) => t.classList.toggle("on", i === cur));

    if (video) {
      const want = p > 3.4 && p < 5.6;
      if (want && !playing) { playing = true; video.play().catch(() => {}); }
      else if (!want && playing) { playing = false; video.pause(); }
    }
  };

  let ticking = false;
  const onScroll = () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => { ticking = false; render(); });
  };
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", () => { lastKey = ""; render(); });

  thumbs.forEach((t) => {
    t.addEventListener("click", () => {
      const k = +t.dataset.go;
      const vh = window.innerHeight;
      const top = track.getBoundingClientRect().top + window.scrollY;
      // land on the settled part of view k
      const y = top + (k + (k === 0 ? 0 : 0.02)) * STEP * vh;
      window.scrollTo({ top: y, behavior: reduced ? "auto" : "smooth" });
    });
  });

  render();
  window.addEventListener("load", () => { lastKey = ""; render(); });
})();

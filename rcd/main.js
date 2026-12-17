(() => {
  const root = document.documentElement;
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---- intro: pieces rise in (skipped with ?intro=0 or reduced motion; failsafe at 2.5s) ---- */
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

  /* ---- scroll progress (0..1 across the pinned hero) and soft pointer, written as CSS variables ---- */
  const track = document.querySelector(".track");
  const stage = document.querySelector(".stage");
  if (!track || !stage) return;
  let cur = -1, tgt = 0, mx = 0, my = 0, tx = 0, ty = 0;
  const clamp = (v) => Math.min(1, Math.max(0, v));
  const read = () => { const total = track.offsetHeight - window.innerHeight; tgt = total > 0 ? clamp(-track.getBoundingClientRect().top / total) : 0; };
  window.addEventListener("pointermove", (e) => { tx = e.clientX / window.innerWidth - 0.5; ty = e.clientY / window.innerHeight - 0.5; }, { passive: true });
  const tick = () => {
    read();
    cur = cur < 0 || reduced ? tgt : cur + (tgt - cur) * 0.14;
    if (Math.abs(tgt - cur) < 0.0004) cur = tgt;
    mx += (tx - mx) * 0.06; my += (ty - my) * 0.06;
    stage.style.setProperty("--p", cur.toFixed(4));
    const ph = (a, b) => clamp((cur - a) / (b - a)), ease = (t) => 1 - Math.pow(1 - t, 3), eio = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
    stage.style.setProperty("--o", eio(ph(0.06, 0.34)).toFixed(4));   /* the doors swing open */
    stage.style.setProperty("--s1", ease(ph(0.28, 0.46)).toFixed(4)); /* first headline leaves */
    stage.style.setProperty("--g", eio(ph(0.4, 0.72)).toFixed(4));    /* the arch grows to fill the screen */
    stage.style.setProperty("--s", ease(ph(0.64, 0.82)).toFixed(4));  /* second statement arrives */
    stage.style.setProperty("--k", ease(ph(0.78, 0.95)).toFixed(4));  /* the pack photos arrive */
    stage.classList.toggle("full", cur > 0.68);
    if (!reduced) { stage.style.setProperty("--mx", mx.toFixed(4)); stage.style.setProperty("--my", my.toFixed(4)); }
    requestAnimationFrame(tick);
  };
  tick();
})();

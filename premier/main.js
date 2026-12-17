(() => {
  const root = document.documentElement;
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---- intro: the brand word and the photo settle in (skipped with ?intro=0 or reduced motion; failsafe at 2.5s) ---- */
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

  /* ---- scroll drives one number, r (0..1): the panel rises, the brand word climbs to the panel's edge and changes colour there ---- */
  const track = document.querySelector(".track");
  const stage = document.querySelector(".stage");
  const wm = document.querySelector(".wm");
  const tiles = Array.from(document.querySelectorAll(".t"));
  if (!track || !stage || !wm) return;
  let cur = -1, tgt = 0, mx = 0, my = 0, tx = 0, ty = 0;
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const ease = (v) => 1 - Math.pow(1 - v, 2.2);
  const read = () => { const total = track.offsetHeight - window.innerHeight; tgt = total > 0 ? clamp(-track.getBoundingClientRect().top / total) : 0; };
  window.addEventListener("pointermove", (e) => { tx = e.clientX / window.innerWidth - 0.5; ty = e.clientY / window.innerHeight - 0.5; }, { passive: true });

  const apply = (p) => {
    const H = stage.clientHeight;
    const tf = parseFloat(getComputedStyle(stage).getPropertyValue("--tf")) || 40;
    const wmH = wm.offsetHeight;
    const wmb = parseFloat(getComputedStyle(wm).bottom) || 0;
    const r = ease(clamp((p - 0.03) / 0.8));
    const T = 100 - r * (100 - tf);                       /* panel top edge, % of the stage height */
    const layoutTop = H - wmb - wmH;                      /* where the brand word sits before it climbs */
    const lift = Math.max(0, layoutTop + wmH / 2 - (tf / 100) * H);
    const ly = r * lift;
    const edge = (T / 100) * H - layoutTop + ly;          /* the panel's edge in the brand word's own coordinates */
    stage.style.setProperty("--p", p.toFixed(4));
    stage.style.setProperty("--r", r.toFixed(4));
    stage.style.setProperty("--t", T.toFixed(3));
    stage.style.setProperty("--ly", ly.toFixed(2));
    stage.style.setProperty("--e", edge.toFixed(2));
    tiles.forEach((t, i) => {
      const s = ease(clamp((r - 0.74 - i * 0.05) / 0.24));
      t.style.setProperty("--s", s.toFixed(3));
      t.style.setProperty("--o", clamp(s * 1.6).toFixed(3));
    });
  };

  const tick = () => {
    read();
    cur = cur < 0 || reduced ? tgt : cur + (tgt - cur) * 0.14;
    if (Math.abs(tgt - cur) < 0.0004) cur = tgt;
    mx += (tx - mx) * 0.06; my += (ty - my) * 0.06;
    apply(cur);
    if (!reduced) { stage.style.setProperty("--mx", mx.toFixed(4)); stage.style.setProperty("--my", my.toFixed(4)); }
    requestAnimationFrame(tick);
  };
  tick();
})();

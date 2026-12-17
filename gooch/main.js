(() => {
  const root = document.documentElement;
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---- intro: headline lines rise, the rest fades up (skipped with reduced motion; failsafe at 2.5s) ---- */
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

  /* ---- "open now" chip, from the hours on the page ---- */
  const open = document.getElementById("open");
  const text = document.getElementById("openText");
  if (open && text && open.dataset.hours) {
    const hours = JSON.parse(open.dataset.hours); // {0..6: [openHour, closeHour] | null}, 0 = Sunday
    const parts = new Intl.DateTimeFormat("en-US", {
      timeZone: "America/New_York", weekday: "short", hour: "numeric", minute: "numeric", hour12: false,
    }).formatToParts(new Date());
    const get = (t) => parts.find((p) => p.type === t).value;
    const dow = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(get("weekday"));
    const now = (parseInt(get("hour"), 10) % 24) + parseInt(get("minute"), 10) / 60;
    const fmt = (h) => {
      const hh = Math.floor(h), mm = Math.round((h - hh) * 60);
      return (hh % 12 === 0 ? 12 : hh % 12) + (mm ? ":" + String(mm).padStart(2, "0") : "") + (hh >= 12 && hh < 24 ? "pm" : "am");
    };
    const names = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
    const today = hours[dow];
    let msg;
    let isOpen = false;
    if (today && now >= today[0] && now < today[1]) {
      isOpen = true;
      msg = "Open now until " + fmt(today[1]);
    } else if (today && now < today[0]) {
      msg = "Opens today at " + fmt(today[0]);
    } else {
      let d = 1;
      while (d <= 7 && !hours[(dow + d) % 7]) d++;
      const nx = hours[(dow + d) % 7];
      msg = nx ? "Closed now. Opens " + (d === 1 ? "tomorrow" : names[(dow + d) % 7]) + " at " + fmt(nx[0]) : "Closed now";
    }
    text.textContent = msg;
    open.classList.toggle("is-open", isOpen);
  }
})();

/* ---- scroll-driven stage: the right-hand column of photographs climbs as you scroll, then the closing sheet rises ---- */
(() => {
  const track = document.querySelector(".track");
  const stage = document.querySelector(".stage");
  const col = stage && stage.querySelector(".col");
  const photo = stage && stage.querySelector(".photo");
  const rail = stage && stage.querySelector(".rail");
  if (!track || !col) return;
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const ease = (t) => 1 - Math.pow(1 - t, 2.2);
  const calc = () => {
    if (document.documentElement.classList.contains("locked")) return; // email popup has frozen the page
    const vh = window.innerHeight;
    const phone = window.innerWidth <= 860;
    const D = track.offsetHeight - vh; // total scrolling the stage stays pinned
    const y = clamp(window.scrollY - track.offsetTop, 0, D);
    const colEnd = D * 0.8;
    const p = clamp(y / colEnd, 0, 1);
    const colH = col.offsetHeight;
    let ty;
    if (phone) ty = vh - p * (vh + colH - vh * 0.92); // phone: the column rises from below the fold over the hero
    else ty = -p * Math.max(0, colH - vh);
    col.style.setProperty("--y", ty.toFixed(1) + "px");
    if (photo && !reduce) photo.style.transform = "scale(" + (1 + 0.1 * p).toFixed(4) + ")";
    const f = clamp((y - colEnd) / (D - colEnd), 0, 1);
    stage.style.setProperty("--fy", (101 - 101 * ease(f)).toFixed(2) + "%");
  };
  let tick = false;
  window.addEventListener("scroll", () => { if (!tick) { tick = true; requestAnimationFrame(() => { tick = false; calc(); }); } }, { passive: true });
  window.addEventListener("resize", calc);
  window.addEventListener("load", calc);
  calc();
})();

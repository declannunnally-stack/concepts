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

/* ---- scroll-driven stage: scroll position picks which category photograph is on screen ---- */
(() => {
  const track = document.querySelector(".track");
  const stage = document.querySelector(".stage");
  if (!track || !stage) return;
  const slides = [...stage.querySelectorAll(".slide")];
  const items = [...stage.querySelectorAll(".it")];
  const cap = document.getElementById("cap");
  const subs = items.map((li) => li.querySelector(".sub").textContent);
  const STEP = 0.8; // viewport heights of scrolling per category
  const N = slides.length; // 5 categories + the closing frame
  let cur = -1;
  const set = (i) => {
    if (i === cur) return;
    const old = cur;
    cur = i;
    slides.forEach((s, k) => {
      s.classList.toggle("on", k === i);
      s.classList.toggle("prev", k === old);
    });
    items.forEach((li, k) => li.classList.toggle("on", k === i));
    stage.classList.toggle("end", i === N - 1);
    if (cap && i < subs.length) cap.textContent = subs[i];
  };
  const calc = () => {
    if (document.documentElement.classList.contains("locked")) return; // email popup has frozen the page
    const vh = window.innerHeight;
    const y = Math.max(0, window.scrollY - track.offsetTop);
    stage.classList.toggle("moved", y > 30);
    set(Math.max(0, Math.min(N - 1, Math.floor(y / (STEP * vh)))));
  };
  let tick = false;
  window.addEventListener("scroll", () => { if (!tick) { tick = true; requestAnimationFrame(() => { tick = false; calc(); }); } }, { passive: true });
  window.addEventListener("resize", calc);
  calc();
  /* tapping or hovering a name jumps to it */
  const jump = (k) => window.scrollTo({ top: track.offsetTop + k * STEP * window.innerHeight + 4, behavior: "smooth" });
  items.forEach((li, k) => li.querySelector("button").addEventListener("click", () => jump(k)));
})();

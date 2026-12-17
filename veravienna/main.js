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

/* ---- photographs hop between grid cells (layouts l0, l1, l2 in styles.css); paused after the first screen and with reduced motion ---- */
(() => {
  const stage = document.querySelector(".stage");
  if (!stage || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  let i = 0;
  setInterval(() => {
    if (window.scrollY > window.innerHeight * 0.3) return;
    i = (i + 1) % 3;
    stage.classList.remove("l0", "l1", "l2");
    stage.classList.add("l" + i);
  }, 3600);
})();

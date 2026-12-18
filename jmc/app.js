/* Automation concept: everything is simulated in the page. No requests, no real texts or emails. */
(() => {
  const C = window.DEMO;
  const $ = (s) => document.querySelector(s);
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const dur = (d) => (reduced ? 0.001 : d);
  const form = $("#req"), send = $("#send"), msgs = $("#msgs"), thread = $("#thread"), banner = $("#banner"), idle = $("#idle");
  const mail = $("#mail"), cal = $("#cal"), again = $("#again"), extras = $("#extras"), phone = $(".phone");
  const state = new URLSearchParams(location.search).get("state");
  let stage = "idle", running = null;

  const firstName = () => {
    const el = form.querySelector('[data-role="name"]');
    const v = (el && el.value || "").trim().split(/\s+/)[0];
    return v || "Sam";
  };
  const fieldVal = (i) => { const e = document.getElementById("f" + i); return e ? e.value : ""; };
  const routed = (map, dflt) => { const R = C.route; const k = R ? fieldVal(R.field) : ""; return (R && R[map] && R[map][k]) || dflt; };
  const replyText = () => routed("replies", C.replyLine).replace(/\{f(\d+)\}/g, (m, i) => fieldVal(i));
  const el = (tag, cls, html) => { const n = document.createElement(tag); if (cls) n.className = cls; if (html != null) n.innerHTML = html; return n; };
  const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

  function slotButtons(host, cls) {
    host.innerHTML = "";
    C.slots.forEach((t, i) => {
      const b = el("button", "slot " + (cls || ""), esc(t)); b.type = "button"; b.dataset.i = i;
      b.addEventListener("click", () => book(i));
      host.appendChild(b);
    });
  }

  function intro() {
    gsap.set([".top", ".left > *", ".phone", "#extras"], { opacity: 0 });
    const tl = gsap.timeline({ defaults: { ease: "power3.out" } });
    tl.to(".top", { opacity: 1, duration: dur(0.5) })
      .fromTo(".left > *", { y: 22, opacity: 0 }, { y: 0, opacity: 1, duration: dur(0.7), stagger: 0.09 }, 0.1)
      .fromTo(".phone", { y: 40, opacity: 0 }, { y: 0, opacity: 1, duration: dur(0.9) }, 0.25)
      .to("#extras", { opacity: 1, duration: dur(0.6) }, 0.7);
    return tl;
  }

  function sendRequest() {
    if (stage !== "idle") return running;
    stage = "sent";
    const name = firstName();
    const text = `Hi ${name}, thanks for reaching out to ${C.biz}. ${replyText()}`;
    $("#bannerText").textContent = text;
    $("#mailSubject").textContent = `Thanks for reaching out, ${name}`;
    $("#mailText").textContent = text;
    form.classList.add("sent");
    send.textContent = "Sent ✓"; send.disabled = true;
    msgs.innerHTML = "";
    const bub = el("div", "b in", esc(text)); msgs.appendChild(bub);
    const sl = el("div", "slots"); slotButtons(sl); msgs.appendChild(sl);
    slotButtons($("#mailSlots"));
    gsap.set([bub, sl.children], { opacity: 0 });
    const tl = gsap.timeline({ defaults: { ease: "power3.out" } });
    if (!reduced) {
      tl.to(phone, { keyframes: { x: [0, -7, 7, -6, 6, -4, 4, 0], rotation: [0, -1.4, 1.4, -1.2, 1.2, -0.6, 0.6, 0] }, duration: 0.55, ease: "none" }, 0);
    }
    tl.fromTo(banner, { y: -70, opacity: 0 }, { y: 0, opacity: 1, duration: dur(0.55), ease: "back.out(1.6)" }, 0.05)
      .to(".lock", { opacity: 0, duration: dur(0.4) }, 1.55)
      .to(thread, { opacity: 1, duration: dur(0.4) }, 1.55)
      .fromTo(bub, { y: 12, scale: 0.94, opacity: 0, transformOrigin: "0 100%" }, { y: 0, scale: 1, opacity: 1, duration: dur(0.45) }, 1.7)
      .fromTo(sl.children, { y: 10, opacity: 0 }, { y: 0, opacity: 1, duration: dur(0.35), stagger: 0.12 }, 2.1)
      .fromTo(mail, { x: 50, opacity: 0 }, { x: 0, opacity: 1, duration: dur(0.7) }, 0.5);
    running = tl;
    return tl;
  }

  function book(i) {
    if (stage !== "sent") return;
    stage = "booked";
    const slot = C.slots[i];
    document.querySelectorAll(".slot").forEach((b) => { b.classList.toggle("on", +b.dataset.i === i); b.classList.toggle("off", +b.dataset.i !== i); });
    const out = el("div", "b out", esc(slot));
    const ok = el("div", "b in ok", `<span class="tick">&#10003;</span>Booked. See you ${esc(slot)}.`);
    msgs.appendChild(out); msgs.appendChild(ok);
    gsap.set([out, ok], { opacity: 0 });
    $("#calWhen").textContent = slot;
    const rc = routed("cals", ""); if (rc) $(".cal .what").textContent = rc.replace(/\{f(\d+)\}/g, (m, i) => fieldVal(i));
    const tl = gsap.timeline({ defaults: { ease: "power3.out" } });
    const sl = msgs.querySelector(".slots");
    tl.to(sl, { height: 0, opacity: 0, marginBottom: -8, duration: dur(0.4), delay: 0.45 }, 0)
      .fromTo(out, { y: 12, scale: 0.94, opacity: 0, transformOrigin: "100% 100%" }, { y: 0, scale: 1, opacity: 1, duration: dur(0.35) }, 0.7)
      .fromTo(ok, { y: 12, scale: 0.94, opacity: 0, transformOrigin: "0 100%" }, { y: 0, scale: 1, opacity: 1, duration: dur(0.45) }, 1.35)
      .add(() => { $("#mailSlots").innerHTML = `<p class="mdone"><span class="tick">&#10003;</span>Booked: ${esc(slot)}</p>`; }, 1.2)
      .fromTo(cal, { y: -90, opacity: 0, rotation: -4 }, { y: 0, opacity: 1, rotation: 0, duration: dur(0.85), ease: "bounce.out" }, 1.7)
      .add(() => extras.classList.add("live"), 2.4)
      .fromTo(extras.children, { y: 8 }, { y: 0, duration: dur(0.5), stagger: 0.18 }, 2.4)
      .to(again, { opacity: 1, pointerEvents: "auto", duration: dur(0.4) }, 3.0);
    running = tl;
    return tl;
  }

  function reset() {
    if (running) running.kill();
    gsap.killTweensOf("*");
    stage = "idle";
    form.classList.remove("sent"); send.disabled = false; send.textContent = C.submit;
    msgs.innerHTML = ""; extras.classList.remove("live");
    gsap.set([banner, thread, mail, cal, again], { clearProps: "all" });
    gsap.set(phone, { clearProps: "transform" });
    gsap.set(".lock", { clearProps: "opacity" });
    gsap.set([banner, mail, cal, thread], { opacity: 0 });
    again.style.pointerEvents = "none";
    gsap.set(again, { opacity: 0 });
    gsap.fromTo(".left > .form", { opacity: 0.6 }, { opacity: 1, duration: 0.4 });
  }

  form.addEventListener("submit", (e) => { e.preventDefault(); sendRequest(); });
  again.addEventListener("click", reset);

  gsap.set([banner, thread, mail, cal, again], { opacity: 0 });
  if (state === "reply" || state === "booked") {
    document.body.classList.add("statemode");
    gsap.set([".top", ".left > *", ".phone", "#extras"], { opacity: 1 });
    sendRequest().progress(1);
    if (state === "booked") { book(Math.min(1, C.slots.length - 1)).progress(1); }
  } else {
    intro();
  }
})();

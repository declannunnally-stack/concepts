(() => {
  const root = document.documentElement;
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => Array.from(c.querySelectorAll(s));

  /* ---- intro: wordmark letters rise, the rest fades in. ?intro=0 and reduced motion skip it. ---- */
  const done = () => root.classList.remove("intro");
  const go = () => root.classList.add("go");
  if (/[?&]intro=0(&|$)/.test(location.search)) {
    const st = document.createElement("style");
    st.textContent = "*{transition:none!important;animation:none!important}";
    document.head.appendChild(st);
    go(); done();
  } else if (reduced) {
    go(); done();
  } else {
    const wait = document.fonts && document.fonts.ready ? Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 700))]) : Promise.resolve();
    wait.then(() => requestAnimationFrame(() => requestAnimationFrame(go)));
    setTimeout(go, 2500);
    setTimeout(done, 3200);
  }

  /* ---- scroll: wordmark rolls away, a dark panel rises over it, two photos travel into it, the statement sharpens word by word ---- */
  if (reduced || !window.gsap || !window.ScrollTrigger) { root.classList.remove("sc"); return; }
  gsap.registerPlugin(ScrollTrigger);

  // split the statement into words (keeps the <em>)
  const say = $("#say");
  (function wrap(node) {
    Array.from(node.childNodes).forEach((n) => {
      if (n.nodeType === 3) {
        const frag = document.createDocumentFragment();
        n.textContent.split(/(\s+)/).forEach((t) => {
          if (!t) return;
          if (/^\s+$/.test(t)) frag.appendChild(document.createTextNode(" "));
          else { const s = document.createElement("span"); s.className = "w"; s.textContent = t; frag.appendChild(s); }
        });
        node.replaceChild(frag, n);
      } else if (n.nodeType === 1) wrap(n);
    });
  })(say);

  const track = $(".track"), stage = $(".stage"), panel = $(".panel");
  const words = $$(".w", say), chs = $$(".wm .ch");
  const c1 = $(".c1"), c2 = $(".c2");

  const mm = gsap.matchMedia();
  mm.add({ mob: "(max-width: 860px)", desk: "(min-width: 861px)" }, (ctx) => {
    const mob = ctx.conditions.mob;
    const W = () => stage.clientWidth, H = () => stage.clientHeight;
    // where each photo ends up (left/top of the card, as a share of the stage)
    const target = mob
      ? { c1: [0.05, 0.115, -3, 0.74], c2: [0.66, 0.115, 3, 0.74] }
      : { c1: [0.05, 0.56, 2.5, 1], c2: [0.8, 0.12, -2.5, 1] };
    // [left share, top share, rotation, scale]; offsets account for scaling around the centre
    const dx = (el, t) => () => target[t][0] * W() - el.offsetLeft - (el.offsetWidth * (1 - target[t][3])) / 2;
    const dy = (el, t) => () => target[t][1] * H() - el.offsetTop - (el.offsetHeight * (1 - target[t][3])) / 2;

    gsap.set(panel, { yPercent: 100 });
    gsap.set(words, { opacity: 0.12, filter: "blur(9px)" });
    gsap.set(".eyebrow", { opacity: 0, y: 14 });
    gsap.set(".info", { opacity: 0, y: 28 });
    gsap.set(c1, { rotation: -4, transformOrigin: "50% 50%" });
    gsap.set(c2, { rotation: 3.5, transformOrigin: "50% 50%" });

    const tl = gsap.timeline({
      defaults: { ease: "none" },
      scrollTrigger: { trigger: track, start: "top top", end: "bottom bottom", scrub: 0.6, invalidateOnRefresh: true },
    });
    // wordmark letters roll up, the right ones further (a wave); the service strip slides away
    tl.to(chs, { y: (i) => -(0.07 + 0.028 * i) * H(), duration: 4.5, ease: "power1.in" }, 0);
    tl.to(".sub", { opacity: 0, y: -30, duration: 1.8 }, 0);
    tl.to(".mq", { yPercent: 110, duration: 1.4, ease: "power1.in" }, 0.2);
    // photos travel from the gold into the dark, at their own pace
    tl.to(c1, { x: dx(c1, "c1"), y: dy(c1, "c1"), rotation: target.c1[2], scale: target.c1[3], duration: 5.6, ease: "power2.inOut" }, 0);
    tl.to(c2, { x: dx(c2, "c2"), y: dy(c2, "c2"), rotation: target.c2[2], scale: target.c2[3], duration: 4.6, ease: "power2.inOut" }, 0.3);
    // dark panel rises; the top bar turns light once it reaches it
    tl.to(panel, { yPercent: 0, duration: 3.8, ease: "power2.inOut" }, 0.6);
    tl.to(".bar", { color: "#f1e7cf", duration: 0.5 }, 3.4);
    // statement sharpens word by word, then the details
    tl.to(".eyebrow", { opacity: 1, y: 0, duration: 0.8 }, 4.4);
    tl.to(words, { opacity: 1, filter: "blur(0px)", duration: 0.6, stagger: 0.17 }, 4.6);
    tl.to(".info", { opacity: 1, y: 0, duration: 1 }, 7.5);
    tl.to({}, { duration: 1.4 }, 8.6);
  });

  const refresh = () => ScrollTrigger.refresh();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(refresh);
  window.addEventListener("load", refresh);
})();

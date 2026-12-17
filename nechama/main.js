(() => {
  const root = document.documentElement;
  const q = (s) => document.querySelector(s);
  const qa = (s) => Array.prototype.slice.call(document.querySelectorAll(s));
  const noIntro = /[?&]intro=0\b/.test(location.search);
  const gsap = window.gsap;
  const ST = window.ScrollTrigger;

  const go = () => root.classList.add("go");

  /* Reduced motion, or the animation libraries did not load: the static layout from the css is the page. */
  if (!root.classList.contains("anim") || !gsap || !ST) {
    root.classList.remove("anim", "intro");
    go();
    return;
  }
  gsap.registerPlugin(ST);

  const track = q(".track");
  const card = q(".card");
  const deck = q(".deck");
  const imgs = qa(".card img");
  const w1 = q(".w1");
  const w2 = q(".w2");

  let ctx = null;
  let mainTl = null;

  function build() {
    if (ctx) ctx.revert();
    ctx = gsap.context(() => {
      const mobile = window.innerWidth <= 860;
      root.style.setProperty("--subh", q(".sub").offsetHeight + "px");
      gsap.set(imgs, { opacity: 0 });
      gsap.set(imgs[0], { opacity: 1 });

      const tl = gsap.timeline({
        defaults: { ease: "none" },
        scrollTrigger: { trigger: track, start: "top top", end: "bottom bottom", scrub: 0.5, invalidateOnRefresh: true },
      });

      const HOLD = 0.35;                 // the first photograph sits still for a moment
      const N = imgs.length - 1;         // number of turns
      const END = HOLD + N + 0.45;       // and the last one rests at the end
      for (let k = 1; k <= N; k++) {
        const t = HOLD + (k - 1);
        const dir = k % 2 ? 1 : -1;      // turn alternately to the left and the right
        tl.to(card, { rotationY: 88 * dir, scale: 0.96, ease: "power2.in", duration: 0.46 }, t);
        tl.set(imgs[k - 1], { opacity: 0 }, t + 0.46);
        tl.set(imgs[k], { opacity: 1 }, t + 0.46);
        tl.fromTo(card, { rotationY: -88 * dir, scale: 0.96 }, { rotationY: 0, scale: 1, ease: "power2.out", duration: 0.54, immediateRender: false }, t + 0.46);
        // the photo inside breathes a little on each turn
        tl.fromTo(imgs[k], { scale: 1.12 }, { scale: 1, ease: "power1.out", duration: 0.8, immediateRender: false }, t + 0.46);
      }
      // the two words of the headline slide apart over the whole scroll
      tl.fromTo(w1, { xPercent: 0 }, { xPercent: mobile ? -5 : -4, ease: "none", duration: END }, 0);
      tl.fromTo(w2, { xPercent: 0 }, { xPercent: mobile ? 6 : 4, ease: "none", duration: END }, 0);
      tl.to({}, { duration: 0.0001 }, END);
      mainTl = tl;
    });
    ST.refresh();
  }

  /* intro: headline lines rise, the card is drawn up from its bottom edge */
  function intro() {
    const done = () => { root.classList.remove("intro"); };
    root.classList.add("ready");
    go();
    gsap.fromTo(deck, { clipPath: "inset(100% 0% 0% 0%)" }, { clipPath: "inset(0% 0% 0% 0%)", duration: 1.15, ease: "power3.inOut", delay: 0.25, clearProps: "clipPath" });
    gsap.fromTo(imgs[0], { scale: 1.3 }, { scale: 1, duration: 1.6, ease: "power3.out", delay: 0.25, onComplete: done });
    setTimeout(done, 3000);
  }

  function start() {
    build();
    if (noIntro) {
      const st = document.createElement("style");
      st.textContent = "*{transition:none!important;animation-delay:0s!important}";
      document.head.appendChild(st);
      root.classList.add("noanimintro", "ready");
      go();
    } else {
      intro();
    }
  }

  const fontsReady = document.fonts && document.fonts.ready
    ? Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 900))])
    : Promise.resolve();
  fontsReady.then(() => requestAnimationFrame(start));

  /* The email popup freezes the page (body fixed, scroll position reads 0). Hold the scrubbed hero where it is meanwhile. */
  const holdWhileLocked = () => {
    const sts = ST.getAll();
    if (root.classList.contains("locked")) {
      sts.forEach((t) => t.disable(false));
      if (mainTl) mainTl.progress(1); // the popup only opens once the hero is scrolled past, so it is finished
    } else {
      // the popup closed: the page is scrollable again, so wake the hero and re-read the scroll position,
      // otherwise it stays stuck at the end and does not play back when scrolling up
      sts.forEach((t) => t.enable(false));
      ST.refresh();
      ST.update();
    }
  };
  new MutationObserver(holdWhileLocked).observe(root, { attributes: true, attributeFilter: ["class"] });

  let lastW = window.innerWidth;
  let t = null;
  window.addEventListener("resize", () => {
    if (Math.abs(window.innerWidth - lastW) < 2) return;
    lastW = window.innerWidth;
    clearTimeout(t);
    t = setTimeout(build, 250);
  });
})();

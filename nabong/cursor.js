/* Custom cursor for this concept: a dot in the site's own accent colour that opens into a ring over links and buttons.
   Fine pointers only (hidden on touch), the real cursor stays over form fields and menus, and nothing runs under reduced motion.
   Colour comes from the site's own CSS (--cur-a / --dm-cta-bg / --accent), so it matches each brand. */
(() => {
  if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const root = document.documentElement;

  const probe = document.createElement("i");
  probe.style.cssText = "position:absolute;width:0;height:0;visibility:hidden";
  document.body.appendChild(probe);
  const rgb = (v) => { probe.style.color = ""; probe.style.color = v; const m = getComputedStyle(probe).color.match(/[\d.]+/g); return m && m.length >= 3 && (m[3] === undefined || +m[3] > 0.5) ? m.slice(0, 3).map(Number) : null; };
  const lum = (c) => { const f = (x) => { x /= 255; return x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4); }; return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]); };
  const cs = getComputedStyle(root);
  let accent = null;
  ["--cur-a", "--dm-cta-bg", "--accent", "--btn-bg"].some((n) => { const v = cs.getPropertyValue(n).trim(); return v && (accent = rgb(v)); });
  if (!accent) { const m = document.querySelector('meta[name="theme-color"]'); accent = (m && rgb(m.content)) || [255, 255, 255]; }
  const edgeV = cs.getPropertyValue("--cur-b").trim();
  const edge = (edgeV && rgb(edgeV)) || (lum(accent) > 0.35 ? [17, 17, 17] : [255, 255, 255]);
  probe.remove();
  const A = "rgb(" + accent.join(",") + ")", E = "rgb(" + edge.join(",") + ")", AT = "rgba(" + accent.join(",") + ",0.22)";

  const st = document.createElement("style");
  st.textContent =
    ".has-cur,.has-cur *:not(input):not(textarea):not(select):not([contenteditable=true]){cursor:none!important}" +
    ".cur{position:fixed;left:0;top:0;z-index:2147483000;width:0;height:0;pointer-events:none;opacity:1;transition:opacity .2s}" +
    ".cur::before{content:'';position:absolute;left:-7px;top:-7px;width:14px;height:14px;border-radius:50%;background:" + A + ";box-shadow:0 0 0 1.5px " + E + ";" +
    "transition:width .3s cubic-bezier(.22,1,.36,1),height .3s cubic-bezier(.22,1,.36,1),left .3s cubic-bezier(.22,1,.36,1),top .3s cubic-bezier(.22,1,.36,1),background .25s}" +
    ".cur.hot::before{left:-28px;top:-28px;width:56px;height:56px;background:" + AT + ";box-shadow:0 0 0 2px " + A + ",0 0 0 3px " + E + ",inset 0 0 0 1px " + E + "}" +
    ".cur.down::before{left:-4px;top:-4px;width:8px;height:8px}.cur.hot.down::before{left:-22px;top:-22px;width:44px;height:44px}" +
    ".cur.off,.cur.gone{opacity:0}";
  document.head.appendChild(st);

  const dot = document.createElement("div");
  dot.className = "cur";
  dot.setAttribute("aria-hidden", "true");
  document.body.appendChild(dot);

  const FIELD = "input, textarea, select, [contenteditable='true']";
  const HOT = "a, button, [role='button'], summary, label, .slot, [data-hot]";
  let x = -100, y = -100, cx = x, cy = y, seen = false, raf = 0;
  const tick = () => {
    cx += (x - cx) * 0.22; cy += (y - cy) * 0.22;
    dot.style.transform = "translate3d(" + cx.toFixed(1) + "px," + cy.toFixed(1) + "px,0)";
    raf = Math.abs(x - cx) + Math.abs(y - cy) > 0.1 ? requestAnimationFrame(tick) : 0;
  };
  window.addEventListener("pointermove", (e) => {
    if (e.pointerType && e.pointerType !== "mouse" && e.pointerType !== "pen") return;
    x = e.clientX; y = e.clientY;
    if (!seen) { seen = true; cx = x; cy = y; root.classList.add("has-cur"); }
    const t = e.target instanceof Element ? e.target : null;
    const field = !!(t && t.closest(FIELD));
    dot.classList.toggle("off", field);
    dot.classList.toggle("hot", !field && !!(t && t.closest(HOT)));
    if (!raf) raf = requestAnimationFrame(tick);
  }, { passive: true });
  document.addEventListener("pointerdown", () => dot.classList.add("down"));
  document.addEventListener("pointerup", () => dot.classList.remove("down"));
  root.addEventListener("pointerleave", () => dot.classList.add("gone"));
  root.addEventListener("pointerenter", () => dot.classList.remove("gone"));
})();

/* Custom cursor for the Nechama concept: a lemon dot that follows the pointer and opens into a ring over links and buttons.
   Fine pointers only (hidden on touch), the real cursor stays over text fields, and nothing runs under reduced motion. */
(() => {
  const root = document.documentElement;
  if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  const dot = document.createElement("div");
  dot.className = "cur";
  dot.setAttribute("aria-hidden", "true");
  document.body.appendChild(dot);

  const FIELD = "input, textarea, select, [contenteditable='true']";
  const HOT = "a, button, [role='button'], summary, label";
  let x = -100, y = -100, cx = x, cy = y, seen = false, raf = 0;

  const tick = () => {
    cx += (x - cx) * 0.22;
    cy += (y - cy) * 0.22;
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
    root.classList.toggle("cur-field", field);
    dot.classList.toggle("hot", !field && !!(t && t.closest(HOT)));
    if (!raf) raf = requestAnimationFrame(tick);
  }, { passive: true });

  document.addEventListener("pointerdown", () => dot.classList.add("down"));
  document.addEventListener("pointerup", () => dot.classList.remove("down"));
  document.documentElement.addEventListener("pointerleave", () => dot.classList.add("gone"));
  document.documentElement.addEventListener("pointerenter", () => dot.classList.remove("gone"));
})();

/* Email popup + bottom fade (from the supashot demo's DM popup; CTA is Email me).
   Drop-in: builds its own markup. The hero's key visual is marked with [data-dm-hero];
   the popup opens once the visitor has scrolled past it, never during the name intro. */
(function () {
  var root = document.documentElement;
  var X_PATH = 'M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z';

  // ---------- markup ----------
  var fade = document.createElement('div');
  fade.className = 'dm-fade';
  fade.setAttribute('aria-hidden', 'true');

  var biz = document.body.getAttribute('data-biz') || 'your business';
  var EMAIL = 'declan.nunnally@alpha.school';
  var MAIL_ICON = 'M3 6.5A2.5 2.5 0 0 1 5.5 4h13A2.5 2.5 0 0 1 21 6.5v11a2.5 2.5 0 0 1-2.5 2.5h-13A2.5 2.5 0 0 1 3 17.5zm2.2-.3 6.8 5.2 6.8-5.2a.5.5 0 0 0-.3-.2H5.5a.5.5 0 0 0-.3.2zM19 8.4l-6.4 4.9a1 1 0 0 1-1.2 0L5 8.4v9.1c0 .3.2.5.5.5h13c.3 0 .5-.2.5-.5z';
  var wrap = document.createElement('div');
  wrap.className = 'dm-sheet-wrap';
  wrap.innerHTML =
    '<aside class="dm-sheet" id="dm-sheet" role="dialog" aria-modal="false" aria-labelledby="dm-sheet-title" aria-hidden="true">' +
      '<button class="dm-close" type="button" aria-label="Close">&times;</button>' +
      '<div class="dm-sheet-inner">' +
        '<h2 id="dm-sheet-title">Email me for the full site</h2>' +
        '<p class="dm-sub">Like what you see? Let\u2019s build the full version for ' + biz.replace(/</g, '&lt;') + '.</p>' +
        '<a class="dm-cta" href="mailto:' + EMAIL + '?subject=' + encodeURIComponent('Website for ' + biz) + '">' +
          '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path fill-rule="evenodd" d="' + MAIL_ICON + '"/></svg>' +
          'Email me' +
        '</a>' +
        '<p class="dm-addr">' + EMAIL + '</p>' +
        '<p class="dm-fine">A concept for ' + biz.replace(/</g, '&lt;') + ', not their official site.</p>' +
      '</div>' +
    '</aside>';
  document.body.appendChild(fade);
  document.body.appendChild(wrap);

  var sheet = wrap.querySelector('.dm-sheet');
  var closeBtn = wrap.querySelector('.dm-close');
  var cta = wrap.querySelector('.dm-cta');
  sheet.inert = true;

  var dismissed = false;
  var shown = false;
  var locked = false;
  var lockedY = 0;
  var lastFocus = null;

  // ---------- intro detection (each site marks a running intro with a class on <html>) ----------
  var INTRO_CLASSES = ['intro', 'intro-on', 'intro-reveal'];
  function introRunning() {
    for (var i = 0; i < INTRO_CLASSES.length; i++) if (root.classList.contains(INTRO_CLASSES[i])) return true;
    return false;
  }

  // ---------- trigger: past the hero's key visual ----------
  function heroBottom() {
    var el = document.querySelector('[data-dm-hero]') || document.querySelector('.hero') || document.querySelector('main');
    if (!el) return 0;
    var y = locked ? lockedY : window.scrollY;
    // while locked the body is shifted by -lockedY, so rect.bottom + lockedY is still the document position
    return el.getBoundingClientRect().bottom + y;
  }
  function triggerY() {
    var vh = window.innerHeight;
    var t = Math.max(0.6 * vh, heroBottom() - 0.62 * vh);
    // never make the trigger unreachable
    var maxScroll = Math.max(0, root.scrollHeight - vh);
    return Math.min(t, Math.max(0.6 * vh, maxScroll - 2));
  }

  // ---------- scroll lock (same approach as the proto) ----------
  var SCROLL_KEYS = { ' ': 1, 'Spacebar': 1, 'ArrowUp': 1, 'ArrowDown': 1, 'PageUp': 1, 'PageDown': 1, 'Home': 1, 'End': 1 };
  function blockEvent(e) { if (locked && e.cancelable) e.preventDefault(); }
  function onKey(e) {
    if (shown && (e.key === 'Escape' || e.key === 'Esc')) { e.preventDefault(); dismiss(); return; }
    if (shown && e.key === 'Tab') {
      // keep focus inside the dialog
      var first = closeBtn, last = cta, a = document.activeElement;
      if (e.shiftKey && (a === first || !sheet.contains(a))) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && (a === last || !sheet.contains(a))) { e.preventDefault(); first.focus(); }
      return;
    }
    if (!locked || !SCROLL_KEYS[e.key]) return;
    var t = e.target;
    if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable)) return;
    // let Space/Enter activate the focused button or link in the sheet
    if ((e.key === ' ' || e.key === 'Spacebar') && t && sheet.contains(t) && t.tagName === 'BUTTON') return;
    e.preventDefault();
  }
  window.addEventListener('wheel', blockEvent, { passive: false });
  window.addEventListener('touchmove', blockEvent, { passive: false });
  window.addEventListener('keydown', onKey, { passive: false });
  // Safety net: if anything still moves the page (e.g. scrollbar drag), snap it back.
  window.addEventListener('scroll', function () {
    if (locked && Math.abs(window.scrollY - lockedY) > 0) window.scrollTo(0, lockedY);
  }, { passive: true });

  function lockScroll() {
    if (locked) return;
    lockedY = window.scrollY;
    // keep the page from shifting sideways when a classic scrollbar disappears
    var sbw = window.innerWidth - root.clientWidth;
    locked = true;
    root.classList.add('locked');
    // iOS Safari ignores overflow:hidden, so pin the body in place too.
    var b = document.body.style;
    b.position = 'fixed';
    b.top = (-lockedY) + 'px';
    b.left = '0';
    b.right = '0';
    b.width = '100%';
    b.boxSizing = 'border-box';
    if (sbw > 0) b.paddingRight = sbw + 'px';
  }
  function unlockScroll() {
    if (!locked) return;
    locked = false;
    root.classList.remove('locked');
    var b = document.body.style;
    b.position = '';
    b.top = '';
    b.left = '';
    b.right = '';
    b.width = '';
    b.boxSizing = '';
    b.paddingRight = '';
    var prev = root.style.scrollBehavior;
    root.style.scrollBehavior = 'auto';
    window.scrollTo(0, lockedY);
    root.style.scrollBehavior = prev;
  }

  function setVisible(show) {
    if (show === shown) return;
    shown = show;
    sheet.classList.toggle('visible', show);
    sheet.setAttribute('aria-hidden', show ? 'false' : 'true');
    sheet.setAttribute('aria-modal', show ? 'true' : 'false');
    sheet.inert = !show;
    root.classList.toggle('dm-open', show);
    if (show) {
      lastFocus = document.activeElement;
      lockScroll();
      try { closeBtn.focus({ preventScroll: true }); } catch (err) { closeBtn.focus(); }
    } else {
      unlockScroll();
      if (sheet.contains(document.activeElement)) {
        var back = lastFocus && lastFocus !== document.body && document.contains(lastFocus) ? lastFocus : null;
        if (back) { try { back.focus({ preventScroll: true }); } catch (err) { back.focus(); } }
        else document.activeElement.blur();
      }
    }
  }

  // Fade ramps 0 -> 1 between (trigger - half a screen) and the trigger.
  function updateFade(y, t) {
    var start = t - 0.5 * window.innerHeight;
    var p = (y - start) / (t - start);
    p = p < 0 ? 0 : p > 1 ? 1 : p;
    fade.style.opacity = p.toFixed(3);
  }

  function update() {
    var y = locked ? lockedY : window.scrollY;
    var t = triggerY();
    updateFade(y, t);
    if (locked) return;
    // Closed by the visitor: stay closed until they scroll back up above the trigger
    // (with a small margin so tiny jitters don't re-arm it). Once they have, scrolling
    // down past the trigger opens it again, and this can repeat.
    if (dismissed) {
      var margin = Math.max(60, 0.1 * window.innerHeight);
      if (y < t - margin) dismissed = false;
    }
    setVisible(!dismissed && !introRunning() && y >= t);
  }

  function dismiss() {
    if (!shown) return;
    dismissed = true;
    setVisible(false);
    update();
  }

  closeBtn.addEventListener('click', dismiss);

  window.addEventListener('scroll', function () { if (!locked) update(); }, { passive: true });
  window.addEventListener('resize', update);
  window.addEventListener('load', update);
  // Re-check when the intro ends (or is skipped).
  if (window.MutationObserver) {
    new MutationObserver(function () { if (!locked) update(); })
      .observe(root, { attributes: true, attributeFilter: ['class'] });
  }
  update();
})();

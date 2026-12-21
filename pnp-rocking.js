/* #rocking : objects that rock when the page scrolls.
   Scroll DOWN  -> the object tips one way, swings back past centre, and settles.
   Scroll UP    -> the same thing, mirrored (the other way round).
   Use it on anything:   <svg data-rocking> ... </svg>     <img data-rocking="1.5">
   The number is the strength (1 = normal, 0.5 = half, 2 = double).
   Optional: data-rocking-origin="50% 85%" sets the pivot point (default 50% 60%).
   Nothing moves for visitors who have "reduce motion" switched on. See ROCKING.md. */
(function () {
  if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  var st = [], io = null;
  if ("IntersectionObserver" in window) {
    io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { st.forEach(function (s) { if (s.el === e.target) s.vis = e.isIntersecting; }); });
    });
  }
  function register(el) {   // also used for objects added to the page later: window.PNPRocking.add(element)
    if (el.__rocking) return; el.__rocking = true;
    el.style.transformOrigin = el.getAttribute("data-rocking-origin") || "50% 60%";
    el.style.willChange = "transform";
    st.push({ el: el, k: parseFloat(el.getAttribute("data-rocking")) || 1, a: 0, w: 0, vis: true });
    if (io) io.observe(el);
  }
  [].slice.call(document.querySelectorAll("[data-rocking]")).forEach(register);
  // Icons like these rock on their own, wherever they appear (including ones added to the page later).
  var AUTO = ".cf-quick svg, .vg-ico svg, .strip svg, .perks svg, .kind svg, .hdr-link svg, .ico-rock";
  function autoAll(root) { [].slice.call((root.querySelectorAll ? root : document).querySelectorAll(AUTO)).forEach(function (e) { if (!e.hasAttribute("data-rocking")) { e.setAttribute("data-rocking", "1"); register(e); } }); }
  autoAll(document);
  if ("MutationObserver" in window) new MutationObserver(function (ms) { ms.forEach(function (m) { [].forEach.call(m.addedNodes, function (n) { if (n.nodeType === 1) { if (n.matches && n.matches(AUTO)) { n.setAttribute("data-rocking", "1"); register(n); } autoAll(n); } }); }); }).observe(document.body, { childList: true, subtree: true });
  window.PNPRocking = { add: register };
  var last = window.pageYOffset, running = false, t0 = 0;
  var STIFF = 90, DAMP = 6, KICK = 1.6, MAX = 16;   // spring feel: lower DAMP = more wobble
  window.addEventListener("scroll", function () {
    var y = window.pageYOffset, dy = y - last; last = y;
    if (!dy) return;
    dy = Math.max(-120, Math.min(120, dy));
    st.forEach(function (s) { if (s.vis) s.w += -dy * KICK * s.k; });   // down = tips counter-clockwise first, up = clockwise first
    if (!running) { running = true; t0 = 0; requestAnimationFrame(tick); }
  }, { passive: true });
  function tick(t) {
    var dt = t0 ? Math.min(0.033, (t - t0) / 1000) : 0.016; t0 = t;
    var busy = false;
    st.forEach(function (s) {
      if (!s.vis && Math.abs(s.a) < 0.05) return;
      s.w += (-STIFF * s.a - DAMP * s.w) * dt;
      s.a += s.w * dt;
      var lim = MAX * s.k; if (s.a > lim) { s.a = lim; s.w = 0; } if (s.a < -lim) { s.a = -lim; s.w = 0; }
      if (Math.abs(s.a) < 0.04 && Math.abs(s.w) < 0.2) { s.a = 0; s.w = 0; s.el.style.transform = ""; }
      else { busy = true; s.el.style.transform = "rotate(" + s.a.toFixed(2) + "deg)"; }
    });
    if (busy) requestAnimationFrame(tick); else running = false;
  }
})();

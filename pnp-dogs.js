/* Paws n' Play named dog badges (reusable asset).
   A pink circle, the dog masked inside it, and a scroll parallax.

   Use anywhere:   <span class="pnp-dog" data-pnp-dog="orange"></span>
   Names:          orange (Orange Poodle), purple (Purple Poodle), green (Green Pup), yellow (Yellow Spotted Dog)
   Options (all optional, as data- attributes):
     data-size="142"       circle width and height in pixels (default per dog)
     data-bg="pink"        circle colour: pink (default) | white | purple
     data-parallax="1"     how strong the scroll movement is (0 turns it off, 1 is normal)
   From script:    PNPDogs.make("purple", { size: 120, bg: "white" })  returns the element */
(function () {
  var DOGS = {
    orange: { src: "pet-orange.png", alt: "Orange poodle illustration", size: 142, w: 107.8, x: 3.4, y: 32.9, dx: 15 },
    purple: { src: "pet-purple.png", alt: "Purple poodle illustration", size: 120, w: 94.9, x: 1.4, y: 41, dx: 15 },
    green: { src: "pet-green.png", alt: "Green pup illustration", size: 120, w: 104, x: 11, y: 31, dx: 0 },
    yellow: { src: "pet-yellow.png", alt: "Yellow spotted dog illustration", size: 120, w: 112, x: -2, y: 28, dx: 0 }
  };
  var BG = { pink: "#fbd5fc", white: "#ffffff", purple: "#7b68ee" };
  var css = ".pnp-dog{--d:142px;--py:0px;--pr:0deg;position:relative;display:inline-block;flex:none;width:var(--d);height:var(--d);border-radius:50%;overflow:hidden;background:#fbd5fc;isolation:isolate;transform:translateZ(0)}" +
    ".pnp-dog img{position:absolute;z-index:1;left:50%;top:50%;width:var(--w,75%);max-width:none;height:auto;transform:translate(calc(-50% + var(--ox,0%) + var(--dx,0px)),calc(-50% + var(--oy,0%) + var(--py))) rotate(var(--pr));will-change:transform;pointer-events:none;user-select:none;-webkit-user-drag:none}";
  var st = document.createElement("style"); st.textContent = css; document.head.appendChild(st);

  var live = [], running = false, reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  function target(e) {
    var vh = window.innerHeight || 800, r = e.el.getBoundingClientRect(), d = r.height || 1;
    var p = ((r.top + d / 2) - vh / 2) / (vh / 2 + d / 2);            // -1 (top of screen) .. 1 (bottom)
    return Math.max(-1, Math.min(1, p));
  }
  function frame() {
    var busy = false;
    live.forEach(function (e) {
      if (!e.on) return;
      var t = target(e);
      if (e.cur == null) e.cur = t;
      e.cur += (t - e.cur) * 0.35;                                    // glide toward the scroll position
      if (Math.abs(t - e.cur) > 0.002) busy = true; else e.cur = t;
      var d = e.el.getBoundingClientRect().height || 1;
      e.el.style.setProperty("--py", (-e.cur * d * 0.16 * e.k).toFixed(2) + "px");
      e.el.style.setProperty("--pr", (-e.cur * 4 * e.k).toFixed(2) + "deg");
    });
    if (busy) requestAnimationFrame(frame); else running = false;
  }
  function ask() { if (!running) { running = true; requestAnimationFrame(frame); } }
  var io = window.IntersectionObserver ? new IntersectionObserver(function (es) {
    es.forEach(function (x) { live.forEach(function (e) { if (e.el === x.target) e.on = x.isIntersecting; }); }); ask();
  }) : null;
  addEventListener("scroll", ask, { passive: true }); addEventListener("resize", ask); addEventListener("touchmove", ask, { passive: true }); addEventListener("orientationchange", ask);
  if (window.visualViewport) visualViewport.addEventListener("scroll", ask);

  function build(el, name, o) {
    var d = DOGS[name]; if (!d) return el;
    o = o || {};
    if (el.querySelector("img")) return el;
    var size = +o.size || +el.getAttribute("data-size") || d.size;
    var bg = o.bg || el.getAttribute("data-bg") || "pink";
    var k = o.parallax != null ? +o.parallax : (el.getAttribute("data-parallax") != null ? +el.getAttribute("data-parallax") : 1);
    el.classList.add("pnp-dog"); el.style.setProperty("--d", size + "px"); el.style.background = BG[bg] || bg;
    el.style.setProperty("--w", (d.w || 105) + "%"); el.style.setProperty("--ox", (d.x || 0) + "%"); el.style.setProperty("--dx", ((d.dx || 0) * size / d.size).toFixed(1) + "px"); el.style.setProperty("--oy", (d.y || 0) + "%");
    el.setAttribute("role", "img"); el.setAttribute("aria-label", d.alt);
    var im = new Image(); im.src = d.src; im.alt = ""; im.decoding = "async"; el.appendChild(im);
    if (!reduce && k > 0) { live.push({ el: el, k: k, on: !io }); if (io) io.observe(el); ask(); }
    return el;
  }
  function scan(root) { (root || document).querySelectorAll("[data-pnp-dog]").forEach(function (el) { build(el, el.getAttribute("data-pnp-dog")); }); }
  window.PNPDogs = { names: Object.keys(DOGS), scan: scan, make: function (name, o) { return build(document.createElement("span"), name, o); } };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", function () { scan(); }); else scan();
})();

/* Paws n' Play named headers (reusable page-top assets)

   Put one on any page, by name:
       <div data-pnp-header="HEADER002"></div>
       <script src="pnp-headers.js"></script>
   (and, for the original hero:  <script src="pnp-header001.js"></script>)

   HEADER001  the original "Now Open!" parallax hero with animated party poppers (archived, pnp-header001.js)
   HEADER002  six full-width banners, slides with ease-in/ease-out, a floating sticker on each (this file)

   HOW TO CHANGE A BANNER: edit the SLIDES list just below. For each banner:
     img      the background picture (file name or full web address). Leave "" for the pink/purple placeholder.
     title    the big words on the banner. Leave "" for none.
     sub      a small line under the title. Leave "" for none.
     link     a page to open when the banner is clicked. Leave "" for none.
     sticker  the floating overlay: "bone", "paw", "ball", "heart" or your own picture file (a PNG with a see-through background works best).
     pos      which side the sticker sits on: "right" or "left" (the words go on the other side).
     size     how big the sticker is, 1 is normal, 1.3 is bigger.
     turn     how many degrees it is tilted.
     bg       placeholder colour: "pink", "purple", "light" or "deep". Only shows when there is no img.
*/
(function () {
  var SLIDES = [
    { title: "Banner 1", sub: "", img: "", link: "", sticker: "bone",  pos: "right", size: 1,    turn: -10, bg: "pink" },
    { title: "Banner 2", sub: "", img: "", link: "", sticker: "paw",   pos: "left",  size: 1,    turn: 8,   bg: "purple" },
    { title: "Banner 3", sub: "", img: "", link: "", sticker: "ball",  pos: "right", size: 0.9,  turn: 0,   bg: "light" },
    { title: "Banner 4", sub: "", img: "", link: "", sticker: "heart", pos: "left",  size: 0.9,  turn: -8,  bg: "deep" },
    { title: "Banner 5", sub: "", img: "", link: "", sticker: "bone",  pos: "left",  size: 1,    turn: 12,  bg: "pink" },
    { title: "Banner 6", sub: "", img: "", link: "", sticker: "paw",   pos: "right", size: 1,    turn: -6,  bg: "purple" }
  ];
  var H1_TEXT = "Paws n' Play, Vancouver's dog café and play space";   // the page's main heading (screen readers and search engines only)
  var SECONDS = 6.5;      // how long each banner stays before the next one slides in
  var SLIDE_MS = 950;     // how long the slide takes
  var FLOW = 1;           // 1 = banners glide from left to right.  -1 = the usual right to left.
  var EASE = "cubic-bezier(0.65, 0, 0.35, 1)";   // gentle start, gentle landing

  /* ---------- the name registry ---------- */
  var reg = {};
  function addCss(id, text) {
    if (document.getElementById("pnp-hcss-" + id)) return;
    var st = document.createElement("style"); st.id = "pnp-hcss-" + id; st.textContent = text; document.head.appendChild(st);
  }
  function fill(host, name) {
    var def = reg[String(name).toUpperCase()];
    if (!def) return false;
    host.setAttribute("data-header", String(name).toUpperCase());
    host.classList.add("pnp-header"); host.style.minHeight = "";
    if (def.css) addCss(String(name).toUpperCase(), def.css);
    if (def.html) host.innerHTML = def.html; else if (def.build) def.build(host);
    host.setAttribute("data-mounted", "1");
    return true;
  }
  function mount() {
    var hosts = document.querySelectorAll("[data-pnp-header]:not([data-mounted])");
    for (var i = 0; i < hosts.length; i++) fill(hosts[i], hosts[i].getAttribute("data-pnp-header"));
  }
  window.PNPHeaders = {
    register: function (name, def) { reg[String(name).toUpperCase()] = def; if (document.readyState !== "loading") mount(); },
    make: function (name) { var d = document.createElement("div"); d.setAttribute("data-pnp-header", name); fill(d, name); return d; },
    mount: mount,
    list: function () { return Object.keys(reg); }
  };
  (window.__pnpHeaderQueue || []).forEach(function (q) { reg[q[0]] = q[1]; });

  /* ---------- built-in stickers (flat, on-brand, with a sticker edge) ---------- */
  var P = { deep: "#5b47cf", purple: "#7b68ee", pink: "#fad4fc", white: "#ffffff" };
  function art(vb, items, fill, extra) {
    var svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="' + vb + '"><g fill="' + P.deep + '" stroke="' + P.deep + '" stroke-width="14" stroke-linejoin="round">' + items +
      '</g><g fill="' + fill + '">' + items + '</g>' + (extra || "") + "</svg>";
    return "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
  }
  var BONE = '<rect x="50" y="42" width="140" height="36" rx="16"/><circle cx="52" cy="40" r="26"/><circle cx="52" cy="80" r="26"/><circle cx="188" cy="40" r="26"/><circle cx="188" cy="80" r="26"/>';
  var PAW = '<ellipse cx="100" cy="130" rx="54" ry="42"/><ellipse cx="38" cy="86" rx="17" ry="24" transform="rotate(-22 38 86)"/><ellipse cx="78" cy="48" rx="18" ry="26" transform="rotate(-7 78 48)"/><ellipse cx="122" cy="48" rx="18" ry="26" transform="rotate(7 122 48)"/><ellipse cx="162" cy="86" rx="17" ry="24" transform="rotate(22 162 86)"/>';
  var HEART = '<path d="M100 176 C18 122 8 72 44 48 C72 32 95 48 100 68 C105 48 128 32 156 48 C192 72 182 122 100 176 Z"/>';
  var STICKERS = {
    bone: art("0 0 240 120", BONE, P.white),
    paw: art("0 0 200 190", PAW, P.purple),
    heart: art("0 0 200 190", HEART, P.pink),
    ball: art("0 0 200 200", '<circle cx="100" cy="100" r="84"/>', P.pink,
      '<path d="M34 52 Q78 100 34 148 M166 52 Q122 100 166 148" fill="none" stroke="' + P.deep + '" stroke-width="9" stroke-linecap="round"/>')
  };
  var BG = {
    pink:   { bg: "#fad4fc" },
    purple: { bg: "#7b68ee" },
    light:  { bg: "#fdeefe" },
    deep:   { bg: "#5b47cf" }
  };

  /* ---------- HEADER002 look ---------- */
  var CSS = [
    ".pnp-h2{--pink:#fad4fc;--purple:#7b68ee;--deep:#5b47cf;--blue:#3414fd;position:relative;width:100%;height:50vh;min-height:300px;overflow:hidden;background:var(--pink);font-family:'League Spartan',sans-serif;touch-action:pan-y;-webkit-user-select:none;user-select:none}",
    ".pnp-h2 *{box-sizing:border-box}",
    ".pnp-h2-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}",
    ".pnp-h2-slide{position:absolute;inset:0;visibility:hidden;overflow:hidden}",
    ".pnp-h2-slide.is-on{visibility:visible}",
    ".pnp-h2-bg{position:absolute;inset:0;background-size:cover;background-position:center;background-repeat:no-repeat}",
    ".pnp-h2-slide.is-on .pnp-h2-bg{animation:pnp-h2-zoom 9s ease-out both}",
    "@keyframes pnp-h2-zoom{from{transform:scale(1.07)}to{transform:scale(1)}}",
    ".pnp-h2-slide.ph .pnp-h2-bg::after{content:'';position:absolute;inset:12px;border:3px dashed rgba(255,255,255,.55);border-radius:28px}",
    ".pnp-h2-slide.ph.on-light .pnp-h2-bg::after,.pnp-h2-slide.ph.on-pink .pnp-h2-bg::after{border-color:rgba(91,71,207,.35)}",
    ".pnp-h2-link{position:absolute;inset:0;z-index:2}",
    ".pnp-h2-copy{position:absolute;z-index:3;top:50%;transform:translateY(-50%);width:min(46%,640px);display:grid;gap:12px;pointer-events:none}",
    ".pnp-h2-copy.at-left{left:clamp(64px,9vw,150px);text-align:left;justify-items:start}",
    ".pnp-h2-copy.at-right{right:clamp(64px,9vw,150px);text-align:right;justify-items:end}",
    ".pnp-h2-title{margin:0;font-weight:900;font-size:clamp(30px,3.5vw,58px);line-height:1.05;color:#fff;text-shadow:-3px -3px 0 var(--blue),3px -3px 0 var(--blue),-3px 3px 0 var(--blue),3px 3px 0 var(--blue)}",
    ".pnp-h2-sub{margin:0;font-family:'Josefin Sans',sans-serif;font-weight:700;font-size:clamp(14px,1.4vw,22px);color:var(--deep);background:#fff;border-radius:999px;padding:6px 16px}",
    ".pnp-h2-sticker{--py:0px;position:absolute;z-index:4;bottom:11%;height:calc(58% * var(--sz,1));pointer-events:none;transform:translate3d(0,var(--py),0);will-change:transform}",
    ".pnp-h2-sticker.at-right{right:clamp(70px,9vw,160px)}",
    ".pnp-h2-sticker.at-left{left:clamp(70px,9vw,160px)}",
    ".pnp-h2-sticker img{display:block;height:100%;width:auto;max-width:none;transform:rotate(var(--turn,0deg));filter:drop-shadow(4px 0 0 #fff) drop-shadow(-4px 0 0 #fff) drop-shadow(0 4px 0 #fff) drop-shadow(0 -4px 0 #fff);-webkit-user-drag:none}",
    /* arrows */
    ".pnp-h2-arrow{position:absolute;z-index:6;top:50%;margin-top:-26px;width:52px;height:52px;border-radius:50%;border:3px solid #fff;background:var(--pink);color:var(--deep);cursor:pointer;display:grid;place-items:center;padding:0;box-shadow:none;transition:transform .25s cubic-bezier(.34,1.56,.64,1),background .2s,color .2s}",
    ".pnp-h2-arrow svg{width:22px;height:22px;fill:none;stroke:currentColor;stroke-width:3.4;stroke-linecap:round;stroke-linejoin:round;transition:transform .25s}",
    ".pnp-h2-arrow.l{left:clamp(10px,2vw,28px)}.pnp-h2-arrow.r{right:clamp(10px,2vw,28px)}",
    ".pnp-h2-arrow:hover{transform:scale(1.1);background:#fff}",
    ".pnp-h2-arrow.l:hover svg{transform:translateX(-2px)}.pnp-h2-arrow.r:hover svg{transform:translateX(2px)}",
    ".pnp-h2-arrow:active{transform:scale(.96)}",
    ".pnp-h2-arrow:focus-visible,.pnp-h2-dot:focus-visible,.pnp-h2-pause:focus-visible{outline:3px solid var(--blue);outline-offset:3px}",
    /* dots + pause */
    ".pnp-h2-bar{position:absolute;z-index:6;left:50%;bottom:16px;transform:translateX(-50%);display:flex;align-items:center;gap:8px;background:rgba(255,255,255,.92);border-radius:999px;padding:9px 14px}",
    ".pnp-h2-dot{position:relative;width:11px;height:11px;border-radius:999px;border:0;padding:0;background:rgba(91,71,207,.3);cursor:pointer;overflow:hidden;box-shadow:none;transition:width .45s cubic-bezier(.65,0,.35,1),background .25s}",
    ".pnp-h2-dot:hover{background:rgba(91,71,207,.55)}",
    ".pnp-h2-dot.is-on{width:46px;background:rgba(91,71,207,.25)}",
    ".pnp-h2-dot i{position:absolute;inset:0;background:var(--deep);border-radius:inherit;transform:scaleX(0);transform-origin:left}",
    ".pnp-h2-dot.is-on i{animation:pnp-h2-fill var(--dur,6.5s) linear forwards}",
    ".pnp-h2.paused .pnp-h2-dot.is-on i{animation-play-state:paused}",
    ".pnp-h2.still .pnp-h2-dot.is-on i{animation:none;transform:scaleX(1)}",
    "@keyframes pnp-h2-fill{to{transform:scaleX(1)}}",
    ".pnp-h2-pause{width:26px;height:26px;margin-left:6px;border-radius:50%;border:0;background:var(--deep);color:#fff;cursor:pointer;display:grid;place-items:center;padding:0;box-shadow:none;transition:transform .2s}",
    ".pnp-h2-pause:hover{transform:scale(1.12)}",
    ".pnp-h2-pause svg{width:12px;height:12px;fill:#fff}",
    ".pnp-h2-pause .pl{display:none}.pnp-h2.paused .pnp-h2-pause .pl{display:block}.pnp-h2.paused .pnp-h2-pause .pa{display:none}",
    "@media (max-width:768px){",
    " .pnp-h2{height:max(26vh,190px);min-height:190px}",
    " .pnp-h2-copy{width:42%;top:44%}",
    " .pnp-h2-copy.at-left{left:56px}.pnp-h2-copy.at-right{right:56px}",
    " .pnp-h2-title{font-size:1.3rem;text-shadow:-2px -2px 0 var(--blue),2px -2px 0 var(--blue),-2px 2px 0 var(--blue),2px 2px 0 var(--blue)}",
    " .pnp-h2-sub{font-size:.8rem;padding:4px 10px}",
    " .pnp-h2-sticker{bottom:26%;height:calc(36% * var(--sz,1))}",
    " .pnp-h2-sticker.at-right{right:50px}.pnp-h2-sticker.at-left{left:50px}",
    " .pnp-h2-sticker img{filter:drop-shadow(3px 0 0 #fff) drop-shadow(-3px 0 0 #fff) drop-shadow(0 3px 0 #fff) drop-shadow(0 -3px 0 #fff)}",
    " .pnp-h2-arrow{width:38px;height:38px;margin-top:-19px;border-width:2px}.pnp-h2-arrow svg{width:17px;height:17px}",
    " .pnp-h2-arrow.l{left:8px}.pnp-h2-arrow.r{right:8px}",
    " .pnp-h2-bar{bottom:8px;padding:6px 10px;gap:6px}.pnp-h2-dot.is-on{width:34px}",
    "}",
    "@media (prefers-reduced-motion:reduce){.pnp-h2-slide.is-on .pnp-h2-bg{animation:none}.pnp-h2-dot{transition:none}}"
  ].join("\n");

  function el(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
  var CHEV_L = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>';
  var CHEV_R = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg>';

  function build(host) {
    var reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
    var root = el("div", "pnp-h2" + (reduce ? " paused still" : ""));
    root.setAttribute("role", "region"); root.setAttribute("aria-roledescription", "carousel"); root.setAttribute("aria-label", "Featured banners");
    root.style.setProperty("--dur", SECONDS + "s");
    root.appendChild(el("h1", "pnp-h2-sr", H1_TEXT.replace(/</g, "&lt;")));

    var slides = [], dots = [], cur = 0, busy = false, paused = reduce, hover = false, offscreen = false;

    SLIDES.forEach(function (s, i) {
      var sl = el("div", "pnp-h2-slide" + (s.img ? "" : " ph on-" + (s.bg === "purple" || s.bg === "deep" ? "dark" : s.bg === "light" ? "light" : "pink")));
      sl.setAttribute("role", "group"); sl.setAttribute("aria-roledescription", "slide"); sl.setAttribute("aria-label", (i + 1) + " of " + SLIDES.length);
      var bg = el("div", "pnp-h2-bg");
      if (s.img) bg.style.backgroundImage = 'url("' + String(s.img).replace(/"/g, "%22") + '")'; else bg.style.backgroundColor = (BG[s.bg] || BG.pink).bg;
      sl.appendChild(bg);
      var right = s.pos !== "left";
      if (s.title || s.sub) {
        var cp = el("div", "pnp-h2-copy " + (right ? "at-left" : "at-right"));
        if (s.title) { var t = el("p", "pnp-h2-title"); t.textContent = s.title; cp.appendChild(t); }
        if (s.sub) { var u = el("p", "pnp-h2-sub"); u.textContent = s.sub; cp.appendChild(u); }
        sl.appendChild(cp);
      }
      if (s.link) { var a = el("a", "pnp-h2-link"); a.href = s.link; a.setAttribute("aria-label", s.title || "Open banner " + (i + 1)); sl.appendChild(a); }
      if (s.sticker) {
        var st = el("div", "pnp-h2-sticker " + (right ? "at-right" : "at-left")), im = el("img");
        im.src = STICKERS[s.sticker] || s.sticker; im.alt = ""; im.draggable = false;
        st.style.setProperty("--sz", s.size || 1); im.style.setProperty("--turn", (s.turn || 0) + "deg");
        st.appendChild(im); sl.appendChild(st);
      }
      root.appendChild(sl); slides.push(sl);
    });

    function arrow(side) {
      var b = el("button", "pnp-h2-arrow " + side, side === "l" ? CHEV_L : CHEV_R); b.type = "button";
      var enters = side === "l" ? 1 : -1;   // 1: the banner arrives from the left
      b.setAttribute("aria-label", enters === FLOW ? "Next banner" : "Previous banner");
      b.onclick = function () { step(enters === FLOW ? 1 : -1, true); };
      root.appendChild(b);
    }
    arrow("l"); arrow("r");

    var bar = el("div", "pnp-h2-bar");
    SLIDES.forEach(function (s, i) {
      var d = el("button", "pnp-h2-dot", "<i></i>"); d.type = "button"; d.setAttribute("aria-label", "Show banner " + (i + 1) + (s.title ? ": " + s.title : ""));
      d.onclick = function () { go(i, i > cur ? FLOW : -FLOW, true); };
      bar.appendChild(d); dots.push(d);
    });
    var pb = el("button", "pnp-h2-pause", '<svg class="pa" viewBox="0 0 12 12" aria-hidden="true"><rect x="1.5" y="1" width="3" height="10" rx="1"/><rect x="7.5" y="1" width="3" height="10" rx="1"/></svg><svg class="pl" viewBox="0 0 12 12" aria-hidden="true"><path d="M2.5 1l8 5-8 5z"/></svg>');
    pb.type = "button"; pb.setAttribute("aria-label", "Pause banner rotation");
    pb.onclick = function () { paused = !paused; sync(); pb.setAttribute("aria-label", paused ? "Play banner rotation" : "Pause banner rotation"); };
    bar.appendChild(pb); root.appendChild(bar);

    /* what is playing right now: the filling bar on the active dot drives the timing */
    function sync() {
      root.classList.toggle("paused", paused || hover || offscreen);
    }
    function mark() {
      slides.forEach(function (sl, i) { sl.classList.toggle("is-on", i === cur); });
      dots.forEach(function (d, i) {
        var on = i === cur; d.classList.toggle("is-on", on);
        if (on) d.setAttribute("aria-current", "true"); else d.removeAttribute("aria-current");
        var fillEl = d.firstChild; fillEl.style.animation = "none"; void fillEl.offsetWidth; fillEl.style.animation = "";
      });
      root.setAttribute("aria-live", paused ? "polite" : "off");
    }
    dots.forEach(function (d) { d.firstChild.addEventListener("animationend", function () { if (!reduce) step(1, false); }); });

    function step(n, byUser) {
      var next = (cur + n + slides.length) % slides.length;
      go(next, n > 0 ? FLOW : -FLOW, byUser);
    }

    function go(next, dir, byUser) {
      if (busy || next === cur) return;
      if (byUser && !paused) { /* a click restarts the timer on the new banner */ }
      var from = slides[cur], to = slides[next];
      if (reduce || !from.animate) { cur = next; mark(); return; }
      busy = true;
      var opts = { duration: SLIDE_MS, easing: EASE, fill: "both" };
      to.classList.add("is-on"); to.style.zIndex = 2; from.style.zIndex = 1;
      var anims = [
        from.animate([{ transform: "translateX(0)" }, { transform: "translateX(" + (dir * 100) + "%)" }], opts),
        to.animate([{ transform: "translateX(" + (-dir * 100) + "%)" }, { transform: "translateX(0)" }], opts)
      ];
      /* stickers travel a little faster than their banner, then settle with a small bounce */
      var fi = from.querySelector(".pnp-h2-sticker img"), ti = to.querySelector(".pnp-h2-sticker img");
      if (fi) anims.push(fi.animate([{ translate: "0 0" }, { translate: (dir * 28) + "% 0" }], opts));
      if (ti) {
        anims.push(ti.animate([{ translate: (-dir * 28) + "% 0" }, { translate: "0 0" }], opts));
        setTimeout(function () { ti.animate([{ scale: 1 }, { scale: 1.1 }, { scale: 1 }], { duration: 520, easing: "cubic-bezier(.34,1.56,.64,1)" }); }, SLIDE_MS - 140);
      }
      cur = next; mark();
      Promise.all(anims.map(function (a) { return a.finished; })).catch(function () {}).then(function () {
        anims.forEach(function (a) { try { a.cancel(); } catch (e) {} });
        slides.forEach(function (sl, i) { sl.style.zIndex = ""; if (i !== cur) sl.classList.remove("is-on"); });
        busy = false;
      });
    }

    /* keyboard, hover, focus, swipe */
    root.addEventListener("keydown", function (e) {
      if (e.key === "ArrowLeft") { e.preventDefault(); step(FLOW === 1 ? 1 : -1, true); }
      if (e.key === "ArrowRight") { e.preventDefault(); step(FLOW === 1 ? -1 : 1, true); }
    });
    root.addEventListener("mouseenter", function () { hover = true; sync(); });
    root.addEventListener("mouseleave", function () { hover = false; sync(); });
    root.addEventListener("focusin", function () { hover = true; sync(); });
    root.addEventListener("focusout", function () { hover = false; sync(); });
    var x0 = null;
    root.addEventListener("pointerdown", function (e) { if (e.target.closest("button")) return; x0 = e.clientX; });
    root.addEventListener("pointerup", function (e) {
      if (x0 == null) return; var dx = e.clientX - x0; x0 = null;
      if (Math.abs(dx) > 50) go((cur + (dx > 0 ? 1 : -1) * FLOW + slides.length) % slides.length, dx > 0 ? 1 : -1, true);
    });
    root.addEventListener("pointercancel", function () { x0 = null; });

    host.appendChild(root); mark(); sync();

    /* only run the timer while it is on screen and the tab is open */
    if ("IntersectionObserver" in window) new IntersectionObserver(function (en) { offscreen = !en[0].isIntersecting; sync(); }, { threshold: 0.25 }).observe(root);
    document.addEventListener("visibilitychange", function () { offscreen = document.hidden; sync(); });

    /* floating stickers: slide up or down by at most 10% of the banner while the page scrolls, easing to where they should be */
    if (!reduce) {
      var stickers = root.querySelectorAll(".pnp-h2-sticker"), now = 0, goal = 0, ticking = false;
      var aim = function () {
        var r = root.getBoundingClientRect(), vh = window.innerHeight || 800;
        var p = ((r.top + r.height / 2) - vh / 2) / (vh / 2 + r.height / 2);
        goal = Math.max(-1, Math.min(1, p)) * 0.10 * r.height;
        if (!ticking) { ticking = true; requestAnimationFrame(tick); }
      };
      var tick = function () {
        now += (goal - now) * 0.14;
        if (Math.abs(goal - now) < 0.1) now = goal;
        for (var i = 0; i < stickers.length; i++) stickers[i].style.setProperty("--py", now.toFixed(2) + "px");
        if (now !== goal) requestAnimationFrame(tick); else ticking = false;
      };
      window.addEventListener("scroll", aim, { passive: true }); window.addEventListener("resize", aim); aim();
    }
  }

  reg["HEADER002"] = { css: CSS, build: build };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", mount); else mount();
})();

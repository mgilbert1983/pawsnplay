/* Paws n' Play named headers (reusable page-top assets)

   Put one on any page, by name:
       <div data-pnp-header="HEADER002"></div>
       <script src="pnp-headers.js"></script>
   (and, for the original hero:  <script src="pnp-header001.js"></script>)

   HEADER001  the original "Now Open!" parallax hero with animated party poppers (archived, pnp-header001.js)
   HEADER002  six full-width banners that never stop gliding, a floating sticker on each (this file)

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
  var HOLD_SECONDS = 1.5; // how long each banner rests, so it can be read, before the next one glides in
  var SLIDE_MS = 850;     // how long the slide takes (quick)
  var FLOW = 1;           // 1 = banners glide from left to right.  -1 = the usual right to left.
  var EASE = "cubic-bezier(0.7, 0, 0.3, 1)";   // quick ease-in, quick ease-out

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
    ".pnp-h2-sticker img{display:block;height:100%;width:auto;max-width:none;transform:rotate(var(--turn,0deg));filter:drop-shadow(4px 0 0 #fff) drop-shadow(-4px 0 0 #fff) drop-shadow(0 4px 0 #fff) drop-shadow(0 -4px 0 #fff) drop-shadow(0 5px 6px rgba(40,20,90,.24));-webkit-user-drag:none}",
    /* arrows: two flat chevrons, no circle, no outline */
    ".pnp-h2-arrow{position:absolute;z-index:6;top:0;bottom:0;width:clamp(44px,6vw,84px);border:0;background:none;padding:0;margin:0;color:#fff;cursor:pointer;display:grid;place-items:center;box-shadow:none;-webkit-tap-highlight-color:transparent}",
    ".pnp-h2-arrow svg{width:14px;height:34px;fill:none;stroke:currentColor;stroke-width:3;stroke-linecap:round;stroke-linejoin:round;opacity:.85;filter:drop-shadow(0 1px 3px rgba(52,20,253,.4));transition:opacity .25s,transform .35s cubic-bezier(.7,0,.3,1)}",
    ".pnp-h2-arrow.l{left:0}.pnp-h2-arrow.r{right:0}",
    ".pnp-h2-arrow:hover svg{opacity:1}",
    ".pnp-h2-arrow.l:hover svg{transform:translateX(-4px)}.pnp-h2-arrow.r:hover svg{transform:translateX(4px)}",
    ".pnp-h2-arrow:focus-visible{outline:2px solid #fff;outline-offset:-6px}",
    "@media (max-width:768px){",
    " .pnp-h2{height:max(19vh,138px);min-height:138px}",
    " .pnp-h2-copy{width:44%;top:50%}",
    " .pnp-h2-copy.at-left{left:34px}.pnp-h2-copy.at-right{right:34px}",
    " .pnp-h2-title{font-size:1.15rem;text-shadow:-2px -2px 0 var(--blue),2px -2px 0 var(--blue),-2px 2px 0 var(--blue),2px 2px 0 var(--blue)}",
    " .pnp-h2-sub{font-size:.72rem;padding:3px 9px}",
    " .pnp-h2-sticker{bottom:16%;height:calc(54% * var(--sz,1))}",
    " .pnp-h2-sticker.at-right{right:34px}.pnp-h2-sticker.at-left{left:34px}",
    " .pnp-h2-sticker img{filter:drop-shadow(3px 0 0 #fff) drop-shadow(-3px 0 0 #fff) drop-shadow(0 3px 0 #fff) drop-shadow(0 -3px 0 #fff) drop-shadow(0 3px 4px rgba(40,20,90,.24))}",
    " .pnp-h2-arrow{width:34px}.pnp-h2-arrow svg{width:11px;height:26px}",
    " .pnp-h2-slide.ph .pnp-h2-bg::after{inset:8px;border-radius:18px}",
    "}",
    "@media (prefers-reduced-motion:reduce){.pnp-h2-slide.is-on .pnp-h2-bg{animation:none}}"
  ].join("\n");

  function el(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
  var CHEV_L = '<svg viewBox="0 0 14 34" aria-hidden="true"><path d="M11 3L3 17l8 14"/></svg>';
  var CHEV_R = '<svg viewBox="0 0 14 34" aria-hidden="true"><path d="M3 3l8 14-8 14"/></svg>';

  function build(host) {
    var reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
    var root = el("div", "pnp-h2");
    root.setAttribute("role", "region"); root.setAttribute("aria-roledescription", "carousel"); root.setAttribute("aria-label", "Featured banners");
        root.appendChild(el("h1", "pnp-h2-sr", H1_TEXT.replace(/</g, "&lt;")));

    var slides = [], cur = 0, busy = false, offscreen = false, timer = null;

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

    /* the carousel never stops: rest, glide, rest, glide. It only waits while it is off screen or the tab is hidden. */
    function schedule() {
      clearTimeout(timer);
      if (reduce || offscreen) return;
      timer = setTimeout(function () { if (busy) schedule(); else step(1, false); }, HOLD_SECONDS * 1000);
    }
    function mark() {
      slides.forEach(function (sl, i) { sl.classList.toggle("is-on", i === cur); });
    }

    function step(n, byUser) {
      var next = (cur + n + slides.length) % slides.length;
      go(next, n > 0 ? FLOW : -FLOW, byUser);
    }

    function go(next, dir, byUser) {
      if (busy || next === cur) return;
      clearTimeout(timer);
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
        busy = false; schedule();
      });
    }

    /* keyboard, hover, focus, swipe */
    root.addEventListener("keydown", function (e) {
      if (e.key === "ArrowLeft") { e.preventDefault(); step(FLOW === 1 ? 1 : -1, true); }
      if (e.key === "ArrowRight") { e.preventDefault(); step(FLOW === 1 ? -1 : 1, true); }
    });
    var x0 = null;
    root.addEventListener("pointerdown", function (e) { if (e.target.closest("button")) return; x0 = e.clientX; });
    root.addEventListener("pointerup", function (e) {
      if (x0 == null) return; var dx = e.clientX - x0; x0 = null;
      if (Math.abs(dx) > 50) go((cur + (dx > 0 ? 1 : -1) * FLOW + slides.length) % slides.length, dx > 0 ? 1 : -1, true);
    });
    root.addEventListener("pointercancel", function () { x0 = null; });

    host.appendChild(root); mark(); schedule();

    /* only run the timer while it is on screen and the tab is open */
    if ("IntersectionObserver" in window) new IntersectionObserver(function (en) { offscreen = !en[0].isIntersecting; if (offscreen) clearTimeout(timer); else if (!busy) schedule(); }, { threshold: 0.25 }).observe(root);
    document.addEventListener("visibilitychange", function () { offscreen = document.hidden; if (offscreen) clearTimeout(timer); else if (!busy) schedule(); });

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

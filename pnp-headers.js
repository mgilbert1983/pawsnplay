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
     sticker  the floating overlay: "bone", "paw", "ball", "heart", "clipboard", "bag", "tickets" (the two coffee tickets) or your own picture file (a PNG with a see-through background works best).
     pos      which side the sticker sits on: "right" or "left" (the words go on the other side).
     size     how big the sticker is, 1 is normal, 1.3 is bigger.
     turn     how many degrees it is tilted.
     overlay  a see-through PNG the same size as the banner (2400 x 800) that floats above it with the scroll parallax. Use it instead of sticker when the artwork is already placed.
     copyLeft / copyWidth   move the title and subtitle, for example "40%" and "32%" (copyLeftM / copyWidthM are the same for phones).
     layout   "referral" builds the full coffee-referral design (headline, tickets, spinning asterisk, yellow dog) instead of title / sticker.
     bg       background colour when there is no img: "pink", "purple", "light", "deep" or "sky" (the blue of the coffee referral band).
     ink      title colour: "dark" or "light". Left out, it picks the one that reads on the background (white on a picture).
     frame    true shows a dashed "replace me" frame on a picture-less banner. Leave false on finished ads.
*/
(function () {
  var SLIDES = [
    { title: "Waiver first, play second", sub: "Upload yours before you visit", img: "banners/banner-waiver.jpg", overlay: "banners/waiver-overlay.png?v=2", link: "#waiver", sticker: "", pos: "right", copyWidth: "36%", copyWidthM: "34%", ink: "dark", size: 1, turn: 0, bg: "pink", frame: false },
    { layout: "referral", title: "", sub: "", img: "", link: "", sticker: "", pos: "right", size: 1, turn: 0, bg: "sky", frame: false },
    { title: "Someone order a Doggy bag?", sub: "", img: "banners/uber-eats-banner.jpg", overlay: "banners/uber-eats-overlay.png", link: "https://www.ubereats.com/ca/store/paws-n-play-cafe/Hl8URjguWICRoobuS9EDXg", sticker: "", pos: "right", copyLeft: "38%", copyWidth: "29%", copyLeftM: "36%", copyWidthM: "36%", size: 1, turn: 0, bg: "deep", frame: false },
    { title: "No booking needed", sub: "Walk in to the caf\u00e9 any time. Waiver first, please.", img: "banners/banner-play.jpg", overlay: "banners/walkin-overlay.png?v=3", link: "#cafe", sticker: "", pos: "right", copyLeft: "47%", copyWidth: "25%", copyLeftM: "47%", copyWidthM: "30%", ink: "dark", size: 1, turn: 0, bg: "purple", frame: false },
    { title: "No dog? No problem.", sub: "Buy dog treats, then pet and feed the pups in the play space.", img: "banners/banner-nodog.jpg", overlay: "banners/dropin-overlay.png", link: "#cafe", sticker: "", pos: "right", copyLeft: "49%", copyWidth: "26%", copyLeftM: "47%", copyWidthM: "32%", ink: "dark", size: 1, turn: 0, bg: "light", frame: false }
  ];
  var H1_TEXT = "Paws n' Play, Vancouver's dog café and play space";   // the page's main heading (screen readers and search engines only)
  var CYCLE_SECONDS = 3.6; // time for the strip to move on by one banner
  var CRAWL = 0.1;         // 0.1 = while a banner is in view the strip slows to a gentle drift (10% of normal speed) so it can be read; 0 would stop it dead
  var FLOW = 1;           // 1 = banners glide from left to right.  -1 = the usual right to left.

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
  var P = { deep: "#7b68ee", purple: "#7b68ee", pink: "#fad4fc", white: "#ffffff" };
  function art(vb, items, fill, extra) {
    var svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="' + vb + '"><g fill="' + P.deep + '" stroke="' + P.deep + '" stroke-width="14" stroke-linejoin="round">' + items +
      '</g><g fill="' + fill + '">' + items + '</g>' + (extra || "") + "</svg>";
    return "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
  }
  var BONE = '<rect x="50" y="42" width="140" height="36" rx="16"/><circle cx="52" cy="40" r="26"/><circle cx="52" cy="80" r="26"/><circle cx="188" cy="40" r="26"/><circle cx="188" cy="80" r="26"/>';
  var PAW = '<ellipse cx="100" cy="130" rx="54" ry="42"/><ellipse cx="38" cy="86" rx="17" ry="24" transform="rotate(-22 38 86)"/><ellipse cx="78" cy="48" rx="18" ry="26" transform="rotate(-7 78 48)"/><ellipse cx="122" cy="48" rx="18" ry="26" transform="rotate(7 122 48)"/><ellipse cx="162" cy="86" rx="17" ry="24" transform="rotate(22 162 86)"/>';
  var HEART = '<path d="M100 176 C18 122 8 72 44 48 C72 32 95 48 100 68 C105 48 128 32 156 48 C192 72 182 122 100 176 Z"/>';
  var CLIP = '<rect x="22" y="26" width="116" height="156" rx="16"/><rect x="52" y="8" width="56" height="38" rx="10"/>';
  var BAG = '<rect x="34" y="72" width="132" height="112" rx="14"/>';
  var PAWM = PAW;
  var STICKERS = {
    clipboard: art("0 0 160 200", CLIP, P.white,
      '<g fill="none" stroke="' + P.deep + '" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"><path d="M44 86h72M44 116h72M44 146h40"/></g><circle cx="100" cy="146" r="0"/><path d="M92 146l8 8 16-18" fill="none" stroke="' + P.purple + '" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/>'),
    bag: art("0 0 200 200", BAG, P.pink,
      '<path d="M72 74V54a28 28 0 0 1 56 0v20" fill="none" stroke="' + P.deep + '" stroke-width="12" stroke-linecap="round"/><g transform="translate(100 134) scale(.3) translate(-100 -90)" fill="' + P.deep + '">' + PAWM + "</g>"),
    bone: art("0 0 240 120", BONE, P.white),
    paw: art("0 0 200 190", PAW, P.purple),
    heart: art("0 0 200 190", HEART, P.pink),
    ball: art("0 0 200 200", '<circle cx="100" cy="100" r="84"/>', P.pink,
      '<path d="M34 52 Q78 100 34 148 M166 52 Q122 100 166 148" fill="none" stroke="' + P.deep + '" stroke-width="9" stroke-linecap="round"/>')
  };
  var TIX = '<div class="tk a"><span class="st" aria-hidden="true">No. 0001</span><span class="bd"><small>Admit one</small><strong>Buy a cup</strong><span>For being referred</span></span><span class="st" aria-hidden="true">No. 0001</span></div>' +
    '<div class="tk b"><span class="st" aria-hidden="true">No. 0002</span><span class="bd"><small>Admit one</small><strong>Free coffee</strong><span>For referring</span></span><span class="st" aria-hidden="true">No. 0002</span></div>';
  var HTML_STICKERS = { tickets: TIX };
  var BG = {
    pink:   { bg: "#fad4fc" },
    sky:    { bg: "#89d5e3" },
    purple: { bg: "#7b68ee" },
    light:  { bg: "#fcdffd" },
    deep:   { bg: "#7b68ee" }
  };

  /* ---------- HEADER002 look ---------- */
  var CSS = [
    ".pnp-h2{--pink:#fad4fc;--purple:#7b68ee;--deep:#7b68ee;--blue:#7b68ee;position:relative;width:100%;height:50vh;min-height:300px;overflow:hidden;background:var(--pink);font-family:'Montserrat',sans-serif;touch-action:pan-y;-webkit-user-select:none;user-select:none}",
    ".pnp-h2 *{box-sizing:border-box}",
    ".pnp-h2-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}",
    ".pnp-h2-slide{position:absolute;inset:0;overflow:hidden;will-change:transform}",
        ".pnp-h2-bg{position:absolute;inset:0;background-size:cover;background-position:center;background-repeat:no-repeat}",
    ".pnp-h2-slide.ph .pnp-h2-bg::after{content:'';position:absolute;inset:12px;border:3px dashed rgba(255,255,255,.55);border-radius:28px}",
    ".pnp-h2-slide.ph.on-light .pnp-h2-bg::after,.pnp-h2-slide.ph.on-pink .pnp-h2-bg::after{border-color:rgba(91,71,207,.35)}",
    /* coffee referral layout: same look as the old home page band, scaled to a banner */
    ".pnp-h2 .ref{--rink:#7b68ee;position:absolute;inset:0;display:flex;align-items:center;justify-content:center;gap:clamp(14px,2.2vw,32px);padding:0 clamp(64px,8.5vw,140px);color:var(--rink);text-align:left}",
    ".pnp-h2 .ref *{text-align:left}",
    ".pnp-h2 .ref-head{flex:1 1 0;min-width:0}",
    ".pnp-h2 .ref h2{margin:0 0 .15em;font-family:'Rammetto One',sans-serif;font-weight:400;font-size:clamp(20px,min(8cqh,2.9vw),42px);line-height:1.1;color:var(--rink)}",
    ".pnp-h2 .ref h2 span{display:block;white-space:nowrap}",
    ".pnp-h2 .ref h2 em{white-space:nowrap;position:relative;display:block;width:max-content;max-width:100%;margin-top:.04em;font-style:normal;transform:rotate(-2deg);transform-origin:left center;z-index:0}",
    ".pnp-h2 .ref h2 em::before{content:'';position:absolute;z-index:-1;left:-.1em;right:-.12em;bottom:.02em;height:46%;background:var(--pink);border-radius:4px}",
    ".pnp-h2 .ref-sub{margin:.7em 0 0;font-family:'Josefin Sans',sans-serif;font-weight:600;font-size:clamp(14px,4.3cqh,22px);line-height:1.35}",
    ".pnp-h2 .ref-fine{display:flex;align-items:flex-start;gap:6px;margin:.8em 0 0;font-family:'Josefin Sans',sans-serif;font-size:clamp(10px,2.8cqh,13.5px);line-height:1.3;opacity:.9}",
    ".pnp-h2 .ref-star{flex:0 0 auto;width:1.7em;height:1.7em;margin:.1em 0 0 -.1em;color:var(--rink);animation:pnp-ref-spin 4s linear infinite}",
    "@keyframes pnp-ref-spin{to{transform:rotate(360deg)}}",
    ".pnp-h2 .ref-slash{flex:0 0 34px;align-self:stretch;margin:14cqh 0;color:var(--rink)}",
    ".pnp-h2 .ref-slash svg{display:block;width:100%;height:100%;overflow:visible}",
    ".pnp-h2 .ref-tix{flex:0 0 auto;display:flex;align-items:center;justify-content:center}",
    ".pnp-h2 .ref-ticket{--r:max(7px,1.9cqh);position:relative;display:flex;align-items:stretch;flex:0 0 clamp(150px,44cqh,230px);min-width:0;color:var(--deep);animation:pnp-ref-float 4.5s ease-in-out infinite;transition:transform .25s ease;background:radial-gradient(circle at 0 0,transparent var(--r),var(--pink) calc(var(--r) + .5px)) 0 0/51% 51% no-repeat,radial-gradient(circle at 100% 0,transparent var(--r),var(--pink) calc(var(--r) + .5px)) 100% 0/51% 51% no-repeat,radial-gradient(circle at 0 100%,transparent var(--r),var(--pink) calc(var(--r) + .5px)) 0 100%/51% 51% no-repeat,radial-gradient(circle at 100% 100%,transparent var(--r),var(--pink) calc(var(--r) + .5px)) 100% 100%/51% 51% no-repeat}",
    ".pnp-h2 .ref-ticket.t1{transform:rotate(-3deg)}.pnp-h2 .ref-ticket.t2{transform:rotate(2.5deg);animation-delay:-2.2s}",
    "@keyframes pnp-ref-float{0%,100%{translate:0 0}50%{translate:0 -4px}}",
    ".pnp-h2 .ref .rt-stub{flex:0 0 clamp(20px,5.4cqh,28px);display:grid;place-items:center;writing-mode:vertical-rl;font-size:clamp(7px,1.9cqh,10px);font-weight:800;letter-spacing:.14em;text-transform:uppercase;white-space:nowrap;margin:8px 0}",
    ".pnp-h2 .ref .rt-stub:first-child{transform:rotate(180deg);border-right:1.5px solid rgba(91,71,207,.45)}.pnp-h2 .ref .rt-stub:last-child{border-left:1.5px solid rgba(91,71,207,.45)}",
    ".pnp-h2 .ref .rt-body{flex:1;min-width:0;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:8px 5px;line-height:1.1}",
    ".pnp-h2 .ref .rt-body,.pnp-h2 .ref .rt-body *{text-align:center}",
    ".pnp-h2 .ref .rt-body small{display:block;width:100%;padding-bottom:2px;border-bottom:1.5px solid rgba(91,71,207,.45);font-size:clamp(7px,2cqh,11px);font-weight:800;letter-spacing:.2em;text-transform:uppercase}",
    ".pnp-h2 .ref .rt-body strong{font-family:'Montserrat',sans-serif;font-size:clamp(14px,4.8cqh,24px);line-height:1;margin:4px 0 3px;white-space:nowrap;text-transform:uppercase}",
    ".pnp-h2 .ref .rt-body span{display:block;width:100%;padding-top:2px;border-top:1.5px solid rgba(91,71,207,.45);font-size:clamp(8px,2.4cqh,13px);font-weight:700;letter-spacing:.04em}",
    ".pnp-h2 .ref-arrow{flex:0 0 auto;z-index:2;margin:0 clamp(4px,1vw,12px);color:var(--rink);font-family:'Montserrat',sans-serif;font-size:clamp(22px,7cqh,40px);line-height:1;font-weight:900}",
    ".pnp-h2 .ref .pnp-dog{margin-left:clamp(0px,.6vw,10px)}",
    "@media (prefers-reduced-motion:reduce){.pnp-h2 .ref-star,.pnp-h2 .ref-ticket{animation:none}}",
    /* the coffee tickets, copied from the home page referral band */
    ".pnp-h2{container-type:size}",
    ".pnp-h2-sticker.html{height:auto;bottom:auto;top:calc(50% - 21cqh)}",
    ".pnp-h2-sticker .tix{display:flex;flex-direction:column;align-items:center;gap:4cqh;transform:rotate(var(--turn,0deg));filter:drop-shadow(0 5px 6px rgba(40,20,90,.24))}",
    ".tix .tk{--r:max(5px,1.8cqh);position:relative;display:flex;align-items:stretch;width:max(120px,58cqh);color:var(--deep);background:radial-gradient(circle at 0 0,transparent var(--r),var(--pink) calc(var(--r) + .5px)) 0 0/51% 51% no-repeat,radial-gradient(circle at 100% 0,transparent var(--r),var(--pink) calc(var(--r) + .5px)) 100% 0/51% 51% no-repeat,radial-gradient(circle at 0 100%,transparent var(--r),var(--pink) calc(var(--r) + .5px)) 0 100%/51% 51% no-repeat,radial-gradient(circle at 100% 100%,transparent var(--r),var(--pink) calc(var(--r) + .5px)) 100% 100%/51% 51% no-repeat}",
    ".tix .tk.a{transform:rotate(-3deg) translateX(-2cqh)}.tix .tk.b{transform:rotate(2.5deg) translateX(2cqh)}",
    ".tix .st{flex:0 0 5.4cqh;display:grid;place-items:center;writing-mode:vertical-rl;font-size:max(5px,1.5cqh);font-weight:800;letter-spacing:.14em;text-transform:uppercase;white-space:nowrap;margin:2cqh 0}",
    ".tix .st:first-child{transform:rotate(180deg);border-right:1.5px solid rgba(91,71,207,.45)}.tix .st:last-child{border-left:1.5px solid rgba(91,71,207,.45)}",
    ".tix .bd{flex:1;min-width:0;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:1.6cqh 1cqh;line-height:1.1;text-align:center}",
    ".tix .bd small{display:block;width:100%;padding-bottom:.5cqh;border-bottom:1.5px solid rgba(91,71,207,.45);font-size:max(5px,1.8cqh);font-weight:800;letter-spacing:.2em;text-transform:uppercase}",
    ".tix .bd strong{font-weight:900;font-size:max(11px,5.6cqh);line-height:1;margin:1cqh 0 .8cqh;white-space:nowrap;text-transform:uppercase}",
    ".tix .bd span{display:block;width:100%;padding-top:.5cqh;border-top:1.5px solid rgba(91,71,207,.45);font-size:max(6px,2.2cqh);font-weight:700;letter-spacing:.04em}",
    ".pnp-h2-link{position:absolute;inset:0;z-index:2}",
    ".pnp-h2-copy{position:absolute;z-index:3;top:50%;transform:translateY(-50%);width:min(46%,640px);display:grid;gap:12px;pointer-events:none}",
    ".pnp-h2-copy.at-left{left:clamp(64px,9vw,150px);text-align:left;justify-items:start}",
    ".pnp-h2-copy.at-right{right:clamp(64px,9vw,150px);text-align:right;justify-items:end}",
    ".pnp-h2-title{margin:0;font-family:'Rammetto One',sans-serif;font-weight:400;font-synthesis:none;font-size:clamp(22px,2.7vw,44px);line-height:1.15;color:var(--tc,#7b68ee)}",
    ".pnp-h2-sub{margin:0;font-family:'Josefin Sans',sans-serif;font-weight:700;font-size:clamp(14px,1.4vw,22px);color:var(--deep);background:#fff;border-radius:999px;padding:6px 16px}",
    ".pnp-h2-sticker{--py:0px;position:absolute;z-index:4;bottom:11%;height:calc(58% * var(--sz,1));pointer-events:none;transform:translate3d(0,var(--py),0);will-change:transform}",
    ".pnp-h2-copy.custom{left:var(--cl);right:auto;width:var(--cw);text-align:left;justify-items:start}",
    ".pnp-h2-sticker.ovl{inset:0;bottom:0;height:auto;width:auto}",
    ".pnp-h2-sticker.ovl .ov{position:absolute;inset:0;background-position:center;background-size:cover;background-repeat:no-repeat}",
    ".pnp-h2-sticker.at-right{right:clamp(70px,9vw,160px)}",
    ".pnp-h2-sticker.at-left{left:clamp(70px,9vw,160px)}",
    ".pnp-h2-sticker img{display:block;height:100%;width:auto;max-width:none;transform:rotate(var(--turn,0deg));filter:drop-shadow(4px 0 0 #fff) drop-shadow(-4px 0 0 #fff) drop-shadow(0 4px 0 #fff) drop-shadow(0 -4px 0 #fff) drop-shadow(0 5px 6px rgba(40,20,90,.24));-webkit-user-drag:none}",
    /* arrows: two flat chevrons, no circle, no outline */
    ".pnp-h2-arrow{position:absolute;z-index:6;top:0;bottom:0;width:clamp(44px,6vw,84px);border:0;background:none;padding:0;margin:0;color:#fff;cursor:pointer;display:grid;place-items:center;box-shadow:none;-webkit-tap-highlight-color:transparent}",
    ".pnp-h2-arrow svg{width:14px;height:34px;fill:none;stroke:currentColor;stroke-width:3;stroke-linecap:round;stroke-linejoin:round;opacity:.85;filter:drop-shadow(0 0 2px rgba(52,20,253,.7)) drop-shadow(0 1px 3px rgba(52,20,253,.35));transition:opacity .25s,transform .35s cubic-bezier(.7,0,.3,1)}",
    ".pnp-h2-arrow.l{left:0}.pnp-h2-arrow.r{right:0}",
    ".pnp-h2-arrow:hover svg{opacity:1}",
    ".pnp-h2-arrow.l:hover svg{transform:translateX(-4px)}.pnp-h2-arrow.r:hover svg{transform:translateX(4px)}",
    ".pnp-h2-arrow:focus-visible{outline:2px solid #fff;outline-offset:-6px}",
    "@media (max-width:1250px){",
    " .pnp-h2 .ref-slash{display:none}",
    " .pnp-h2 .ref{padding:0 clamp(52px,7vw,90px);gap:18px}",
    " .pnp-h2 .ref h2{font-size:clamp(24px,min(9.4cqh,3.4vw),50px)}",
    " .pnp-h2 .ref-ticket{flex-basis:clamp(130px,38cqh,190px)}",
    " .pnp-h2 .ref .rt-body strong{font-size:clamp(13px,4.3cqh,22px)}",
    "}",
    "@media (max-width:768px){",
    " .pnp-h2{height:max(19vh,138px);min-height:138px}",
    " .pnp-h2-copy{width:44%;top:50%}",
    " .pnp-h2-copy.at-left{left:34px}.pnp-h2-copy.at-right{right:34px}",
    " .pnp-h2-title{font-size:.95rem}",
    " .pnp-h2-sub{font-size:.72rem;padding:3px 9px}",
    " .pnp-h2-copy.custom .pnp-h2-sub{font-size:.62rem;padding:3px 8px;border-radius:12px;line-height:1.25}",
    " .pnp-h2-copy.custom{left:var(--clm,36%);width:var(--cwm,36%);top:50%}",
    " .pnp-h2-sticker{bottom:16%;height:calc(54% * var(--sz,1))}",
    " .pnp-h2-sticker.at-right{right:34px}.pnp-h2-sticker.at-left{left:34px}",
    " .pnp-h2-sticker img{filter:drop-shadow(3px 0 0 #fff) drop-shadow(-3px 0 0 #fff) drop-shadow(0 3px 0 #fff) drop-shadow(0 -3px 0 #fff) drop-shadow(0 3px 4px rgba(40,20,90,.24))}",
    " .pnp-h2 .ref{padding:0 38px;gap:10px}",
    " .pnp-h2 .ref h2{font-size:1.2rem}",
    " .pnp-h2 .ref .pnp-dog{--d:62px !important}",
    " .pnp-h2 .ref-sub{font-size:.72rem;margin-top:.5em}",
    " .pnp-h2 .ref-fine,.pnp-h2 .ref-slash,.pnp-h2 .ref-tix{display:none}",
    " .pnp-h2-arrow{width:34px}.pnp-h2-arrow svg{width:11px;height:26px}",
    " .pnp-h2-slide.ph .pnp-h2-bg::after{inset:8px;border-radius:18px}",
    "}",
    "@media (prefers-reduced-motion:reduce){}"
  ].join("\n");

  function el(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
  var CHEV_L = '<svg viewBox="0 0 14 34" aria-hidden="true"><path d="M11 3L3 17l8 14"/></svg>';
  var CHEV_R = '<svg viewBox="0 0 14 34" aria-hidden="true"><path d="M3 3l8 14-8 14"/></svg>';

  var REF_HTML = '<div class="ref-head"><h2><span>Name-drop a friend.</span> <em>Coffee\u2019s on us!</em></h2>' +
    '<p class="ref-sub">Buy a cup and say the member\u2019s name. They get a free coffee.</p>' +
    '<p class="ref-fine"><svg class="ref-star" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><g stroke="currentColor" stroke-width="3.2" stroke-linecap="round"><path d="M12 3v18"/><path d="M4.2 7.5l15.6 9"/><path d="M19.8 7.5l-15.6 9"/></g></svg><span>New guests only. One per new guest. The new guest buys a cup, and the member who sent them gets a free coffee on their next visit. Ask at the counter.</span></p></div>' +
    '<span class="ref-slash" aria-hidden="true"><svg viewBox="0 0 40 100" preserveAspectRatio="none"><line x1="2" y1="100" x2="38" y2="0" stroke="currentColor" stroke-width="2" vector-effect="non-scaling-stroke" stroke-linecap="round"/></svg></span>' +
    '<div class="ref-tix"><div class="ref-ticket t1"><span class="rt-stub" aria-hidden="true">No. 0001</span><span class="rt-body"><small>Admit one</small><strong>Buy a cup</strong><span>For being referred</span></span><span class="rt-stub" aria-hidden="true">No. 0001</span></div>' +
    '<span class="ref-arrow" aria-hidden="true">&rarr;</span>' +
    '<div class="ref-ticket t2"><span class="rt-stub" aria-hidden="true">No. 0002</span><span class="rt-body"><small>Admit one</small><strong>Free coffee</strong><span>For referring</span></span><span class="rt-stub" aria-hidden="true">No. 0002</span></div></div>' +
    '<span class="ref-dog" data-pnp-dog="yellow" data-size="96" data-bg="pink"></span>';

  function build(host) {
    var reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
    var root = el("div", "pnp-h2");
    root.setAttribute("role", "region"); root.setAttribute("aria-roledescription", "carousel"); root.setAttribute("aria-label", "Featured banners");
    root.appendChild(el("h1", "pnp-h2-sr", H1_TEXT.replace(/</g, "&lt;")));
    var N = SLIDES.length, slides = [];
    SLIDES.forEach(function (s) { [s.img, s.overlay].forEach(function (u) { if (u) { var im = new Image(); im.src = u; if (im.decode) im.decode().catch(function () {}); } }); });

    SLIDES.forEach(function (s, i) {
      var sl = el("div", "pnp-h2-slide" + (s.img || s.frame === false ? "" : " ph"));
      sl.style.setProperty("--tc", s.ink === "light" ? "#fff" : s.ink === "dark" ? "#7b68ee" : (s.img || s.bg === "purple" || s.bg === "deep") ? "#fff" : "#7b68ee");
      sl.setAttribute("role", "group"); sl.setAttribute("aria-roledescription", "slide"); sl.setAttribute("aria-label", (i + 1) + " of " + N);
      var bg = el("div", "pnp-h2-bg");
      if (s.img) bg.style.backgroundImage = 'url("' + String(s.img).replace(/"/g, "%22") + '")'; else bg.style.backgroundColor = (BG[s.bg] || BG.pink).bg;
      sl.appendChild(bg);
      var right = s.pos !== "left";
      if (s.title || s.sub) {
        var cp = el("div", "pnp-h2-copy " + (s.copyLeft ? "custom" : right ? "at-left" : "at-right"));
        if (s.copyLeft) { cp.style.setProperty("--cl", s.copyLeft); cp.style.setProperty("--cw", s.copyWidth || "32%"); if (s.copyLeftM) cp.style.setProperty("--clm", s.copyLeftM); if (s.copyWidthM) cp.style.setProperty("--cwm", s.copyWidthM); }
        if (s.title) { var t = el("p", "pnp-h2-title"); t.textContent = s.title; cp.appendChild(t); }
        if (s.sub) { var u = el("p", "pnp-h2-sub"); u.textContent = s.sub; cp.appendChild(u); }
        sl.appendChild(cp);
      }
      if (s.link) { var a = el("a", "pnp-h2-link"); a.href = s.link; if (/^https?:/i.test(s.link)) { a.target = "_blank"; a.rel = "noopener"; } a.setAttribute("aria-label", (s.title || "Open banner " + (i + 1)) + (/^https?:/i.test(s.link) ? " (opens Uber Eats in a new tab)" : "")); sl.appendChild(a); }
      sl._fly = null;
      if (s.layout === "referral") {
        var rf = el("div", "ref", REF_HTML);
        var dg = rf.querySelector(".ref-dog");
        if (window.PNPDogs) { var made = window.PNPDogs.make("yellow", { size: 96, bg: "pink" }); made.className += " ref-dog"; dg.parentNode.replaceChild(made, dg); }
        sl.appendChild(rf); sl.setAttribute("aria-label", "Coffee referral: name-drop a friend and coffee is on us");
      }
      if (s.overlay) {
        var ovl = el("div", "pnp-h2-sticker ovl"), ovi = el("div", "ov");
        ovi.style.backgroundImage = 'url("' + String(s.overlay).replace(/"/g, "%22") + '")'; ovi.setAttribute("aria-hidden", "true");
        ovl.appendChild(ovi); sl.appendChild(ovl); sl._fly = ovi;
      }
      if (s.sticker) {
        var st = el("div", "pnp-h2-sticker " + (right ? "at-right" : "at-left")), im;
        if (HTML_STICKERS[s.sticker]) { st.classList.add("html"); im = el("div", "tix", HTML_STICKERS[s.sticker]); im.setAttribute("aria-hidden", "true"); }
        else { im = el("img"); im.src = STICKERS[s.sticker] || s.sticker; im.alt = ""; im.draggable = false; }
        st.style.setProperty("--sz", s.size || 1); im.style.setProperty("--turn", (s.turn || 0) + "deg");
        st.appendChild(im); sl.appendChild(st); sl._fly = im;
      }
      root.appendChild(sl); slides.push(sl);
    });

    function arrow(side) {
      var b = el("button", "pnp-h2-arrow " + side, side === "l" ? CHEV_L : CHEV_R); b.type = "button";
      var dir = side === "r" ? 1 : -1;   // the arrow points the way the banners travel: right arrow = banners move right
      b.setAttribute("aria-label", dir === 1 ? (FLOW === 1 ? "Next banner" : "Previous banner") : (FLOW === 1 ? "Previous banner" : "Next banner"));
      b.onclick = function () { step(dir * FLOW); };
      root.appendChild(b);
    }
    arrow("l"); arrow("r");

    /* ---- the filmstrip ----
       pos is how far the strip has travelled, counted in banners (2.0 = banner 3 sits exactly in view).
       In "auto" it moves one banner per CYCLE_SECONDS with an ease in and out plus a small constant drift, so it
       slows to a gentle crawl whenever a banner is in view, and never stops. Banners sit edge to edge on the strip. */
    var pos = 0, base = 0, u = 0, mode = "auto", tw = null, last = 0, raf = 0, visible = true, tabOn = true;
    function ease5(x) { return x * x * x * (x * (x * 6 - 15) + 10); }
    function cyc(x) { return CRAWL * x + (1 - CRAWL) * ease5(x); }
    function wrap(d) { d = ((d % N) + N) % N; return d >= N / 2 ? d - N : d; }

    function render() {
      var near = Math.round(pos), nearIdx = ((near % N) + N) % N;
      for (var i = 0; i < N; i++) {
        var d = wrap(pos - i), x = FLOW * d, sl = slides[i];
        var off = Math.abs(d) >= 1.01;
        sl.style.visibility = off ? "hidden" : "visible";
        if (off) continue;
        sl.style.transform = "translate3d(" + (x * 100).toFixed(3) + "%,0,0)";
        if (sl._fly) sl._fly.style.translate = (x * 26).toFixed(2) + "% 0";          // stickers run a little ahead of their banner
        var on = i === nearIdx; if (on !== sl._on) { sl._on = on; sl.classList.toggle("is-on", on); sl.setAttribute("aria-hidden", on ? "false" : "true"); }
      }
    }
    function frame(now) {
      raf = 0;
      var dt = Math.min(0.1, (now - last) / 1000); last = now;
      if (mode === "tween") {
        var k = Math.min(1, (now - tw.t0) / tw.ms);
        pos = tw.from + (tw.to - tw.from) * ease5(k);
        if (k >= 1) { pos = base = tw.to; u = 0; mode = "auto"; }
      } else if (!reduce) {
        u += dt / CYCLE_SECONDS;
        while (u >= 1) { u -= 1; base += 1; }
        pos = base + cyc(u);
      }
      render();
      if (visible && tabOn && (!reduce || mode === "tween")) raf = requestAnimationFrame(frame);
    }
    function run() { if (!raf && visible && tabOn) { last = performance.now(); raf = requestAnimationFrame(frame); } }

    function step(n) {
      var target = Math.round(pos) + n;
      if (reduce) { pos = base = target; u = 0; render(); return; }
      tw = { from: pos, to: target, t0: performance.now(), ms: Math.max(700, 1100 * Math.abs(target - pos)) };
      mode = "tween"; run();
    }

    root.addEventListener("keydown", function (e) {
      if (e.key === "ArrowRight") { e.preventDefault(); step(FLOW); }
      if (e.key === "ArrowLeft") { e.preventDefault(); step(-FLOW); }
    });
    var x0 = null;
    root.addEventListener("pointerdown", function (e) { if (e.target.closest("button")) return; x0 = e.clientX; });
    root.addEventListener("pointerup", function (e) {
      if (x0 == null) return; var dx = e.clientX - x0; x0 = null;
      if (Math.abs(dx) > 50) step(dx > 0 ? FLOW : -FLOW);
    });
    root.addEventListener("pointercancel", function () { x0 = null; });

    host.appendChild(root); render(); run();

    /* only run while it is on screen and the tab is open */
    if ("IntersectionObserver" in window) new IntersectionObserver(function (en) { visible = en[0].isIntersecting; if (visible) run(); }, { threshold: 0.05 }).observe(root);
    document.addEventListener("visibilitychange", function () { tabOn = !document.hidden; if (tabOn) run(); });

    /* floating stickers: slide up or down by at most 10% of the banner height while the page scrolls, easing to where they should be */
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

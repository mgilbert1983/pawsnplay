/* Paws n' Play reception chat (reusable widget)
   <script src="pnp-chat.js"></script>
   PNPChat.init({ backend, avatar, hours, chips, offset })   (see the bottom of this file for the backend contract) */
(function () {
  "use strict";
  var P = "#7b68ee", PINK = "#fad4fc", LINE = "#f3b8f8", TEAL = "#78d0d8";
  var css = [
    "#pnpc{--p:" + P + ";--pk:" + PINK + ";--ln:" + LINE + ";--t:" + TEAL + ";--bo:16px;--bb:16px;font-family:'Josefin Sans',system-ui,sans-serif;color:var(--p);position:fixed;right:0;bottom:0;z-index:9000;line-height:1.4}",
    "#pnpc *{box-sizing:border-box;margin:0}",
    "#pnpc button{font:inherit;color:inherit;background:none;border:0;cursor:pointer;-webkit-tap-highlight-color:transparent}",
    "#pnpc .av{position:relative;flex:none;width:48px;height:48px;border-radius:50%;background:var(--t);overflow:hidden}",
    "#pnpc .av img{position:absolute;left:50%;top:50%;width:112%;max-width:none;transform:translate(-52%,-22%)}",
    /* launcher */
    "#pnpc .lc{position:fixed;right:calc(var(--bo) + env(safe-area-inset-right,0px));bottom:calc(var(--bb) + env(safe-area-inset-bottom,0px));display:flex;align-items:center;gap:10px;background:var(--pk);border:2px solid var(--ln);border-radius:99px;padding:4px 18px 4px 4px;font-weight:700;font-size:.95rem;transition:background-color .2s ease,transform .25s cubic-bezier(.2,.8,.2,1),opacity .2s}",
    "#pnpc .lc .av{width:38px;height:38px}#pnpc .lc .lb{display:block;text-align:left;line-height:1.15}#pnpc .lc .l2{display:none;font-size:.78rem;font-weight:600;opacity:.9}#pnpc.on .lc .l2{display:block}",
    "#pnpc .lc .st{position:absolute;left:32px;bottom:2px;width:13px;height:13px;border-radius:50%;background:#9aa0b4;border:2px solid var(--pk)}",
    "#pnpc.on .lc .st{background:#3fb97a}",
    "#pnpc .lc .bd{position:absolute;top:-6px;left:-6px;min-width:22px;height:22px;border-radius:99px;background:var(--p);color:#fff;font-size:.78rem;font-weight:700;display:none;align-items:center;justify-content:center;padding:0 6px}",
    "#pnpc.unread .lc .bd{display:flex}",
    "@media(hover:hover){#pnpc .lc:hover{background:#f6c6fa}}#pnpc .lc:active{background:#f6c6fa;transform:scale(.97)}",
    "#pnpc.open .lc{opacity:0;pointer-events:none;transform:scale(.9)}",
    /* teaser */
    "#pnpc .tz{position:fixed;right:calc(var(--bo) + env(safe-area-inset-right,0px));bottom:calc(var(--bb) + 68px + env(safe-area-inset-bottom,0px));max-width:min(280px,calc(100vw - 32px));background:#fff;border:2px solid var(--ln);border-radius:18px 18px 4px 18px;padding:12px 38px 12px 16px;font-size:1rem;font-weight:600;opacity:0;transform:translateY(8px);pointer-events:none;transition:opacity .3s,transform .3s}",
    "#pnpc .tz.show{opacity:1;transform:none;pointer-events:auto}",
    "#pnpc .tz button.go{display:block;text-align:left;font-weight:600}",
    "#pnpc .tz .x{position:absolute;right:4px;top:4px;width:32px;height:32px;border-radius:50%;font-size:1.2rem;line-height:1}",
    /* panel */
    "#pnpc .pn{position:fixed;right:calc(var(--bo) + env(safe-area-inset-right,0px));bottom:calc(var(--bb) + env(safe-area-inset-bottom,0px));width:380px;height:min(600px,calc(100dvh - 40px));display:flex;flex-direction:column;background:#fff;border:2px solid var(--ln);border-radius:22px;overflow:hidden;opacity:0;transform:translateY(14px) scale(.97);transform-origin:100% 100%;visibility:hidden;transition:opacity .22s ease,transform .28s cubic-bezier(.2,.8,.2,1),visibility 0s .28s}",
    "#pnpc.open .pn{opacity:1;transform:none;visibility:visible;transition-delay:0s}",
    "#pnpc .hd{display:flex;align-items:center;gap:12px;background:var(--pk);padding:12px 12px 12px 14px;border-bottom:2px solid var(--ln)}",
    "#pnpc .hd .tt{flex:1;min-width:0}",
    "#pnpc .hd b{display:block;font-size:1.08rem;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}",
    "#pnpc .hd small{display:flex;align-items:center;gap:6px;font-size:.88rem}",
    "#pnpc .hd small i{width:9px;height:9px;border-radius:50%;background:#9aa0b4;flex:none}",
    "#pnpc.on .hd small i{background:#3fb97a}",
    "#pnpc .ib{width:44px;height:44px;border-radius:50%;display:grid;place-items:center;transition:background-color .2s}",
    "@media(hover:hover){#pnpc .ib:hover{background:#fff}}#pnpc .ib:active{background:#fff}",
    "#pnpc .ib svg{width:24px;height:24px;fill:none;stroke:var(--p);stroke-width:2;stroke-linecap:round;stroke-linejoin:round}",
    "#pnpc .bdy{flex:1;overflow-y:auto;overscroll-behavior:contain;padding:16px 14px 8px;display:flex;flex-direction:column;gap:6px;scroll-behavior:smooth}",
    "#pnpc .m{max-width:84%;padding:10px 14px;border-radius:18px;font-size:1.02rem;overflow-wrap:anywhere;white-space:pre-wrap;animation:pnpin .22s ease both}",
    "#pnpc .m.v{align-self:flex-end;background:var(--p);color:#fff;border-bottom-right-radius:5px}",
    "#pnpc .m.s{align-self:flex-start;background:var(--pk);border-bottom-left-radius:5px}",
    "#pnpc .m.a{align-self:flex-start;background:#fff;border:2px solid var(--ln);border-bottom-left-radius:5px}",
    "#pnpc .tm{font-size:.74rem;opacity:.75;margin:-2px 4px 6px;align-self:flex-end}#pnpc .tm.l{align-self:flex-start}",
    "#pnpc .sys{align-self:center;text-align:center;font-size:.86rem;background:var(--pk);border-radius:99px;padding:5px 14px;max-width:92%}",
    "#pnpc .ty{align-self:flex-start;background:var(--pk);border-radius:18px;border-bottom-left-radius:5px;padding:12px 16px;display:flex;gap:5px}",
    "#pnpc .ty i{width:8px;height:8px;border-radius:50%;background:var(--p);opacity:.35;animation:pnpdot 1.1s infinite}#pnpc .ty i:nth-child(2){animation-delay:.18s}#pnpc .ty i:nth-child(3){animation-delay:.36s}",
    "@keyframes pnpdot{0%,60%,100%{opacity:.3;transform:none}30%{opacity:1;transform:translateY(-3px)}}@keyframes pnpin{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:none}}",
    "#pnpc .ch{display:flex;flex-wrap:wrap;gap:8px;padding:2px 14px 10px}",
    "#pnpc .ch button{border:2px solid var(--ln);border-radius:99px;padding:8px 14px;font-weight:700;font-size:.95rem;min-height:40px;background:#fff;transition:background-color .2s}",
    "@media(hover:hover){#pnpc .ch button:hover{background:var(--pk)}}#pnpc .ch button:active{background:var(--pk)}",
    "#pnpc .ct{margin:0 14px 8px;padding:12px;border:2px solid var(--ln);border-radius:16px;background:#fff;display:none}",
    "#pnpc .ct.show{display:block}#pnpc .ct label{display:block;font-weight:700;font-size:.9rem;margin-bottom:6px}",
    "#pnpc .ct input{width:100%;font:inherit;color:var(--p);border:2px solid var(--ln);border-radius:12px;padding:10px 12px;min-height:44px;outline:0}#pnpc .ct input:focus{border-color:var(--p)}",
    "#pnpc .cp{display:flex;align-items:flex-end;gap:8px;padding:10px 12px;border-top:2px solid var(--ln)}",
    "#pnpc textarea{flex:1;font:inherit;font-size:16px;color:var(--p);border:2px solid var(--ln);border-radius:16px;padding:10px 14px;resize:none;min-height:46px;max-height:120px;outline:0;line-height:1.35}#pnpc textarea:focus{border-color:var(--p)}#pnpc textarea::placeholder{color:var(--p);opacity:.55}",
    "#pnpc .sd{flex:none;width:46px;height:46px;border-radius:50%;background:var(--p);display:grid;place-items:center;transition:opacity .2s,transform .15s}#pnpc .sd:disabled{opacity:.35;cursor:default}#pnpc .sd:not(:disabled):active{transform:scale(.94)}",
    "#pnpc .sd svg{width:22px;height:22px;fill:none;stroke:#fff;stroke-width:2.2;stroke-linecap:round;stroke-linejoin:round}",
    "#pnpc .ft{font-size:.78rem;padding:0 16px calc(10px + env(safe-area-inset-bottom,0px));opacity:.85}",
    "#pnpc :focus-visible{outline:3px solid var(--t);outline-offset:2px}",
    /* phones: full-height sheet */
    "@media(max-width:640px){#pnpc .lc .st{left:auto;right:2px}#pnpc .lc{padding:4px;right:calc(var(--bop) + env(safe-area-inset-right,0px));bottom:calc(var(--bbp) + env(safe-area-inset-bottom,0px))}#pnpc .lc .lb{display:none}#pnpc .lc .av{width:46px;height:46px}",
    "#pnpc .pn{right:0;bottom:0;left:0;width:100%;height:var(--vh,100dvh);border-radius:0;border:0;transform:translateY(24px)}",
    "#pnpc.open .pn{transform:none}#pnpc .hd{padding-top:calc(12px + env(safe-area-inset-top,0px))}}",
    /* v2 look: solid brand purple, white rings, site heading font; label folds away so it never sits on page content */
    "#pnpc .lc{gap:0;background:var(--p);color:#fff;border:3px solid #fff;box-shadow:0 0 0 2px var(--ln);padding:3px 20px 3px 3px;font-family:'Rammetto One','Josefin Sans',system-ui,sans-serif;font-weight:400}",
    "@media(hover:hover){#pnpc .lc:hover{background:#6c58e6}}#pnpc .lc:active{background:#6c58e6}",
    "#pnpc .lc .av{width:44px;height:44px;border:3px solid #fff;background:var(--t)}",
    "#pnpc .lc .lb{margin-left:12px;max-width:220px;overflow:hidden;white-space:nowrap;opacity:1;transition:max-width .4s cubic-bezier(.2,.8,.2,1),margin .4s,opacity .25s}",
    "#pnpc .lc .l1{display:block;font-size:.86rem;letter-spacing:.01em}",
    "#pnpc .lc .l2{font-family:'Josefin Sans',system-ui,sans-serif;font-size:.82rem;font-weight:700;color:#fff;opacity:1;align-items:center;gap:6px}",
    "#pnpc.on .lc .l2{display:flex}#pnpc .lc .l2:before{content:'';width:8px;height:8px;border-radius:50%;background:#5fe0a0}",
    "#pnpc.min .lc:not(:hover):not(:focus-visible) .lb{max-width:0;margin-left:0;opacity:0}",
    "#pnpc.min .lc:not(:hover):not(:focus-visible){padding-right:3px}",
    "#pnpc .lc .st{left:34px;bottom:0;width:15px;height:15px;border:3px solid var(--p);background:#9aa0b4}",
    "#pnpc.on .lc .st{background:#5fe0a0;animation:pnpring 2.4s ease-out infinite}",
    "@keyframes pnpring{0%{box-shadow:0 0 0 0 rgba(95,224,160,.7)}70%,100%{box-shadow:0 0 0 9px rgba(95,224,160,0)}}",
    "#pnpc .lc .bd{background:#fff;color:var(--p);top:-8px;left:-8px;border:2px solid var(--p)}",
    "#pnpc .hd{background:var(--p);color:#fff;border-bottom:0;padding:14px 12px 14px 16px;gap:14px}",
    "#pnpc .hd .av{width:52px;height:52px;border:3px solid #fff}",
    "#pnpc .hd b{font-family:'Rammetto One','Josefin Sans',system-ui,sans-serif;font-weight:400;font-size:1.12rem}",
    "#pnpc .hd small{font-size:.92rem;font-weight:600}#pnpc.on .hd small i{background:#5fe0a0}",
    "#pnpc .ib svg{stroke:#fff}@media(hover:hover){#pnpc .ib:hover{background:rgba(255,255,255,.2)}}#pnpc .ib:active{background:rgba(255,255,255,.2)}",
    "#pnpc .bdy{background:#fff8ff}",
    "#pnpc .m.s{background:var(--pk);border:2px solid var(--ln)}#pnpc .m.a{background:#fff}",
    "#pnpc .ch button{font-weight:700;color:var(--p);border-radius:99px}",
    "#pnpc .ft{padding-top:2px;text-align:center}",
    "@media(max-width:640px){#pnpc .lc{padding:3px}#pnpc .lc .av{width:48px;height:48px}#pnpc .lc .st{left:auto;right:0;bottom:0}}",
    /* v3: clean rings (teal, purple, pink) and a dot only when online */
    "#pnpc .lc{border:2px solid var(--ln);box-shadow:none;padding:3px 20px 3px 3px}",
    "#pnpc .lc .av{border:0}",
    "#pnpc .lc .st{display:none;left:32px;bottom:-1px;width:13px;height:13px;border:2px solid #fff;background:#3fb97a;animation:none}",
    "#pnpc.on .lc .st{display:block;animation:pnpring 2.4s ease-out infinite}",
    "@media(max-width:640px){#pnpc .lc .st{left:auto;right:-1px;bottom:-1px}}",
    /* v4: plain solid purple, chat-bubble icon, no rings */
    "#pnpc .lc{border:0;box-shadow:none;background:var(--p);color:#fff;height:56px;padding:0 24px 0 18px;gap:12px;font-family:'Josefin Sans',system-ui,sans-serif}",
    "#pnpc .lc .ic{flex:none;width:28px;height:28px;display:block}#pnpc .lc .ic svg{width:28px;height:28px;fill:none;stroke:#fff;stroke-width:1.9;stroke-linecap:round;stroke-linejoin:round}",
    "#pnpc .lc .lb{margin-left:0;font-family:'Josefin Sans',system-ui,sans-serif}",
    "#pnpc .lc .l1{font-size:1.05rem;font-weight:700;letter-spacing:.01em;line-height:1.1}",
    "#pnpc .lc .l2{font-size:.84rem;font-weight:600;margin-top:2px}",
    "#pnpc.min .lc:not(:hover):not(:focus-visible){width:56px;padding:0;justify-content:center;gap:0}",
    "#pnpc .lc .st{display:none;left:auto;right:1px;top:1px;bottom:auto;width:14px;height:14px;border:2px solid #fff;background:#3fb97a;animation:none}",
    "#pnpc.on .lc .st{display:block;animation:none}",
    "#pnpc .lc .bd{background:#fff;color:var(--p);border:2px solid var(--p);top:-8px;left:-8px}",
    "#pnpc .hd{padding:16px 12px 16px 20px}",
    "#pnpc .hd b{font-family:'Josefin Sans',system-ui,sans-serif;font-weight:700;font-size:1.25rem}",
    "@media(max-width:640px){#pnpc .lc{width:58px;height:58px;padding:0;justify-content:center;gap:0}#pnpc .lc .st{right:2px;top:2px;left:auto;bottom:auto}}",
    /* v5: pink so it never melts into the purple page bands */
    "#pnpc .lc{background:var(--pk);color:var(--p);border:2px solid var(--ln);height:56px}",
    "@media(hover:hover){#pnpc .lc:hover{background:#f6c6fa}}#pnpc .lc:active{background:#f6c6fa}",
    "#pnpc .lc .ic svg{stroke:var(--p)}#pnpc .lc .l2{color:var(--p)}",
    "#pnpc .lc .st{border-color:var(--pk)}",
    "#pnpc .lc .bd{background:var(--p);color:#fff;border:2px solid #fff}",
    "#pnpc.min .lc:not(:hover):not(:focus-visible){width:56px}",
    "@media(prefers-reduced-motion:reduce){#pnpc *{animation:none!important;transition-duration:.01s!important;scroll-behavior:auto!important}}"
  ].join("\n");

  var LS = "pnpc.v1", state = { open: false, unread: 0, muted: false, thread: null, msgs: [], online: false, hours: "", sent: 0, seenAt: 0, typing: false, contactAsked: false };
  var cfg, el = {}, audioCtx = null, userTouched = false, poll = null, lastCount = 0;

  function save() { try { localStorage.setItem(LS, JSON.stringify({ thread: state.thread, muted: state.muted, contactAsked: state.contactAsked })); } catch (e) {} }
  function restore() { try { var o = JSON.parse(localStorage.getItem(LS) || "{}"); state.thread = o.thread || null; state.muted = !!o.muted; state.contactAsked = !!o.contactAsked; } catch (e) {} }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function tfmt(t) { var d = new Date(t); var h = d.getHours(), m = d.getMinutes(); return (h % 12 || 12) + ":" + (m < 10 ? "0" : "") + m + (h < 12 ? " am" : " pm"); }

  /* the bark: two quick woofs made with the browser's own sound engine (no audio file, no cost) */
  function bark(soft) {
    if (state.muted) return;
    try {
      var AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
      audioCtx = audioCtx || new AC(); if (audioCtx.state === "suspended") audioCtx.resume();
      var t0 = audioCtx.currentTime + 0.02, vol = soft ? 0.12 : 0.26;
      [0, 0.2].slice(0, soft ? 1 : 2).forEach(function (off, i) {
        var t = t0 + off, o = audioCtx.createOscillator(), g = audioCtx.createGain(), f = audioCtx.createBiquadFilter();
        o.type = "sawtooth"; o.frequency.setValueAtTime(i ? 430 : 500, t); o.frequency.exponentialRampToValueAtTime(i ? 190 : 230, t + 0.16);
        f.type = "bandpass"; f.frequency.setValueAtTime(900, t); f.frequency.exponentialRampToValueAtTime(520, t + 0.16); f.Q.value = 1.4;
        g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.015); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.2);
        o.connect(f); f.connect(g); g.connect(audioCtx.destination); o.start(t); o.stop(t + 0.22);
        var n = audioCtx.createBufferSource(), b = audioCtx.createBuffer(1, audioCtx.sampleRate * 0.12, audioCtx.sampleRate), d = b.getChannelData(0);
        for (var k = 0; k < d.length; k++) d[k] = (Math.random() * 2 - 1) * (1 - k / d.length);
        n.buffer = b; var ng = audioCtx.createGain(); ng.gain.value = vol * 0.9; var nf = audioCtx.createBiquadFilter(); nf.type = "bandpass"; nf.frequency.value = 1500; nf.Q.value = 0.9;
        n.connect(nf); nf.connect(ng); ng.connect(audioCtx.destination); n.start(t); n.stop(t + 0.12);
      });
    } catch (e) {}
  }
  function unlock() { userTouched = true; try { var AC = window.AudioContext || window.webkitAudioContext; if (AC) { audioCtx = audioCtx || new AC(); if (audioCtx.state === "suspended") audioCtx.resume(); } } catch (e) {} }

  var I = {
    x: '<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg>',
    on: '<svg viewBox="0 0 24 24"><path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z"/><path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11"/></svg>',
    off: '<svg viewBox="0 0 24 24"><path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z"/><path d="M16 9.5l5 5M21 9.5l-5 5"/></svg>',
    chat: '<svg viewBox="0 0 24 24"><path d="M4.5 5.5h15a1.5 1.5 0 0 1 1.5 1.5v9a1.5 1.5 0 0 1-1.5 1.5H11l-4.5 3.5V17.5h-2A1.5 1.5 0 0 1 3 16V7a1.5 1.5 0 0 1 1.5-1.5z"/><path d="M8 10.5h8M8 13.5h5"/></svg>',
    send: '<svg viewBox="0 0 24 24"><path d="M12 19V5M5.5 11.5L12 5l6.5 6.5"/></svg>'
  };

  function build() {
    var st = document.createElement("style"); st.textContent = css; document.head.appendChild(st);
    var root = document.createElement("div"); root.id = "pnpc"; root.setAttribute("data-nosnippet", "");
    var av = '<span class="av"><img src="' + esc(cfg.avatar) + '" alt=""/></span>';
    root.innerHTML =
      '<div class="tz" role="status"><button class="go" type="button"></button><button class="x" type="button" aria-label="Dismiss">&times;</button></div>' +
      '<button class="lc" type="button" aria-label="Chat with reception" aria-expanded="false"><span class="ic">' + I.chat + '</span><span class="st"></span><span class="bd" aria-hidden="true">0</span><span class="lb"><span class="l1">Chat with reception</span><span class="l2">online</span></span></button>' +
      '<section class="pn" role="dialog" aria-modal="false" aria-label="Chat with Paws n\' Play reception">' +
      '<header class="hd"><div class="tt"><b>Reception</b><small><i></i><span class="stx"></span></small></div>' +
      '<button class="ib snd" type="button" aria-label="Sound"></button><button class="ib cl" type="button" aria-label="Close chat">' + I.x + '</button></header>' +
      '<div class="bdy" aria-live="polite"></div><div class="ch"></div>' +
      '<div class="ct"><label for="pnpc-ct">Where can we reach you?</label><input id="pnpc-ct" type="text" autocomplete="email" inputmode="email" placeholder="Email or phone number"/></div>' +
      '<form class="cp"><textarea rows="1" maxlength="800" placeholder="Type your message" aria-label="Your message"></textarea><button class="sd" type="submit" aria-label="Send" disabled>' + I.send + '</button></form>' +
      '<p class="ft">Please don\'t share card numbers here.</p></section>';
    document.body.appendChild(root);
    el.root = root; el.lc = root.querySelector(".lc"); el.pn = root.querySelector(".pn"); el.bdy = root.querySelector(".bdy"); el.ch = root.querySelector(".ch");
    el.ta = root.querySelector("textarea"); el.sd = root.querySelector(".sd"); el.stx = root.querySelector(".stx"); el.snd = root.querySelector(".snd");
    el.tz = root.querySelector(".tz"); el.ct = root.querySelector(".ct"); el.cti = root.querySelector("#pnpc-ct"); el.bd = root.querySelector(".bd");
    root.style.setProperty("--bo", (cfg.offset && cfg.offset.right != null ? cfg.offset.right : 16) + "px");
    root.style.setProperty("--bb", (cfg.offset && cfg.offset.bottom != null ? cfg.offset.bottom : 16) + "px");
    root.style.setProperty("--bop", (cfg.offsetPhone && cfg.offsetPhone.right != null ? cfg.offsetPhone.right : 14) + "px");
    root.style.setProperty("--bbp", (cfg.offsetPhone && cfg.offsetPhone.bottom != null ? cfg.offsetPhone.bottom : 16) + "px");
    if (cfg.bark === false) { var sb = root.querySelector(".snd"); if (sb) sb.style.display = "none"; }
  }

  function render() {
    el.root.classList.toggle("on", state.online); el.root.classList.toggle("unread", state.unread > 0); el.bd.textContent = state.unread > 9 ? "9+" : state.unread;
    el.stx.textContent = state.online ? "Online · replies in minutes" : (state.hours ? "Away · " + state.hours : "Away · leave a message");
    el.snd.innerHTML = state.muted ? I.off : I.on; el.snd.setAttribute("aria-label", state.muted ? "Turn sound on" : "Turn sound off");
    var html = "", prev = null;
    if (!state.msgs.length) html += '<div class="m a">Woof! Hi, I\'m the reception desk. Pick a topic below or type your question, and a real person will reply.</div>';
    state.msgs.forEach(function (m) {
      var cls = m.from === "visitor" ? "v" : (m.auto ? "a" : "s");
      html += '<div class="m ' + cls + '">' + esc(m.text) + '</div>';
      var nxt = state.msgs[state.msgs.indexOf(m) + 1];
      if (!nxt || nxt.from !== m.from) html += '<div class="tm' + (m.from === "visitor" ? "" : " l") + '">' + tfmt(m.at) + (m.from === "visitor" && m.at <= state.seenAt && state.msgs.indexOf(m) === lastVisitorIndex() ? " · Seen" : "") + "</div>";
    });
    if (state.typing) html += '<div class="ty" aria-label="Reception is typing"><i></i><i></i><i></i></div>';
    if (!state.online && state.msgs.some(function (m) { return m.from === "visitor"; })) html += '<div class="sys">Reception is away. We\'ll reply as soon as we\'re back' + (state.hours ? " (" + esc(state.hours) + ")" : "") + ".</div>";
    var atBottom = el.bdy.scrollHeight - el.bdy.scrollTop - el.bdy.clientHeight < 80;
    el.bdy.innerHTML = html; if (atBottom || state.justSent) el.bdy.scrollTop = el.bdy.scrollHeight; state.justSent = false;
    el.ch.style.display = state.msgs.some(function (m) { return m.from === "visitor"; }) ? "none" : "flex";
    var needContact = !state.online && !state.contactAsked && state.msgs.some(function (m) { return m.from === "visitor"; });
    el.ct.classList.toggle("show", needContact);
    document.title = (state.unread > 0 && state.baseTitle ? "(" + state.unread + ") " : "") + (state.baseTitle || document.title.replace(/^\(\d+\)\s/, ""));
  }
  function lastVisitorIndex() { for (var i = state.msgs.length - 1; i >= 0; i--) if (state.msgs[i].from === "visitor") return i; return -1; }

  function chips() {
    el.ch.innerHTML = "";
    cfg.chips.forEach(function (c) {
      var b = document.createElement("button"); b.type = "button"; b.textContent = c.label;
      b.addEventListener("click", function () {
        unlock();
        if (c.answer) { addLocal({ from: "staff", auto: true, text: c.answer, at: Date.now() }, true); addAsk(); }
        else send(c.text || c.label);
      });
      el.ch.appendChild(b);
    });
  }
  function addAsk() {
    var b = document.createElement("button"); b.type = "button"; b.textContent = "Ask a person";
    b.addEventListener("click", function () { el.ta.focus(); });
    var w = el.ch; if (![].some.call(w.children, function (x) { return x.textContent === "Ask a person"; })) w.appendChild(b);
  }
  function addLocal(m, show) { m.local = true; state.msgs.push(m); if (show) { state.justSent = true; render(); el.ch.style.display = "flex"; } }

  function open() {
    if (state.open) return; unlock(); state.open = true; state.unread = 0; hideTeaser(true);
    el.root.classList.add("open"); el.lc.setAttribute("aria-expanded", "true"); render(); refresh();
    if (matchMedia("(max-width:640px)").matches) { document.documentElement.style.overflow = "hidden"; viewport(); }
    else setTimeout(function () { el.ta.focus(); }, 250);
    el.bdy.scrollTop = el.bdy.scrollHeight; markRead();
  }
  function close() {
    if (!state.open) return; state.open = false; el.root.classList.remove("open"); el.lc.setAttribute("aria-expanded", "false");
    document.documentElement.style.overflow = ""; el.root.style.removeProperty("--vh"); el.lc.focus({ preventScroll: true });
  }
  function viewport() { var vv = window.visualViewport; if (vv && state.open) { el.root.style.setProperty("--vh", vv.height + "px"); el.pn.style.transform = "translateY(" + (vv.offsetTop || 0) + "px)"; } }
  function markRead() { if (cfg.backend.markRead && state.thread) cfg.backend.markRead(state.thread); }

  function send(text) {
    text = (text || "").trim(); if (!text) return;
    var now = Date.now(); if (now - state.sent < 700) return; state.sent = now; unlock();
    var m = { id: "l" + now, from: "visitor", text: text, at: now }; state.msgs = state.msgs.filter(function (x) { return !x.auto; }).concat([m]); state.justSent = true;
    el.ta.value = ""; grow(); el.sd.disabled = true; render();
    Promise.resolve(cfg.backend.send(state.thread, text, el.cti.value.trim())).then(function (r) { if (r && r.thread) { state.thread = r.thread; save(); } refresh(); }).catch(function () {
      state.msgs.push({ from: "staff", auto: true, text: "That didn't send. Please check your connection and try again, or call (778) 737-7529.", at: Date.now() }); render();
    });
  }
  function grow() { el.ta.style.height = "auto"; el.ta.style.height = Math.min(el.ta.scrollHeight, 120) + "px"; }

  function refresh() {
    return Promise.all([Promise.resolve(cfg.backend.status()), state.thread ? Promise.resolve(cfg.backend.load(state.thread)) : Promise.resolve({ messages: [] })]).then(function (r) {
      var s = r[0] || {}, d = r[1] || {};
      state.online = !!s.open; state.hours = s.hours || state.hours;
      var local = state.msgs.filter(function (m) { return m.local || m.auto; });
      var server = (d.messages || []);
      if (server.length > lastCount) {
        var fresh = server.slice(lastCount).filter(function (m) { return m.from === "staff"; });
        if (fresh.length && lastCount >= 0 && state.loaded) {
          if (!state.open || document.hidden) { state.unread += fresh.length; if (cfg.bark !== false) bark(false); } else if (cfg.bark !== false) { bark(true); }
        }
        lastCount = server.length;
      }
      state.loaded = true; state.seenAt = d.seenAt || 0; state.typing = !!d.typing;
      var pending = state.msgs.filter(function (m) { return m.from === "visitor" && String(m.id).charAt(0) === "l" && !server.some(function (x) { return x.text === m.text && Math.abs(x.at - m.at) < 60000; }); });
      state.msgs = server.concat(pending).concat(state.msgs.length === 0 || server.length === 0 ? local.filter(function (m) { return m.auto; }) : local.filter(function (m) { return m.auto && !state.msgs.length; }));
      state.msgs.sort(function (a, b) { return a.at - b.at; });
      if (state.open && server.length) markRead();
      render();
    }).catch(function () {});
  }
  function loop() { clearTimeout(poll); poll = setTimeout(function () { refresh().then(loop); }, document.hidden ? 20000 : (state.open ? 3000 : 9000)); }

  function teaser() {
    try { if (sessionStorage.getItem("pnpc.tz")) return; } catch (e) {}
    setTimeout(function () {
      if (state.open || state.msgs.length) return;
      el.tz.querySelector(".go").textContent = cfg.teaser; el.tz.classList.add("show");
    }, cfg.teaserDelay);
  }
  function hideTeaser(remember) { el.tz.classList.remove("show"); if (remember) try { sessionStorage.setItem("pnpc.tz", "1"); } catch (e) {} }

  function wire() {
    el.lc.addEventListener("click", open);
    el.root.querySelector(".cl").addEventListener("click", close);
    el.tz.querySelector(".go").addEventListener("click", open);
    el.tz.querySelector(".x").addEventListener("click", function () { hideTeaser(true); });
    el.snd.addEventListener("click", function () { state.muted = !state.muted; save(); unlock(); render(); if (!state.muted) bark(true); });
    el.ta.addEventListener("input", function () { el.sd.disabled = !el.ta.value.trim(); grow(); });
    el.ta.addEventListener("keydown", function (e) { if (e.key === "Enter" && !e.shiftKey && matchMedia("(hover:hover) and (pointer:fine)").matches) { e.preventDefault(); send(el.ta.value); } });
    el.root.querySelector("form").addEventListener("submit", function (e) { e.preventDefault(); send(el.ta.value); });
    el.cti.addEventListener("change", function () { if (el.cti.value.trim()) { state.contactAsked = true; save(); if (cfg.backend.contact && state.thread) cfg.backend.contact(state.thread, el.cti.value.trim()); render(); } });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape" && state.open) close(); });
    document.addEventListener("visibilitychange", function () { if (!document.hidden) refresh(); });
    if (window.visualViewport) { visualViewport.addEventListener("resize", viewport); visualViewport.addEventListener("scroll", viewport); }
    ["pointerdown", "keydown", "touchstart"].forEach(function (ev) { addEventListener(ev, function () { userTouched = true; }, { once: true, passive: true }); });
  }

  window.PNPChat = {
    init: function (o) {
      if (document.getElementById("pnpc")) return;
      cfg = Object.assign({ avatar: "pet-yellow.png", chips: [], teaser: "Hi! Questions about daycare, grooming or the shop?", teaserDelay: 9000, offset: {} }, o);
      restore(); state.baseTitle = document.title; build(); setTimeout(function () { el.root.classList.add("min"); }, 3000); addEventListener("scroll", function () { if (scrollY > 120) el.root.classList.add("min"); }, { passive: true }); chips(); wire(); render(); refresh().then(function () { loop(); teaser(); });
    },
    open: function () { open(); }, bark: function () { unlock(); bark(false); }
  };
  /* Backend contract:
     status() -> {open:boolean, hours:string}
     load(thread) -> {messages:[{id,from:'visitor'|'staff',text,at}], seenAt:ms, typing:boolean}
     send(thread, text, contact) -> {thread}    (creates the thread on first message)
     markRead(thread), contact(thread, text)  (optional) */
})();

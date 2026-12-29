/* Staff Area > Chats: answer website visitors, switch "Reception online" on/off, and hear a bark when a visitor writes.
   Used by admin.html:  PNPAdminChat.init({ sb, me }) */
(function () {
  "use strict";
  var sb, me, root, T = { list: [], msgs: {}, sel: null, online: false, muted: false, lastId: null, loaded: false, audio: null, hb: null, poll: null, showClosed: false };
  var LS = "pnpa.chat";
  function $(id) { return document.getElementById(id); }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function when(t) { var d = new Date(t), n = new Date(), h = d.getHours(), m = d.getMinutes(), s = (h % 12 || 12) + ":" + (m < 10 ? "0" : "") + m + (h < 12 ? " am" : " pm"); return d.toDateString() === n.toDateString() ? s : d.toLocaleDateString("en-CA", { month: "short", day: "numeric" }) + ", " + s; }
  function save() { try { localStorage.setItem(LS, JSON.stringify({ online: T.online, muted: T.muted })); } catch (e) {} }
  function restore() { try { var o = JSON.parse(localStorage.getItem(LS) || "{}"); T.online = !!o.online; T.muted = !!o.muted; } catch (e) {} }

  /* the bark: two woofs from the browser's own sound engine (no file, no cost) */
  function unlock() { try { var AC = window.AudioContext || window.webkitAudioContext; if (AC) { T.audio = T.audio || new AC(); if (T.audio.state === "suspended") T.audio.resume(); } } catch (e) {} }
  function bark() {
    if (T.muted) return;
    try {
      unlock(); var c = T.audio; if (!c) return; var t0 = c.currentTime + 0.02;
      [0, 0.2].forEach(function (off, i) {
        var t = t0 + off, o = c.createOscillator(), g = c.createGain(), f = c.createBiquadFilter();
        o.type = "sawtooth"; o.frequency.setValueAtTime(i ? 430 : 500, t); o.frequency.exponentialRampToValueAtTime(i ? 190 : 230, t + 0.16);
        f.type = "bandpass"; f.frequency.setValueAtTime(900, t); f.frequency.exponentialRampToValueAtTime(520, t + 0.16); f.Q.value = 1.4;
        g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.5, t + 0.015); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.2);
        o.connect(f); f.connect(g); g.connect(c.destination); o.start(t); o.stop(t + 0.22);
        var n = c.createBufferSource(), b = c.createBuffer(1, c.sampleRate * 0.12, c.sampleRate), d = b.getChannelData(0);
        for (var k = 0; k < d.length; k++) d[k] = (Math.random() * 2 - 1) * (1 - k / d.length);
        n.buffer = b; var ng = c.createGain(); ng.gain.value = 0.4; var nf = c.createBiquadFilter(); nf.type = "bandpass"; nf.frequency.value = 1500; nf.Q.value = 0.9;
        n.connect(nf); nf.connect(ng); ng.connect(c.destination); n.start(t); n.stop(t + 0.12);
      });
    } catch (e) {}
  }

  var css = [
    "#chat-root .chtop{display:flex;flex-wrap:wrap;align-items:center;gap:10px 14px}",
    "#chat-root .chtop .grow{flex:1;min-width:200px}",
    "#chat-root .sw{display:inline-flex;align-items:center;gap:10px;min-height:44px;padding:4px 18px 4px 6px;border:2px solid var(--line);border-radius:999px;background:#fff;color:var(--deep);font-weight:700;margin:0;cursor:pointer}",
    "#chat-root .sw i{width:30px;height:30px;border-radius:50%;background:#c9c4ee;display:block;transition:background-color .2s}",
    "#chat-root .sw.on{background:var(--pink)}#chat-root .sw.on i{background:#3fb97a}",
    "#chat-root .sw.ghost{background:#fff}",
    "#chat-root .chgrid{display:grid;grid-template-columns:minmax(220px,300px) 1fr;gap:14px;margin-top:14px;align-items:start}",
    "#chat-root .chlist{border:2px solid var(--line);border-radius:20px;background:#fff;overflow:hidden}",
    "#chat-root .chrow{display:block;width:100%;text-align:left;margin:0;border:0;border-bottom:2px solid var(--line);border-radius:0;background:#fff;color:var(--deep);padding:12px 16px;min-height:0;font:inherit;cursor:pointer;position:relative}",
    "#chat-root .chrow:last-child{border-bottom:0}#chat-root .chrow:hover,#chat-root .chrow.sel{background:var(--pink)}",
    "#chat-root .chrow b{display:block;font-size:1rem;padding-right:34px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}",
    "#chat-root .chrow small{display:block;font-size:.88rem;opacity:.85;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}",
    "#chat-root .chrow .un{position:absolute;right:14px;top:12px;min-width:22px;height:22px;border-radius:99px;background:var(--purple);color:#fff;font-size:.78rem;font-weight:700;display:flex;align-items:center;justify-content:center;padding:0 6px}",
    "#chat-root .chempty{padding:22px 16px;text-align:center}",
    "#chat-root .chconv{border:2px solid var(--line);border-radius:20px;background:#fff;display:flex;flex-direction:column;min-height:360px;max-height:70vh;overflow:hidden}",
    "#chat-root .chhd{display:flex;align-items:center;flex-wrap:wrap;gap:6px 12px;padding:12px 16px;border-bottom:2px solid var(--line);background:var(--pink)}",
    "#chat-root .chhd b{flex:1;min-width:140px}#chat-root .chhd button{margin:0}",
    "#chat-root .chmsgs{flex:1;overflow-y:auto;padding:14px;display:flex;flex-direction:column;gap:6px}",
    "#chat-root .cm{max-width:82%;padding:10px 14px;border-radius:18px;white-space:pre-wrap;overflow-wrap:anywhere}",
    "#chat-root .cm.v{align-self:flex-start;background:var(--pink);border-bottom-left-radius:5px}",
    "#chat-root .cm.s{align-self:flex-end;background:var(--purple);color:#fff;border-bottom-right-radius:5px}",
    "#chat-root .ctm{font-size:.76rem;opacity:.8;margin:-2px 4px 6px}#chat-root .ctm.s{align-self:flex-end}",
    "#chat-root .chsend{display:flex;gap:8px;align-items:flex-end;padding:10px 12px;border-top:2px solid var(--line)}",
    "#chat-root .chsend textarea{flex:1;font:inherit;font-size:16px;color:var(--deep);border:2px solid var(--line);border-radius:18px;padding:10px 14px;resize:none;min-height:46px;max-height:130px;outline:0}",
    "#chat-root .chsend textarea:focus{border-color:var(--purple)}#chat-root .chsend button{margin:0}",
    "#chat-root .chback{display:none}",
    "nav.tabs .tbg{position:absolute;top:2px;right:calc(50% - 30px);min-width:20px;height:20px;border-radius:99px;background:var(--purple);color:#fff;font:700 .72rem/20px var(--font-body);text-align:center;padding:0 5px;display:none;pointer-events:none}",
    "nav.tabs button{position:relative}nav.tabs .tbg.on{display:block}",
    "@media(max-width:760px){#chat-root .chgrid{grid-template-columns:1fr}#chat-root.inconv .chlist{display:none}#chat-root:not(.inconv) .chconv{display:none}#chat-root .chback{display:inline-flex}#chat-root .chconv{max-height:72vh}}"
  ].join("\n");

  function ui() {
    var st = document.createElement("style"); st.textContent = css; document.head.appendChild(st);
    root = $("chat-root");
    root.innerHTML =
      '<section class="card"><div class="chtop"><div class="grow"><h3>Website chat</h3><p class="muted" id="ch-sub"></p></div>' +
      '<button type="button" class="sw" id="ch-on" aria-pressed="false"><i></i><span>Reception online</span></button>' +
      '<button type="button" class="sw ghost" id="ch-snd" aria-pressed="true"><i></i><span>Bark on new message</span></button></div>' +
      '<p class="muted" id="ch-note" style="margin:8px 0 0"></p></section>' +
      '<div class="chgrid"><div><div class="chlist" id="ch-list"></div><label class="muted" style="display:flex;gap:8px;align-items:center;margin-top:10px"><input type="checkbox" id="ch-closed"/> Show closed chats</label></div>' +
      '<div class="chconv" id="ch-conv"><div class="chempty muted">Pick a chat on the left.</div></div></div>';
    $("ch-on").onclick = function () { unlock(); T.online = !T.online; save(); beat(); paint(); };
    $("ch-snd").onclick = function () { unlock(); T.muted = !T.muted; save(); if (!T.muted) bark(); paint(); };
    $("ch-closed").onchange = function () { T.showClosed = this.checked; paintList(); };
    ["pointerdown", "keydown", "touchstart"].forEach(function (ev) { addEventListener(ev, unlock, { passive: true }); });
    var b = document.querySelector('nav.tabs button[data-tab="chats"]');
    if (b && !b.querySelector(".tbg")) { var s = document.createElement("span"); s.className = "tbg"; b.appendChild(s); }
  }

  function beat() { if (!sb) return; return sb.rpc("chat_heartbeat", { p_on: T.online }).then(function (r) { if (r.error) $("ch-note").textContent = /function|schema cache|does not exist/i.test(r.error.message || "") ? "Chat isn't set up yet. The one-time database step (chat.sql) hasn't been run." : (r.error.message || ""); }); }
  function unreadOf(th) { var ms = T.msgs[th.id] || []; var seen = th.staff_seen_at ? new Date(th.staff_seen_at).getTime() : 0; var n = 0; ms.forEach(function (m) { if (m.sender === "visitor" && new Date(m.created_at).getTime() > seen) n++; }); return n; }
  function totalUnread() { return T.list.reduce(function (a, th) { return a + (th.status === "open" ? (unreadOf(th) ? 1 : 0) : 0); }, 0); }

  function paint() {
    $("ch-on").classList.toggle("on", T.online); $("ch-on").setAttribute("aria-pressed", String(T.online));
    $("ch-on").lastChild.textContent = T.online ? "Reception online" : "Reception offline";
    $("ch-snd").classList.toggle("on", !T.muted); $("ch-snd").setAttribute("aria-pressed", String(!T.muted)); $("ch-snd").lastChild.textContent = T.muted ? "Bark is off" : "Bark on new message";
    $("ch-sub").textContent = T.online ? "Customers see \u201conline\u201d on the website. Keep this page open." : "Customers can still leave a message. Switch Online on to show \u201conline\u201d on the website.";
    var n = totalUnread(), b = document.querySelector('nav.tabs button[data-tab="chats"] .tbg');
    if (b) { b.textContent = n > 9 ? "9+" : n; b.classList.toggle("on", n > 0); }
    paintList(); paintConv();
  }
  function paintList() {
    var box = $("ch-list"); box.innerHTML = "";
    var rows = T.list.filter(function (t) { return T.showClosed || t.status === "open"; });
    if (!rows.length) { box.innerHTML = '<div class="chempty muted">No chats yet. When a customer writes from the website, it shows here.</div>'; return; }
    rows.forEach(function (t) {
      var ms = T.msgs[t.id] || [], last = ms[ms.length - 1], u = unreadOf(t), b = document.createElement("button");
      b.type = "button"; b.className = "chrow" + (T.sel === t.id ? " sel" : "");
      b.innerHTML = "<b>" + esc(t.contact || "Website visitor") + (t.status === "closed" ? " (closed)" : "") + "</b><small>" + esc(last ? (last.sender === "staff" ? "You: " : "") + last.body : "") + "</small><small>" + when(t.last_message_at) + "</small>" + (u ? '<span class="un">' + u + "</span>" : "");
      b.onclick = function () { open(t.id); };
      box.appendChild(b);
    });
  }
  function paintConv() {
    var box = $("ch-conv"), t = T.list.filter(function (x) { return x.id === T.sel; })[0];
    if (!t) { box.innerHTML = '<div class="chempty muted">Pick a chat on the left.</div>'; return; }
    var keep = box.querySelector("textarea") ? box.querySelector("textarea").value : "";
    var ms = T.msgs[t.id] || [], h = '<div class="chhd"><button type="button" class="alt sm chback" id="ch-back">Back</button><b>' + esc(t.contact || "Website visitor") + "</b>" +
      '<button type="button" class="alt sm" id="ch-close">' + (t.status === "open" ? "Close chat" : "Reopen") + '</button></div><div class="chmsgs" id="ch-msgs">';
    ms.forEach(function (m) { h += '<div class="cm ' + (m.sender === "staff" ? "s" : "v") + '">' + esc(m.body) + '</div><div class="ctm ' + (m.sender === "staff" ? "s" : "") + '">' + when(m.created_at) + "</div>"; });
    h += '</div><form class="chsend" id="ch-form"><textarea rows="1" maxlength="1000" placeholder="Write a reply" aria-label="Reply"></textarea><button type="submit">Send</button></form>';
    var m0 = box.querySelector("#ch-msgs"), atBottom = !m0 || m0.scrollHeight - m0.scrollTop - m0.clientHeight < 60;
    box.innerHTML = h;
    var ta = box.querySelector("textarea"); ta.value = keep;
    var mm = box.querySelector("#ch-msgs"); if (atBottom) mm.scrollTop = mm.scrollHeight;
    box.querySelector("#ch-back").onclick = function () { T.sel = null; root.classList.remove("inconv"); paint(); };
    box.querySelector("#ch-close").onclick = function () { sb.from("chat_threads").update({ status: t.status === "open" ? "closed" : "open" }).eq("id", t.id).then(function () { if (t.status === "open") { T.sel = null; root.classList.remove("inconv"); } refresh(); }); };
    box.querySelector("#ch-form").onsubmit = function (e) { e.preventDefault(); send(t, ta); };
    ta.onkeydown = function (e) { if (e.key === "Enter" && !e.shiftKey && matchMedia("(hover:hover) and (pointer:fine)").matches) { e.preventDefault(); send(t, ta); } };
  }
  function send(t, ta) {
    var v = ta.value.trim(); if (!v) return; ta.value = ""; unlock();
    sb.from("chat_messages").insert({ thread_id: t.id, sender: "staff", body: v, created_by: me.id }).then(function (r) {
      if (r.error) { ta.value = v; alert(r.error.message || "Could not send."); return; }
      sb.from("chat_threads").update({ last_message_at: new Date().toISOString(), staff_seen_at: new Date().toISOString() }).eq("id", t.id).then(refresh);
    });
  }
  function open(id) {
    T.sel = id; root.classList.add("inconv"); var t = T.list.filter(function (x) { return x.id === id; })[0];
    if (t) { t.staff_seen_at = new Date().toISOString(); sb.from("chat_threads").update({ staff_seen_at: t.staff_seen_at }).eq("id", id).then(function () {}); }
    paint(); var m = $("ch-msgs"); if (m) m.scrollTop = m.scrollHeight;
  }

  function refresh() {
    return Promise.all([
      sb.from("chat_threads").select("*").order("last_message_at", { ascending: false }).limit(80),
      sb.from("chat_messages").select("id,thread_id,sender,body,created_at").order("id", { ascending: false }).limit(600)
    ]).then(function (r) {
      if (r[0].error || r[1].error) { var e = (r[0].error || r[1].error).message || ""; $("ch-note").textContent = /relation|schema cache|does not exist/i.test(e) ? "Chat isn't set up yet. The one-time database step (chat.sql) hasn't been run." : e; return; }
      $("ch-note").textContent = "";
      var by = {}; (r[1].data || []).slice().reverse().forEach(function (m) { (by[m.thread_id] = by[m.thread_id] || []).push(m); });
      var maxV = 0; (r[1].data || []).forEach(function (m) { if (m.sender === "visitor" && m.id > maxV) maxV = m.id; });
      var newV = T.loaded && T.lastId != null && maxV > T.lastId;
      T.lastId = Math.max(T.lastId || 0, maxV); T.list = r[0].data || []; T.msgs = by;
      if (T.sel) { var t = T.list.filter(function (x) { return x.id === T.sel; })[0]; if (t && document.getElementById("p-chats").classList.contains("on") && !document.hidden) { var nu = unreadOf(t); if (nu) { t.staff_seen_at = new Date().toISOString(); sb.from("chat_threads").update({ staff_seen_at: t.staff_seen_at }).eq("id", t.id).then(function () {}); } } }
      T.loaded = true; paint();
      if (newV) bark();
    });
  }
  function loop() { clearTimeout(T.poll); T.poll = setTimeout(function () { refresh().then(loop, loop); }, document.hidden ? 15000 : 5000); }

  window.PNPAdminChat = {
    init: function (o) {
      if (root) return; sb = o.sb; me = o.me; restore(); ui(); paint();
      refresh().then(function () { beat(); loop(); });
      setInterval(function () { if (T.online) beat(); }, 45000);
      addEventListener("pagehide", function () { if (T.online && navigator.sendBeacon) { /* the website goes offline within ~100s on its own */ } });
    },
    refresh: function () { return sb && refresh(); }
  };
})();

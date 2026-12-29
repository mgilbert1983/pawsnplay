/* Connects the reception chat button to the website's database. Customers only ever call five small, rate-limited functions
   (see chat.sql); their conversation is found by a private random code kept in their own browser. */
(function () {
  "use strict";
  var KEY = "pnpc.token";
  function cfg() { return window.PNP_CONFIG || {}; }
  function rpc(fn, args) {
    var c = cfg();
    return fetch(c.SUPABASE_URL + "/rest/v1/rpc/" + fn, {
      method: "POST", headers: { "Content-Type": "application/json", apikey: c.SUPABASE_ANON_KEY, Authorization: "Bearer " + c.SUPABASE_ANON_KEY },
      body: JSON.stringify(args || {})
    }).then(function (r) { if (!r.ok) throw new Error("rpc " + r.status); return r.json(); });
  }
  function newToken() {
    var a = new Uint8Array(24); (window.crypto || window.msCrypto).getRandomValues(a);
    return "c" + Array.prototype.map.call(a, function (x) { return ("0" + x.toString(16)).slice(-2); }).join("");
  }
  var backend = {
    status: function () { return rpc("chat_status").then(function (o) { return { open: o === true }; }).catch(function () { return { open: false }; }); },
    load: function (thread) {
      return rpc("chat_fetch", { p_token: thread }).then(function (d) {
        return { messages: (d.messages || []).map(function (m) { return { id: m.id, from: m.sender, text: m.body, at: m.at }; }), seenAt: d.seen_at || 0, typing: false };
      });
    },
    send: function (thread, text, contact) {
      var tk = thread || newToken();
      return rpc("chat_send", { p_token: tk, p_body: text, p_contact: contact || null }).then(function () { return { thread: tk }; });
    },
    markRead: function () {},
    contact: function (thread, text) { rpc("chat_contact", { p_token: thread, p_contact: text }).catch(function () {}); }
  };
  function start() {
    if (!cfg().SUPABASE_URL || !window.PNPChat) return;
    var phone = matchMedia("(max-width:640px)").matches, shop = /shop\.html/i.test(location.pathname);
    window.PNPChat.init({
      backend: backend, avatar: "pet-yellow.png", bark: false, hours: "",
      offset: { right: 16, bottom: shop ? 90 : 70 }, offsetPhone: { right: 14, bottom: shop ? 90 : 128 },
      chips: [
        { label: "Daycare", text: "Hi! I have a question about daycare." },
        { label: "Grooming", text: "Hi! I'd like to ask about grooming." },
        { label: "Opening hours", answer: "We're at 261 Keefer Street in Chinatown. Call (778) 737-7529 for today's hours." },
        { label: "Birthday party", text: "Hi! I'm interested in a birthday party for my dog." },
        { label: "Something else", text: "Hi! I have a question." }
      ]
    });
  }
  function ready() {
    if (window.PNP_CONFIG) return start();
    var s = document.createElement("script"); s.src = "pnp-config.js?v=5"; s.onload = start; document.head.appendChild(s);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", ready); else ready();
})();

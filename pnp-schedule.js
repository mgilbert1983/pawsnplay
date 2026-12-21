/* Paws n' Play staff area: SCHEDULE tab.
   One week board that shows worker shifts, closed times, who is off (time off and sick days) and the day's bookings.
   Admins can add, change and remove anything. Everyone on staff can see the board and call in sick.
   Needs schedule.sql run once in Supabase (see SCHEDULE-SETUP.md).  Started from admin.html: PNPSchedule.init({ sb, me, role, TZ }). */
(function () {
  var STORE = { closed: [0], open: "10:00", close: "17:00" };   // used until the saved store hours load (closed: 0 = Monday ... 6 = Sunday)
  function presets() {
    var o = toMin(STORE.open), c = toMin(STORE.close), m = Math.round((o + c) / 2 / 30) * 30;
    function hm(x) { return ("0" + Math.floor(x / 60)).slice(-2) + ":" + ("0" + (x % 60)).slice(-2); }
    return [["Morning", STORE.open, hm(m)], ["Afternoon", hm(m), STORE.close], ["Full day", STORE.open, STORE.close]];
  }
  var DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"], FULL = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
  var S = {}, root, board, calBox, dlg, staff = [], byId = {}, weekStart, data = { shifts: [], closures: [], off: [], appts: [] }, mine = [], ready = false;

  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function add(p) { for (var i = 1; i < arguments.length; i++) if (arguments[i]) p.appendChild(arguments[i]); return p; }
  function $(id) { return document.getElementById(id); }
  function btn(text, cls, fn) { var b = el("button", cls || "", text); b.type = "button"; if (fn) b.onclick = fn; return b; }

  /* ---------- dates and times (all in Vancouver time) ---------- */
  function offMin(d) {
    var n = new Intl.DateTimeFormat("en-US", { timeZone: S.TZ, timeZoneName: "longOffset" }).formatToParts(d).filter(function (x) { return x.type === "timeZoneName"; })[0].value;
    var m = /([+-])(\d\d):?(\d\d)?/.exec(n); if (!m) return 0;
    return (m[1] === "-" ? -1 : 1) * (parseInt(m[2], 10) * 60 + parseInt(m[3] || "0", 10));
  }
  function zonedToUtc(ymd, hm) {   // "2026-12-21", "09:00" in Vancouver -> a real Date
    var p = ymd.split("-"), t = hm.split(":"), g = Date.UTC(+p[0], +p[1] - 1, +p[2], +t[0], +t[1]);
    var o = offMin(new Date(g)), d = new Date(g - o * 60000), o2 = offMin(d);
    if (o2 !== o) d = new Date(g - o2 * 60000);
    return d;
  }
  function parts(d) {
    var o = {}; new Intl.DateTimeFormat("en-CA", { timeZone: S.TZ, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(d).forEach(function (x) { o[x.type] = x.value; });
    return o;
  }
  function ymdOf(d) { var p = parts(d); return p.year + "-" + p.month + "-" + p.day; }
  function hmOf(d) { var p = parts(d); return p.hour + ":" + p.minute; }
  function addDays(ymd, n) { var p = ymd.split("-"), d = new Date(Date.UTC(+p[0], +p[1] - 1, +p[2] + n, 12)); return d.toISOString().slice(0, 10); }
  function dowOf(ymd) { var p = ymd.split("-"), d = new Date(Date.UTC(+p[0], +p[1] - 1, +p[2], 12)).getUTCDay(); return (d + 6) % 7; }   // Monday = 0
  function mondayOf(ymd) { return addDays(ymd, -dowOf(ymd)); }
  function niceDay(ymd) { var p = ymd.split("-"); return new Date(Date.UTC(+p[0], +p[1] - 1, +p[2], 12)).toLocaleDateString("en-CA", { timeZone: "UTC", weekday: "short", month: "short", day: "numeric" }); }
  function nice12(hm) { var t = hm.split(":"), h = +t[0], m = t[1]; return (h % 12 || 12) + (m === "00" ? "" : ":" + m) + (h < 12 ? "am" : "pm"); }
  function span(a, b) { return nice12(hmOf(a)) + " to " + nice12(hmOf(b)); }
  function mins(a, b) { return Math.round((b - a) / 60000); }
  function hrs(m) { return (Math.round(m / 6) / 10).toString().replace(/\.0$/, "") + " h"; }
  function toMin(hm) { var t = String(hm).split(":"); return +t[0] * 60 + +t[1]; }
  function who(id) { var p = byId[id]; if (!p) return "Someone"; return (p.full_name || (p.email || "").split("@")[0] || "Someone").trim(); }
  function first(id) { return who(id).split(/\s+/)[0]; }
  function isAdmin() { return S.role === "admin"; }
  function say(node, t, bad) { node.textContent = t || ""; node.style.color = bad ? "#b0258f" : "#7b68ee"; }
  function friendly(err) {
    var m = (err && err.message) || String(err || "");
    if (/request_feed|request_team_change|admin_decide|cancel_my_request|admin_get_notify|admin_save_approver/i.test(m) && /schema cache|Could not find the function/i.test(m)) return "Requests need one more setup step. An admin needs to run approvals.sql once (steps are in APPROVALS-SETUP.md).";
    if (/schema cache|does not exist|42P01|PGRST20|Could not find the function/i.test(m)) return "The schedule is not switched on yet. An admin needs to run schedule.sql once (steps are in SCHEDULE-SETUP.md).";
    return m;
  }

  /* ---------- look (white and pink, no dark sections) ---------- */
  function css() {
    if ($("sch-css")) return;
    var s = el("style"); s.id = "sch-css";
    var R = "#sch-root ", D = "#sch-dlg ";
    s.textContent = [
      "#sch-root{--pk:#fad4fc;--pk2:#fdf0fe;--pk3:#f3b8f8;--ink:#7b68ee;--mute:#7b68ee;--okbg:#7b68ee;--okfg:#fff;--badbg:#ece8ff;--badfg:#7b68ee;--bad:#b0258f;--ok:#7b68ee;--pv:#7b68ee;color:var(--ink)}",
      R + ":is(h2,h3,h4,b,p,span,label,small,strong,div,li,td,th,summary){color:inherit}",
      "#sch-dlg :is(h3,b,p,span,label,small,strong,div){color:inherit}",
      R + "h2{font-size:2rem;margin:0 0 4px}",
      R + "p.muted{color:var(--mute)}",
      R + ".note,#sch-dlg .note{background:none !important;border:0 !important;border-radius:0 !important;padding:0 !important;color:var(--mute) !important;font-size:.9rem;margin:4px 0 0}",
      R + ".sch-mail input,#sch-root .sch-nav input[type=date]{border:2px solid var(--pk) !important;background:#fff !important;color:var(--ink) !important;border-radius:999px !important;box-shadow:none !important}",
      /* buttons: solid, soft, no outlines, no shadows */
      R + "button,#sch-dlg button{font:inherit;font-weight:700;border:0;border-radius:999px;background:var(--pv);color:#fff;padding:10px 20px;min-height:46px;cursor:pointer;box-shadow:none;transform:none;transition:background-color .15s}",
      R + "button:hover:not(:disabled),#sch-dlg button:hover:not(:disabled){background:#6654e0;transform:none;color:#fff}",
      R + "button.alt,#sch-dlg button.alt{background:var(--pk);color:var(--ink)}",
      R + "button.alt:hover:not(:disabled),#sch-dlg button.alt:hover:not(:disabled){background:var(--pk3);color:var(--ink)}",
      R + "button.good,#sch-dlg button.good{background:#7b68ee;color:#fff}",
      R + "button.good:hover:not(:disabled){background:#7b68ee;color:#fff}",
      R + "button.link,#sch-dlg button.link{background:none;color:var(--mute);text-decoration:underline;min-height:0;padding:4px 6px;font-weight:600}",
      /* hero: what do you need? */
      R + ".sch-hero{background:var(--pk);border-radius:28px;padding:22px 20px 20px;margin:16px 0}",
      R + ".sch-hero h3{margin:0;font-size:1.6rem;color:var(--ink)}",
      R + ".sch-hero p{margin:4px 0 16px;color:var(--ink);opacity:.85}",
      R + ".sch-tiles{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px}",
      R + "button.tile{display:flex;flex-direction:column;align-items:flex-start;gap:4px;text-align:left;background:#fff;color:var(--ink);border-radius:22px;padding:14px 14px 14px;min-height:118px;font-weight:700}",
      R + "button.tile:hover:not(:disabled){background:var(--pk2);color:var(--ink)}",
      R + "button.tile small{font-weight:500;font-size:.8rem;color:var(--mute);line-height:1.3}",
      R + ".ico{width:40px;height:40px;border-radius:50%;background:var(--pk);display:grid;place-items:center;margin-bottom:4px}",
      R + ".ico svg{width:22px;height:22px;fill:none;stroke:var(--ink);stroke-width:2;stroke-linecap:round;stroke-linejoin:round}",
      /* guide card with the rocking document */
      R + ".sch-guide{display:flex;align-items:center;gap:16px;background:#fff;border-radius:24px;padding:14px 18px;margin:12px 0;border:2px solid var(--pk)}",
      R + ".sch-guide svg{width:64px;height:76px;flex:none}",
      R + ".sch-guide b{display:block;font-size:1.1rem}",
      R + ".sch-guide span{display:block;color:var(--mute);font-size:.9rem;margin-top:2px}",
      R + ".sch-guide a{margin-left:auto;flex:none;display:inline-block;background:var(--pv);color:#fff;text-decoration:none;font-weight:700;border-radius:999px;padding:12px 20px}",
      R + ".sch-guide a:hover{background:#6654e0}",
      /* requests */
      R + ".sch-card{background:#fff;border-radius:24px;padding:16px 18px;margin:14px 0;border:2px solid var(--pk)}",
      R + ".sch-card.pinkcard{background:var(--pk2)}",
      R + ".sch-card h3{margin:0 0 10px;font-size:1.25rem;color:var(--ink)}",
      R + ".req{display:flex;gap:12px;align-items:flex-start;justify-content:space-between;padding:12px 0;border-top:2px solid var(--pk2)}",
      R + ".req:first-of-type{border-top:0}",
      R + ".req .what{min-width:0}",
      R + ".req .what b{display:block}",
      R + ".req .what span{display:block;color:var(--mute);font-size:.9rem;margin-top:2px;overflow-wrap:anywhere}",
      R + ".req .acts2{display:flex;flex-direction:column;align-items:flex-end;gap:6px;flex:none}",
      R + ".chip{display:inline-block;border-radius:0;padding:4px 12px;font-size:.8rem;font-weight:700;white-space:nowrap}",
      R + ".chip.wait{background:var(--pk);color:var(--ink)}",
      R + ".chip.yes{background:var(--okbg);color:var(--okfg)}",
      R + ".chip.no{background:var(--badbg);color:var(--badfg)}",
      R + ".req .btnrow{display:flex;gap:8px;flex-wrap:wrap;margin-top:8px}",
      R + ".req .btnrow button{min-height:40px;padding:8px 18px}",
      /* week board */
      R + ".sch-top{display:flex;flex-wrap:wrap;gap:12px;align-items:center;justify-content:space-between;margin:24px 0 12px}",
      R + ".sch-nav{display:flex;flex-wrap:wrap;gap:8px;align-items:center}",
      R + ".sch-nav input[type=date]{min-width:0;max-width:190px;border-radius:999px;border:2px solid var(--pk);padding:9px 14px;font:inherit;background:#fff;color:var(--ink)}",
      R + "h3.sch-week{margin:12px 0 16px;font-size:1.5rem;color:var(--ink)}",
      R + ".sch-tools{display:flex;flex-wrap:wrap;gap:10px;margin:0 0 20px}",
      R + ".sch-board{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:14px}",
      R + ".sch-day{background:#fff;border-radius:0;padding:14px;display:flex;flex-direction:column;gap:10px;min-width:0;border:2px solid var(--pk)}",
      R + ".sch-day.today{background:var(--pk2);border:4px solid var(--pk3);padding:12px}",
      R + ".sch-day.shut{background:#fff;border-color:var(--pk)}",
      R + ".sch-dh{display:flex;align-items:center;justify-content:space-between;gap:8px;min-height:36px;margin-bottom:2px}",
      R + ".sch-dh b{display:flex;flex-wrap:wrap;align-items:center;gap:4px 6px;font-family:var(--font-display,inherit);color:var(--ink);font-size:1.12rem}",
      R + ".sch-dh .tag{font-size:.72rem;font-weight:700;color:var(--ink);background:var(--pk);border-radius:999px;padding:2px 10px;margin-left:0}",
      R + "button.sch-plus{width:36px;height:36px;min-height:0;padding:0;border-radius:50%;font-size:1.4rem;line-height:1;display:grid;place-items:center;background:var(--pk);color:var(--ink)}",
      R + "button.sch-plus:hover:not(:disabled){background:var(--pk3);color:var(--ink)}",
      R + ".it{display:block;width:100%;text-align:left;border:0;border-radius:0;padding:9px 12px;font:inherit;font-size:.92rem;line-height:1.3;min-height:0;cursor:default;box-sizing:border-box}",
      R + "button.it{cursor:pointer;font-weight:400}",
      R + ".it b{display:block;font-weight:700}",
      R + ".it small{display:block;opacity:.8;font-size:.8rem;font-weight:500}",
      R + ".it.shift,#sch-root button.it.shift{background:var(--pk);color:var(--ink)}",
      R + ".it.shift.me,#sch-root button.it.shift.me{background:var(--pk3);color:var(--ink)}",
      R + "button.it.shift:hover:not(:disabled){background:var(--pk3);color:var(--ink)}",
      R + ".it.closed,#sch-root button.it.closed{background:var(--pk2);color:var(--ink);box-shadow:inset 0 0 0 2px var(--pk)}",
      R + "button.it.closed:hover:not(:disabled){background:var(--pk);color:var(--ink)}",
      R + ".it.off,#sch-root button.it.off{background:#fff;color:var(--ink);box-shadow:inset 0 0 0 2px var(--pk3)}",
      R + ".it.sick,#sch-root button.it.sick{background:#e9e4ff;color:var(--ink);box-shadow:inset 5px 0 0 #7b68ee}",
      R + "button.it.off:hover:not(:disabled),#sch-root button.it.sick:hover:not(:disabled){filter:brightness(.97);color:inherit}",
      R + ".it.appt{background:#fff;color:var(--mute);padding:6px 12px;font-size:.85rem}",
      R + ".it.warn{box-shadow:inset 4px 0 0 #7b68ee}",
      R + ".flag{display:block;font-size:.78rem;font-weight:700;color:var(--ink);background:#fff;border-radius:0;padding:3px 8px;margin-top:4px}",
      R + ".flag.shutflag{color:var(--mute);background:#fff}",
      R + ".nothing{color:var(--mute);font-size:.88rem;padding:2px 0}",
      R + ".sch-hours{display:grid;grid-template-columns:1fr auto;gap:6px 16px;max-width:420px}",
      R + ".cal-wrap{overflow-x:auto;border:2px solid var(--pk);border-radius:20px;background:#fff}",
      R + ".cal-grid{min-width:760px}",
      R + ".cal-head,#sch-root .cal-cols{display:grid;grid-template-columns:64px repeat(7,minmax(0,1fr))}",
      R + ".cal-head{background:var(--pk);border-radius:18px 18px 0 0}",
      R + ".cal-dh{padding:10px 4px;text-align:center;font-weight:700;color:var(--ink);font-size:.9rem}",
      R + ".cal-dh.today{background:var(--pk3)}",
      R + ".cal-gutter{position:relative}",
      R + ".cal-gutter span{position:absolute;right:8px;transform:translateY(-50%);font-size:.72rem;font-weight:700;color:var(--mute);background:#fff;padding:0 2px}",
      R + ".cal-gutter span:first-child{transform:none}",
      R + ".cal-col{position:relative;border-left:1px solid var(--pk)}",
      R + ".cal-col.today{background:var(--pk2)}",
      R + ".cal-col.shut{background:var(--pk2)}",
      R + ".cal-line{position:absolute;left:0;right:0;height:0;border-top:1px solid var(--pk)}",
      R + ".cal-shut{position:absolute;top:8px;left:0;right:0;text-align:center;font-style:normal;font-weight:700;color:var(--mute);font-size:.8rem}",
      R + ".cal-b{position:absolute;box-sizing:border-box;border-radius:10px;padding:3px 6px;overflow:hidden;font-size:.74rem;line-height:1.2;color:var(--ink)}",
      R + ".cal-b b{display:block;color:inherit;overflow:hidden;word-break:break-word}",
      R + ".cal-b small{display:block;color:inherit;opacity:.9;overflow:hidden;word-break:break-word}",
      R + ".cal-b.shift{background:var(--pk);box-shadow:inset 4px 0 0 var(--pk3)}",
      R + ".cal-b.shift.me{background:var(--pk3)}",
      R + ".cal-b.appt{background:#7b68ee;color:#fff;z-index:2}",
      R + ".cal-b.appt b,#sch-root .cal-b.appt small{color:#fff}",
      R + ".sch-key{display:flex;flex-wrap:wrap;gap:8px 16px;font-size:.82rem;margin:16px 0 24px;color:var(--mute)}",
      R + ".sch-key span{display:inline-flex;align-items:center;gap:6px}",
      R + ".sch-key i{width:14px;height:14px;border-radius:0;display:inline-block}",
      R + ".sch-mail{display:flex;flex-wrap:wrap;gap:8px;align-items:center}",
      R + ".sch-mail input{flex:1 1 220px;min-width:0;border-radius:999px;border:2px solid var(--pk);padding:10px 16px;font:inherit;background:#fff;color:var(--ink)}",
      "#sch-flash{position:fixed;left:50%;bottom:22px;transform:translateX(-50%);z-index:9999;background:#7b68ee;color:#fff;font-weight:700;font-size:1.05rem;padding:14px 22px;border-radius:999px;max-width:92vw;text-align:center;margin:0}",
      /* pop-ups */
      D.slice(0, -1) + "{border:0;border-radius:28px;padding:24px 22px 20px;max-width:520px;width:94%;box-sizing:border-box;background:#fff;color:#7b68ee}",
      "#sch-dlg::backdrop{background:rgba(91,71,207,.3)}",
      D + "h3{margin:0 0 10px;font-size:1.4rem;color:#7b68ee}",
      D + "label{display:block;margin:14px 0 5px;font-weight:700}",
      D + "select,#sch-dlg input[type=text],#sch-dlg input[type=date],#sch-dlg input[type=time],#sch-dlg input:not([type]){width:100%;box-sizing:border-box;font:inherit;font-size:1rem;border:2px solid #fad4fc;border-radius:16px;padding:11px 14px;background:#fff;color:#7b68ee}",
      D + ".row2{display:flex;gap:10px}#sch-dlg .row2>div{flex:1;min-width:0}",
      D + ".chips{display:flex;flex-wrap:wrap;gap:8px;margin-top:6px}",
      D + ".chips button{min-height:0;padding:7px 16px;font-size:.9rem}",
      D + ".chips button.on{background:#7b68ee;color:#fff}",
      D + ".big{display:flex;flex-direction:column;gap:10px;margin-top:8px}",
      D + ".big button{min-height:60px;font-size:1.1rem;text-align:left;padding:10px 20px;border-radius:22px}",
      D + ".big small{display:block;font-weight:500;font-size:.85rem;opacity:.85}",
      D + ".acts{display:flex;flex-wrap:wrap;gap:10px;margin-top:20px}",
      D + ".acts button{min-height:50px;font-size:1rem}",
      
      D + ".confirm{background:#fdf0fe;border-radius:0;padding:12px 14px;margin-top:14px}",
      D + ".msg{min-height:1.2em;margin:10px 0 0;font-weight:700}",
      D + ".tonybox{background:#fdf0fe;border-radius:0;box-shadow:inset 4px 0 0 #fad4fc;padding:10px 14px;margin:12px 0 0;font-size:.92rem}",
      "@media (max-width:700px){#sch-root .sch-board{grid-template-columns:1fr}#sch-root .sch-tools button{flex:1 1 46%}#sch-dlg .row2{flex-direction:column;gap:0}#sch-root .sch-guide{flex-wrap:wrap}#sch-root .sch-guide a{margin-left:0;width:100%;text-align:center;box-sizing:border-box}#sch-root .req{flex-direction:column}#sch-root .req .acts2{align-items:flex-start;flex-direction:row;flex-wrap:wrap}#sch-root .sch-hero h3{font-size:1.4rem}}"
    ].join("\n");
    document.head.appendChild(s);
  }

  /* ---------- loading ---------- */
  async function loadStaff() {
    var r = await S.sb.from("profiles").select("id,full_name,email,role").in("role", ["staff", "admin"]).order("full_name");
    staff = (r.data || []).filter(function (p) { return p; });
    byId = {}; staff.forEach(function (p) { byId[p.id] = p; });
  }
  async function loadStore() {
    var r = await S.sb.from("store_settings").select("closed_days,open_time,close_time").eq("id", 1).maybeSingle();
    if (r && r.data) STORE = { closed: (r.data.closed_days || []).map(function (d) { return d - 1; }), open: String(r.data.open_time).slice(0, 5), close: String(r.data.close_time).slice(0, 5) };
  }
  function closedNote(ymd, hm) {   // plain sentence if that day/time is outside store hours, otherwise ""
    if (!ymd) return "";
    var d = dowOf(ymd); if (STORE.closed.indexOf(d) >= 0) return "Heads up: the store is closed on " + FULL[d] + "s.";
    if (hm && (toMin(hm) < toMin(STORE.open) || toMin(hm) >= toMin(STORE.close))) return "Heads up: the store is open " + nice12(STORE.open) + " to " + nice12(STORE.close) + ". That time is outside opening hours.";
    return "";
  }
  async function loadWeek() {
    var a = zonedToUtc(weekStart, "00:00"), b = zonedToUtc(addDays(weekStart, 7), "00:00"), end = addDays(weekStart, 6);
    var back = new Date(a.getTime() - 86400000);   // closures that began before this week but run into it
    var res = await Promise.all([
      S.sb.from("shifts").select("id,user_id,start_time,end_time,note,series_id").gte("start_time", a.toISOString()).lt("start_time", b.toISOString()).order("start_time"),
      S.sb.from("closures").select("id,start_time,end_time,label").lt("start_time", b.toISOString()).gte("end_time", a.toISOString()).order("start_time"),
      S.sb.rpc("schedule_off", { p_from: weekStart, p_to: end }),
      S.sb.from("appointments").select("id,service,dog_name,owner_name,start_time,end_time").eq("status", "confirmed").gte("start_time", a.toISOString()).lt("start_time", b.toISOString()).order("start_time")
    ]);
    var bad = res[0].error || res[1].error || res[2].error;
    if (bad) { board.textContent = ""; add(board, el("p", "nothing", friendly(bad))); return false; }
    data = { shifts: res[0].data || [], closures: res[1].data || [], off: res[2].data || [], appts: (res[3] && res[3].data) || [] };
    return true;
  }
  async function loadMine() {
    var r = await S.sb.from("shifts").select("id,user_id,start_time,end_time,note").eq("user_id", S.me.id).gte("start_time", new Date().toISOString()).order("start_time").limit(6);
    mine = r.error ? [] : (r.data || []);
  }

  /* ---------- the board ---------- */
  function offOnDay(o, ymd) { return o.start_date <= ymd && o.end_date >= ymd; }
  function offRange(o, ymd) {   // minutes-in-day range this time-off covers on that day
    if (o.start_time && o.end_time) return [toMin(o.start_time), toMin(o.end_time)];
    return [0, 1440];
  }
  function shiftRange(sh, ymd) {
    var a = new Date(sh.start_time), b = new Date(sh.end_time);
    var s = toMin(hmOf(a)), e = ymdOf(b) === ymd ? toMin(hmOf(b)) : 1440; if (e === 0) e = 1440;
    return [s, e];
  }
  function clashOff(sh) {   // approved time off that overlaps this shift (or null)
    var ymd = ymdOf(new Date(sh.start_time)), r = shiftRange(sh, ymd);
    return data.off.filter(function (o) { return o.user_id === sh.user_id && o.status === "approved" && offOnDay(o, ymd); }).filter(function (o) {
      var q = offRange(o, ymd); return q[0] < r[1] && r[0] < q[1];
    })[0] || null;
  }
  function clashShift(sh) {
    return data.shifts.filter(function (x) { return x.id !== sh.id && x.user_id === sh.user_id && new Date(x.start_time) < new Date(sh.end_time) && new Date(sh.start_time) < new Date(x.end_time); })[0] || null;
  }

  function paintBoard() {
    board.textContent = "";
    var today = ymdOf(new Date());
    for (var i = 0; i < 7; i++) (function (ymd, i) {
      var day = el("div", "sch-day" + (ymd === today ? " today" : ""));
      var h = el("div", "sch-dh"), t = el("span"), storeShut = STORE.closed.indexOf(dowOf(ymd)) >= 0; add(t, el("b", null, niceDay(ymd))); if (ymd === today) add(t, el("span", "tag", "Today"));
      if (storeShut) day.classList.add("shut");
      add(h, t);
      if (isAdmin()) { var p = btn("+", "sch-plus", function () { openAdd(ymd); }); p.setAttribute("aria-label", "Add something on " + niceDay(ymd)); add(h, p); }
      add(day, h);

      var items = [], shiftsToday = [], apptToday = 0, dayStart = zonedToUtc(ymd, "00:00"), dayEnd = zonedToUtc(addDays(ymd, 1), "00:00");
      data.closures.forEach(function (c) {
        var a = new Date(c.start_time), b = new Date(c.end_time);
        if (a < dayEnd && b > dayStart) { var all = a <= dayStart && b >= dayEnd; items.push({ k: all ? -2 : toMin(hmOf(a < dayStart ? dayStart : a)), node: closedNode(c, a, b, all) }); }
      });
      data.off.forEach(function (o) {
        if (!offOnDay(o, ymd)) return;
        items.push({ k: o.start_time ? toMin(o.start_time) - 0.5 : -1, node: offNode(o) });
      });
      data.shifts.forEach(function (sh) {
        if (ymdOf(new Date(sh.start_time)) !== ymd) return; shiftsToday.push(sh);
        items.push({ k: toMin(hmOf(new Date(sh.start_time))), node: shiftNode(sh) });
      });
      data.appts.forEach(function (a) {
        if (ymdOf(new Date(a.start_time)) !== ymd) return; apptToday++;
        items.push({ k: toMin(hmOf(new Date(a.start_time))) + 0.25, node: apptNode(a) });
      });
      var closedAll = data.closures.some(function (c) { return new Date(c.start_time) <= dayStart && new Date(c.end_time) >= dayEnd; });
      if (storeShut) add(day, el("span", "flag shutflag", "Closed every " + FULL[dowOf(ymd)]));
      if (apptToday && !shiftsToday.length && !closedAll && !storeShut) add(day, el("span", "flag", "Bookings but nobody scheduled"));
      items.sort(function (a, b) { return a.k - b.k; });
      if (!items.length && !storeShut) add(day, el("div", "nothing", isAdmin() ? "Nothing yet. Tap + to add." : "Nothing on this day."));
      items.forEach(function (x) { add(day, x.node); });
      add(board, day);
    })(addDays(weekStart, i), i);
    paintGrid(); paintHours(); paintMine();
  }


  /* ---------- week calendar: hours down the side, days across, shifts and appointments as blocks ---------- */
  function paintGrid() {
    if (!calBox) return;
    calBox.textContent = "";
    var today = ymdOf(new Date()), PX = 44;
    var lo = Math.floor(toMin(STORE.open) / 60), hi = Math.ceil(toMin(STORE.close) / 60);
    function inc(m) { var h = Math.floor(m / 60); if (h < lo) lo = h; if (Math.ceil(m / 60) > hi) hi = Math.ceil(m / 60); }
    data.shifts.forEach(function (sh) { var y = ymdOf(new Date(sh.start_time)), r = shiftRange(sh, y); inc(r[0]); inc(Math.min(r[1], 1440)); });
    data.appts.forEach(function (a) { inc(toMin(hmOf(new Date(a.start_time)))); inc(toMin(hmOf(new Date(a.end_time))) || 1440); });
    lo = Math.max(0, lo); hi = Math.min(24, Math.max(hi, lo + 1));
    var H = (hi - lo) * PX;
    var wrap = el("div", "cal-wrap"), g = el("div", "cal-grid");
    var head = el("div", "cal-head"); add(head, el("span", "cal-corner"));
    var cols = el("div", "cal-cols"), gut = el("div", "cal-gutter"); gut.style.height = H + "px";
    for (var h = lo; h < hi; h++) { var l = el("span", null, nice12(("0" + h).slice(-2) + ":00")); l.style.top = ((h - lo) * PX) + "px"; add(gut, l); }
    add(cols, gut);
    for (var i = 0; i < 7; i++) (function (ymd) {
      var d = ymdOf(new Date()) === ymd, shut = STORE.closed.indexOf(dowOf(ymd)) >= 0;
      var hd = el("div", "cal-dh" + (d ? " today" : ""), niceDay(ymd)); add(head, hd);
      var col = el("div", "cal-col" + (d ? " today" : "") + (shut ? " shut" : "")); col.style.height = H + "px";
      for (var q = lo; q < hi; q++) { var ln = el("i", "cal-line"); ln.style.top = ((q - lo) * PX) + "px"; add(col, ln); }
      if (shut) add(col, el("em", "cal-shut", "Closed"));
      function block(cls, a, b, title, sub, tip) {
        var top = Math.max(0, (a - lo * 60)) / 60 * PX, ht = Math.max(22, (Math.min(b, hi * 60) - Math.max(a, lo * 60)) / 60 * PX - 2);
        var n = el("div", "cal-b " + cls); n.style.top = top + "px"; n.style.height = ht + "px"; n.title = tip || title;
        add(n, el("b", null, title)); if (sub) add(n, el("small", null, sub)); add(col, n); return n;
      }
      var items = [];
      data.shifts.forEach(function (sh) { if (ymdOf(new Date(sh.start_time)) !== ymd) return; var r = shiftRange(sh, ymd); items.push({ t: "s", a: r[0], b: r[1], o: sh }); });
      data.appts.forEach(function (ap) { if (ymdOf(new Date(ap.start_time)) !== ymd) return; var a = toMin(hmOf(new Date(ap.start_time))), b = toMin(hmOf(new Date(ap.end_time))) || 1440; if (b <= a) b = a + 60; items.push({ t: "a", a: a, b: b, o: ap }); });
      /* side-by-side lanes for overlapping blocks */
      items.sort(function (x, y) { return x.a - y.a || x.b - y.b; });
      var lanes = [];
      items.forEach(function (it) { var k = 0; while (lanes[k] && lanes[k] > it.a) k++; lanes[k] = it.b; it.lane = k; });
      items.forEach(function (it) {
        var nL = lanes.length, n;
        if (it.t === "s") { var sh = it.o; n = block("shift" + (sh.user_id === S.me.id ? " me" : ""), it.a, it.b, first(sh.user_id), nice12(("0" + Math.floor(it.a / 60)).slice(-2) + ":" + ("0" + (it.a % 60)).slice(-2)) + " to " + nice12(("0" + Math.floor((it.b % 1440) / 60)).slice(-2) + ":" + ("0" + (it.b % 60)).slice(-2)), who(sh.user_id) + " " + span(new Date(sh.start_time), new Date(sh.end_time))); }
        else { var ap = it.o; n = block("appt", it.a, it.b, nice12(hmOf(new Date(ap.start_time))) + " " + (ap.service || "Booking"), [ap.dog_name, ap.owner_name].filter(Boolean).join(" - ")); }
        n.style.left = "calc(" + (it.lane * 100 / nL) + "% + 2px)"; n.style.width = "calc(" + (100 / nL) + "% - 4px)";
      });
      add(cols, col);
    })(addDays(weekStart, i));
    add(g, head); add(g, cols); add(wrap, g); add(calBox, wrap);
  }

  function shiftNode(sh) {
    var a = new Date(sh.start_time), b = new Date(sh.end_time), isMe = sh.user_id === S.me.id;
    var n = el(isAdmin() ? "button" : "div", "it shift" + (isMe ? " me" : ""));
    if (isAdmin()) n.type = "button";
    add(n, el("b", null, (isMe ? "You" : first(sh.user_id)) + ": " + span(a, b)));
    if (sh.note) add(n, el("small", null, sh.note));
    var o = clashOff(sh), c = clashShift(sh);
    var shut = STORE.closed.indexOf(dowOf(ymdOf(a))) >= 0;
    if (shut) { n.classList.add("warn"); add(n, el("span", "flag", "Store is closed this day")); }
    if (o || c) { n.classList.add("warn"); add(n, el("span", "flag", o ? (o.kind === "sick" ? "Marked sick this time" : "Has time off this time") : "Overlaps another shift")); }
    if (isAdmin()) n.onclick = function () { openShift(sh); };
    return n;
  }
  function closedNode(c, a, b, all) {
    var n = el(isAdmin() ? "button" : "div", "it closed"); if (isAdmin()) { n.type = "button"; n.onclick = function () { openClosure(c); }; }
    add(n, el("b", null, all ? "Closed all day" : "Closed " + span(a, b)), el("small", null, c.label));
    return n;
  }
  function offNode(o) {
    var sick = o.kind === "sick", n = el(isAdmin() ? "button" : "div", "it " + (sick ? "sick" : "off")); if (isAdmin()) { n.type = "button"; n.onclick = function () { openOff(o); }; }
    var when = o.start_time ? " " + nice12(o.start_time.slice(0, 5)) + " to " + nice12(o.end_time.slice(0, 5)) : " all day";
    add(n, el("b", null, first(o.user_id) + (sick ? " is sick" : " is off") + (o.status === "pending" ? " (waiting for approval)" : "")), el("small", null, when.trim().replace(/^./, function (c) { return c.toUpperCase(); }) + (o.reason && isAdmin() && !sick ? " - " + o.reason : "")));
    return n;
  }
  function apptNode(a) {
    var n = el("div", "it appt");
    add(n, el("b", null, nice12(hmOf(new Date(a.start_time))) + " " + (a.service || "Booking")), el("small", null, [a.dog_name, a.owner_name].filter(Boolean).join(" - ")));
    return n;
  }

  function paintHours() {
    var box = $("sch-hours"); if (!box) return; box.textContent = "";
    if (!isAdmin()) { box.parentNode.classList.add("hidden"); return; }
    box.parentNode.classList.remove("hidden");
    var tot = {}; data.shifts.forEach(function (s) { tot[s.user_id] = (tot[s.user_id] || 0) + mins(new Date(s.start_time), new Date(s.end_time)); });
    var ids = Object.keys(tot); if (!ids.length) { add(box, el("p", "nothing", "No shifts this week yet.")); return; }
    ids.sort(function (a, b) { return tot[b] - tot[a]; }).forEach(function (id) { add(box, el("span", null, who(id)), el("b", null, hrs(tot[id]))); });
  }
  function paintMine() {
    var box = $("sch-mine"); if (!box) return; box.textContent = "";
    if (!mine.length) { add(box, el("p", "nothing", "You have no shifts coming up yet.")); return; }
    mine.forEach(function (s) {
      var a = new Date(s.start_time), b = new Date(s.end_time), n = el("div", "it shift me");
      add(n, el("b", null, niceDay(ymdOf(a)) + ": " + span(a, b))); if (s.note) add(n, el("small", null, s.note));
      add(box, n); n.style.marginBottom = "6px";
    });
  }

  /* ---------- the pop-up ---------- */
  function openDlg(title) { dlg.textContent = ""; add(dlg, el("h3", null, title)); if (!dlg.open) { try { dlg.showModal(); } catch (e) { dlg.setAttribute("open", ""); } } }
  function closeDlg() { try { dlg.close(); } catch (e) { dlg.removeAttribute("open"); } }
  function field(label, input, hint) { var w = el("div"); var l = el("label", null, label); if (input.id) l.htmlFor = input.id; add(w, l, input); if (hint) add(w, el("p", "note", hint)); return w; }
  function input(type, id, val, extra) { var i = el("input"); i.type = type; i.id = id; if (val != null) i.value = val; if (extra) Object.keys(extra).forEach(function (k) { i.setAttribute(k, extra[k]); }); return i; }
  function workerSelect(id, val) {
    var s = el("select"); s.id = id;
    staff.forEach(function (p) { var o = el("option", null, who(p.id) + (p.role === "admin" ? " (admin)" : "")); o.value = p.id; add(s, o); });
    if (val) s.value = val; return s;
  }
  function msgLine() { var m = el("p", "msg"); m.id = "sch-msg"; m.setAttribute("role", "status"); return m; }
  function actions() { var a = el("div", "acts"); for (var i = 0; i < arguments.length; i++) add(a, arguments[i]); return a; }
  function confirmDelete(row, text, doIt, extra) {   // a plain "are you sure" inside the pop-up (no browser pop-ups)
    var c = el("div", "confirm"); add(c, el("b", null, text)); var r = actions(btn("Yes, delete", "", doIt), extra || null, btn("No, keep it", "alt", function () { c.remove(); }));
    add(c, r); add(row.parentNode, c); c.scrollIntoView({ block: "nearest" });
  }
  async function run(msg, fn, done) {
    try { var r = await fn(); if (r && r.error) throw r.error; closeDlg(); await refresh(); if (done) done(r); }
    catch (e) { say(msg, friendly(e), true); var b = dlg.querySelectorAll(".acts button"); for (var i = 0; i < b.length; i++) b[i].disabled = false; }
  }
  function lock() { var b = dlg.querySelectorAll(".acts button"); for (var i = 0; i < b.length; i++) b[i].disabled = true; }

  function openAdd(ymd) {
    openDlg("What do you want to add on " + niceDay(ymd) + "?");
    var big = el("div", "big");
    var b1 = btn("", "", function () { openShift(null, ymd); }); add(b1, el("span", null, "A worker's shift"), el("small", null, "Who is working, and when"));
    var b2 = btn("", "alt", function () { openOff(null, ymd); }); add(b2, el("span", null, "Time off or a sick day"), el("small", null, "A worker is away, all day or part of the day"));
    var b3 = btn("", "alt", function () { openClosure(null, ymd); }); add(b3, el("span", null, "Closed or blocked off"), el("small", null, "A holiday, a staff meeting, a closed afternoon"));
    add(big, b1, b2, b3); add(dlg, big, actions(btn("Cancel", "alt", closeDlg)));
  }

  function openShift(sh, ymd, user) {
    var edit = !!sh, a = edit ? new Date(sh.start_time) : null, b = edit ? new Date(sh.end_time) : null;
    openDlg(edit ? "Change this shift" : "Add a shift");
    var who_ = workerSelect("sch-w", edit ? sh.user_id : (user || S.me.id));
    var d = input("date", "sch-d", edit ? ymdOf(a) : ymd), t1 = input("time", "sch-t1", edit ? hmOf(a) : presets()[2][1]), t2 = input("time", "sch-t2", edit ? hmOf(b) : presets()[2][2]);
    var note = input("text", "sch-n", edit ? (sh.note || "") : "", { maxlength: 300, placeholder: "Optional, e.g. opening, grooming day" });
    add(dlg, field("1. Who is working?", who_), field("2. Which day?", d));
    var chips = el("div", "chips"); presets().forEach(function (p) { add(chips, btn(p[0] + " " + nice12(p[1]) + "-" + nice12(p[2]), "alt", function () { t1.value = p[1]; t2.value = p[2]; })); });
    add(dlg, el("label", null, "3. What time? Tap one, or type your own"), chips);
    var row = el("div", "row2"); add(row, field("Starts", t1), field("Ends", t2)); add(dlg, row, field("4. Note (you can skip this)", note));
    var rep = null, repDays = [], repWeeks = null;
    if (!edit) {
      rep = el("div"); var cb = input("checkbox", "sch-rep"); cb.style.cssText = "width:auto;margin-right:8px"; var cl = el("label"); cl.htmlFor = "sch-rep"; add(cl, cb, document.createTextNode("Repeat every week (their usual week)"));
      var more = el("div"); more.style.display = "none"; var dchips = el("div", "chips");
      DAYS.forEach(function (n, i) { var c = btn(n + (STORE.closed.indexOf(i) >= 0 ? " (closed)" : ""), "alt", function () { var k = repDays.indexOf(i + 1); if (k < 0) { repDays.push(i + 1); c.classList.add("on"); } else { repDays.splice(k, 1); c.classList.remove("on"); } }); add(dchips, c); });
      repWeeks = el("select"); repWeeks.id = "sch-wk"; [1, 2, 3, 4, 6, 8, 12, 26].forEach(function (n) { var o = el("option", null, n === 1 ? "this week only" : "for " + n + " weeks"); o.value = n; add(repWeeks, o); }); repWeeks.value = 4;
      add(more, el("label", null, "Which days?"), dchips, field("How long?", repWeeks), el("p", "note", "Starts from the day above. Anything already there is skipped, never doubled."));
      cb.onchange = function () { more.style.display = cb.checked ? "" : "none"; if (cb.checked && !repDays.length) { repDays.push(dowOf(d.value) + 1); var cs = dchips.children; for (var i = 0; i < cs.length; i++) if (i === dowOf(d.value)) cs[i].classList.add("on"); } };
      add(rep, cl, more); add(dlg, rep);
    }
    var msg = msgLine(); add(dlg, msg);
    var warned = false, save = btn(edit ? "Save changes" : "Add shift", "", async function () {
      var day = d.value, s = t1.value, e = t2.value;
      if (!day || !s || !e) return say(msg, "Please fill in the day, start and end.", true);
      var start = zonedToUtc(day, s), end = zonedToUtc(day, e); if (end <= start) end = zonedToUtc(addDays(day, 1), e);   // past midnight = next day
      if (mins(start, end) > 16 * 60) return say(msg, "A shift can be 16 hours at most.", true);
      var user_ = who_.value, repeating = rep && $("sch-rep").checked;
      if (!repeating && !warned) {   // gentle warnings, never blocking
        var tmp = { id: edit ? sh.id : null, user_id: user_, start_time: start.toISOString(), end_time: end.toISOString() }, w = [];
        if (STORE.closed.indexOf(dowOf(day)) >= 0) w.push("The store is closed on " + FULL[dowOf(day)] + "s.");
        if (clashShift(tmp)) w.push(first(user_) + " already has a shift that overlaps this one.");
        if (clashOff(tmp)) w.push(first(user_) + " is off (or sick) at this time.");
        if (w.length) { warned = true; save.textContent = "Save anyway"; return say(msg, w.join(" ") + " Tap Save anyway if that is okay.", true); }
      }
      lock(); say(msg, "Saving...");
      if (repeating) {
        if (!repDays.length) { save.disabled = false; return say(msg, "Pick at least one day to repeat on.", true); }
        run(msg, function () { return S.sb.rpc("admin_add_shifts_repeat", { p_user: user_, p_date: day, p_from: s, p_to: e, p_days: repDays.slice().sort(), p_weeks: +repWeeks.value, p_note: note.value }); }, function (r) { done("Done! " + (r && r.data != null ? r.data : "The") + " shifts were added for " + first(user_) + ".")(); });
      } else {
        run(msg, function () { return S.sb.rpc("admin_save_shift", { p_id: edit ? sh.id : null, p_user: user_, p_start: start.toISOString(), p_end: end.toISOString(), p_note: note.value }); }, done(edit ? "Done! The shift was changed." : "Done! " + first(user_) + "'s shift was added."));
      }
    });
    var acts = actions(save);
    if (edit) {
      var del = btn("Delete", "alt", function () {
        var extra = sh.series_id ? btn("Delete this and all later ones", "", function () { lock(); run(msg, function () { return S.sb.rpc("admin_delete_shift", { p_id: sh.id, p_and_later: true }); }, done("Done! Those shifts were deleted.")); }) : null;
        if (extra) extra.className = "alt";
        confirmDelete(acts, "Delete " + first(sh.user_id) + "'s shift on " + niceDay(ymdOf(a)) + "?", function () { lock(); run(msg, function () { return S.sb.rpc("admin_delete_shift", { p_id: sh.id, p_and_later: false }); }, done("Done! The shift was deleted.")); }, extra);
      });
      add(acts, del);
    }
    add(acts, btn("Cancel", "alt", closeDlg)); add(dlg, acts);
  }

  function openClosure(c, ymd) {
    var edit = !!c, a = edit ? new Date(c.start_time) : null, b = edit ? new Date(c.end_time) : null;
    openDlg(edit ? "Change closed time" : "Close or block off time");
    var label = input("text", "sch-l", edit ? c.label : "", { maxlength: 120, placeholder: "e.g. Holiday, Staff meeting, Closed for cleaning" });
    var d1 = input("date", "sch-d1", edit ? ymdOf(a) : ymd), d2 = input("date", "sch-d2", edit ? ymdOf(new Date(b.getTime() - 1)) : ymd);
    var allCb = input("checkbox", "sch-all"); allCb.style.cssText = "width:auto;margin-right:8px";
    var t1 = input("time", "sch-ct1", edit ? hmOf(a) : "12:00"), t2 = input("time", "sch-ct2", edit ? hmOf(b) : "13:00");
    var times = el("div", "row2"); add(times, field("From", t1), field("To", t2));
    var allDay = edit ? (hmOf(a) === "00:00" && hmOf(b) === "00:00") : true; allCb.checked = allDay; times.style.display = allDay ? "none" : "";
    allCb.onchange = function () { times.style.display = allCb.checked ? "none" : ""; };
    var al = el("label"); al.htmlFor = "sch-all"; add(al, allCb, document.createTextNode("Closed all day"));
    var r = el("div", "row2"); add(r, field("First day", d1), field("Last day", d2));
    add(dlg, field("1. Why? (for example: Holiday)", label), r, al, times);
    var msg = msgLine(); add(dlg, msg);
    var save = btn(edit ? "Save changes" : "Save", "", function () {
      if (!label.value.trim()) return say(msg, "Please say why, for example Holiday.", true);
      if (!d1.value || !d2.value || d2.value < d1.value) return say(msg, "The last day must be the same day or later.", true);
      var s, e;
      if (allCb.checked) { s = zonedToUtc(d1.value, "00:00"); e = zonedToUtc(addDays(d2.value, 1), "00:00"); }
      else { s = zonedToUtc(d1.value, t1.value); e = zonedToUtc(d2.value, t2.value); if (e <= s) return say(msg, "The end must be after the start.", true); }
      lock(); say(msg, "Saving..."); run(msg, function () { return S.sb.rpc("admin_save_closure", { p_id: edit ? c.id : null, p_start: s.toISOString(), p_end: e.toISOString(), p_label: label.value }); }, done("Done! Saved."));
    });
    var acts = actions(save);
    if (edit) add(acts, btn("Delete", "alt", function () { confirmDelete(acts, "Delete this closed time?", function () { lock(); run(msg, function () { return S.sb.rpc("admin_delete_closure", { p_id: c.id }); }, done("Done! Removed.")); }); }));
    add(acts, btn("Cancel", "alt", closeDlg)); add(dlg, acts);
  }

  function openOff(o, ymd) {   // admin: add or remove time off / sick for anyone
    if (o) {
      openDlg(first(o.user_id) + (o.kind === "sick" ? " - sick day" : " - time off"));
      add(dlg, el("p", null, niceDay(o.start_date) + (o.end_date !== o.start_date ? " to " + niceDay(o.end_date) : "") + (o.start_time ? ", " + nice12(o.start_time.slice(0, 5)) + " to " + nice12(o.end_time.slice(0, 5)) : ", all day")));
      if (o.reason) add(dlg, el("p", "note", o.reason));
      if (o.status === "pending") add(dlg, el("p", "note", "This request is waiting for approval. Approve or decline it on the Time Clock tab."));
      var msg = msgLine(), acts = actions(btn("Remove this", "", function () { confirmDelete(acts, "Remove this " + (o.kind === "sick" ? "sick day" : "time off") + " for " + first(o.user_id) + "?", function () { lock(); run(msg, function () { return S.sb.rpc("admin_delete_time_off", { p_id: o.id }); }, done("Done! Removed.")); }); }), btn("Close", "alt", closeDlg));
      add(dlg, msg, acts); return;
    }
    openDlg("Time off or sick day");
    var kind = el("select"); kind.id = "sch-k"; [["time_off", "Time off"], ["sick", "Sick day"]].forEach(function (k) { var x = el("option", null, k[1]); x.value = k[0]; add(kind, x); });
    var w = workerSelect("sch-ow"), d1 = input("date", "sch-od1", ymd), d2 = input("date", "sch-od2", ymd), why = input("text", "sch-or", "", { maxlength: 250, placeholder: "Optional" });
    var part = input("checkbox", "sch-part"); part.style.cssText = "width:auto;margin-right:8px"; var pl = el("label"); pl.htmlFor = "sch-part"; add(pl, part, document.createTextNode("Only part of the day"));
    var t1 = input("time", "sch-ot1", "13:00"), t2 = input("time", "sch-ot2", "17:00"), times = el("div", "row2"); add(times, field("From", t1), field("To", t2)); times.style.display = "none";
    var r = el("div", "row2"), dayTwo = field("Last day", d2); add(r, field("First day", d1), dayTwo);
    part.onchange = function () { times.style.display = part.checked ? "" : "none"; if (part.checked) d2.value = d1.value; dayTwo.style.display = part.checked ? "none" : ""; };
    d1.onchange = function () { if (d2.value < d1.value || part.checked) d2.value = d1.value; };
    add(dlg, field("1. Who?", w), field("2. What kind?", kind), r, pl, times, field("Note (you can skip this)", why));
    var msg2 = msgLine(); add(dlg, msg2);
    add(dlg, actions(btn("Save", "", function () {
      if (!d1.value || !d2.value || d2.value < d1.value) return say(msg2, "The last day must be the same day or later.", true);
      if (part.checked && (!t1.value || !t2.value || t2.value <= t1.value)) return say(msg2, "The to time must be after the from time.", true);
      lock(); say(msg2, "Saving...");
      run(msg2, function () { return S.sb.rpc("admin_add_time_off", { p_user: w.value, p_start: d1.value, p_end: part.checked ? d1.value : d2.value, p_kind: kind.value, p_from: part.checked ? t1.value : null, p_to: part.checked ? t2.value : null, p_reason: why.value }); }, done("Done! It is on the schedule."));
    }), btn("Cancel", "alt", closeDlg)));
  }

  /* ---------- requests: everything goes to Tony, the answer comes back here ---------- */
  var APPROVER = "Tony", GUIDE_URL = "docs/Schedule-Easy-Guide.pdf", myFeed = [], allFeed = [], feedOk = true;
  var ICON = {
    sick: '<path d="M12 21s-7-4.5-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 11c0 5.5-7 10-7 10z"/>',
    days: '<path d="M4 6h16v14H4zM4 10h16M8 3v4M16 3v4"/>',
    part: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    swap: '<path d="M7 7h11l-3-3M17 17H6l3 3"/>',
    plus: '<circle cx="12" cy="12" r="9"/><path d="M12 8v8M8 12h8"/>',
    fix: '<path d="M4 20h4L19 9l-4-4L4 16v4z"/>',
    forgot: '<circle cx="12" cy="12" r="9"/><path d="M12 7v6M12 16.5v.5"/>',
    chat: '<path d="M4 5h16v11H9l-5 4V5z"/>'
  };
  function tile(icon, title, sub, fn) {
    var b = btn("", "tile", fn), ic = el("span", "ico"); ic.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true">' + ICON[icon] + "</svg>";
    add(b, ic, el("span", null, title), el("small", null, sub)); return b;
  }
  function tonyBox() { return el("p", "tonybox", "This goes to " + APPROVER + " by email. He taps Yes or No. You will see his answer under My requests on this page."); }
  function sent() { return done("Done! Sent to " + APPROVER + ". His answer will show under My requests."); }
  function rowOf(a, b) { var r = el("div", "row2"); add(r, a, b); return r; }
  function sendTeam(msg, kind, day, from, to, shift, details) {
    lock(); say(msg, "Sending...");
    run(msg, function () { return S.sb.rpc("request_team_change", { p_kind: kind, p_day: day || null, p_from: from || null, p_to: to || null, p_shift: shift || null, p_details: details || null }); }, sent());
  }

  function openSick() {   // anyone on staff: "I am sick"
    openDlg("I am sick");
    add(dlg, el("p", null, "Please also call the store if you can."));
    var today = ymdOf(new Date()), d = input("date", "sch-sd", today);
    var part = input("checkbox", "sch-sp"); part.style.cssText = "width:auto;margin-right:8px"; var pl = el("label"); pl.htmlFor = "sch-sp"; add(pl, part, document.createTextNode("Only part of the day (leaving early or coming in late)"));
    var t1 = input("time", "sch-st1", "13:00"), t2 = input("time", "sch-st2", "17:00"), times = rowOf(field("From", t1), field("To", t2)); times.style.display = "none";
    part.onchange = function () { times.style.display = part.checked ? "" : "none"; };
    var note = input("text", "sch-sn", "", { maxlength: 250, placeholder: "Optional" });
    add(dlg, field("1. Which day?", d), pl, times, field("2. Note (you can skip this)", note), tonyBox());
    var msg = msgLine(); add(dlg, msg);
    add(dlg, actions(btn("3. Send", "", function () {
      if (!d.value) return say(msg, "Please pick the day.", true);
      if (part.checked && (!t1.value || !t2.value || t2.value <= t1.value)) return say(msg, "The to time must be after the from time.", true);
      lock(); say(msg, "Sending...");
      run(msg, function () { return S.sb.rpc("report_sick", { p_date: d.value, p_from: part.checked ? t1.value : null, p_to: part.checked ? t2.value : null, p_note: note.value }); }, function () { weekStart = mondayOf(d.value); setWeekInput(); refresh(); sent()(); });
    }), btn("Cancel", "alt", closeDlg)));
  }
  function openDaysOff() {
    openDlg("Ask for days off");
    var t = addDays(ymdOf(new Date()), 1), d1 = input("date", "sch-f1", t), d2 = input("date", "sch-f2", t), why = input("text", "sch-fr", "", { maxlength: 300, placeholder: "Optional, e.g. family trip" });
    d1.onchange = function () { if (d2.value < d1.value) d2.value = d1.value; };
    add(dlg, field("1. First day off", d1), field("2. Last day off (the same day if it is just one day)", d2), field("3. Reason (you can skip this)", why), tonyBox());
    var msg = msgLine(); add(dlg, msg);
    add(dlg, actions(btn("4. Send", "", function () {
      if (!d1.value || !d2.value || d2.value < d1.value) return say(msg, "The last day must be the same day or later.", true);
      lock(); say(msg, "Sending..."); run(msg, function () { return S.sb.rpc("request_time_off", { p_start: d1.value, p_end: d2.value, p_reason: why.value }); }, sent());
    }), btn("Cancel", "alt", closeDlg)));
  }
  function openPartOff() {
    openDlg("Ask for part of a day off");
    var d = input("date", "sch-pd", addDays(ymdOf(new Date()), 1)), t1 = input("time", "sch-pt1", "13:00"), t2 = input("time", "sch-pt2", "17:00"), why = input("text", "sch-pr", "", { maxlength: 300, placeholder: "Optional, e.g. dentist" });
    add(dlg, field("1. Which day?", d), el("label", null, "2. Which hours will you be away?"), rowOf(field("From", t1), field("To", t2)), field("3. Reason (you can skip this)", why), tonyBox());
    var msg = msgLine(); add(dlg, msg);
    add(dlg, actions(btn("4. Send", "", function () {
      if (!d.value || !t1.value || !t2.value || t2.value <= t1.value) return say(msg, "Please pick a day and a to time that is after the from time.", true);
      lock(); say(msg, "Sending..."); run(msg, function () { return S.sb.rpc("request_time_off_part", { p_date: d.value, p_from: t1.value, p_to: t2.value, p_reason: why.value }); }, sent());
    }), btn("Cancel", "alt", closeDlg)));
  }
  function openChangeShift() {
    openDlg("Change one of my shifts");
    if (!mine.length) { add(dlg, el("p", null, "You have no shifts coming up, so there is nothing to change. Use \"Work an extra day\" to ask for a new one."), actions(btn("OK", "alt", closeDlg))); return; }
    var sel = el("select"); sel.id = "sch-cs";
    mine.forEach(function (s, i) { var o = el("option", null, niceDay(ymdOf(new Date(s.start_time))) + ": " + span(new Date(s.start_time), new Date(s.end_time))); o.value = i; add(sel, o); });
    var t1 = input("time", "sch-ct1", ""), t2 = input("time", "sch-ct2", ""), why = input("text", "sch-cn", "", { maxlength: 300, placeholder: "Optional, e.g. doctor visit" });
    function fill() { var s = mine[sel.value]; t1.value = hmOf(new Date(s.start_time)); t2.value = hmOf(new Date(s.end_time)); }
    sel.onchange = fill; fill();
    add(dlg, field("1. Which shift?", sel), el("label", null, "2. What time would you like instead?"), rowOf(field("Starts", t1), field("Ends", t2)), field("3. Why? (you can skip this)", why), tonyBox());
    var msg = msgLine(); add(dlg, msg);
    add(dlg, actions(btn("4. Send", "", function () {
      var s = mine[sel.value]; if (!t1.value || !t2.value || t1.value === t2.value) return say(msg, "Please fill in the start and end time.", true);
      sendTeam(msg, "change_shift", ymdOf(new Date(s.start_time)), t1.value, t2.value, s.id, why.value);
    }), btn("Cancel", "alt", closeDlg)));
  }
  function openExtra() {
    openDlg("Work an extra day");
    var d = input("date", "sch-xd", addDays(ymdOf(new Date()), 1)), t1 = input("time", "sch-xt1", presets()[2][1]), t2 = input("time", "sch-xt2", presets()[2][2]), why = input("text", "sch-xn", "", { maxlength: 300, placeholder: "Optional" });
    var chips = el("div", "chips"); presets().forEach(function (p) { add(chips, btn(p[0] + " " + nice12(p[1]) + "-" + nice12(p[2]), "alt", function () { t1.value = p[1]; t2.value = p[2]; })); });
    add(dlg, field("1. Which day?", d), el("label", null, "2. What time? Tap one, or type your own"), chips, rowOf(field("Starts", t1), field("Ends", t2)), field("3. Note (you can skip this)", why), tonyBox());
    var msg = msgLine(), warned = false; add(dlg, msg);
    add(dlg, actions(btn("4. Send", "", function () {
      if (!d.value || !t1.value || !t2.value || t1.value === t2.value) return say(msg, "Please fill in the day, start and end.", true);
      var cn = closedNote(d.value); if (cn && !warned) { warned = true; return say(msg, cn + " Press Send again if you still want to ask.", true); }
      sendTeam(msg, "extra_shift", d.value, t1.value, t2.value, null, why.value);
    }), btn("Cancel", "alt", closeDlg)));
  }
  function openForgot() {
    openDlg("I forgot to clock in or out");
    add(dlg, el("p", null, "Tell us the day and the times you really worked. When " + APPROVER + " says yes, the shift is added to your timesheet."));
    var d = input("date", "sch-gd", addDays(ymdOf(new Date()), -1)), t1 = input("time", "sch-gt1", STORE.open), t2 = input("time", "sch-gt2", STORE.close), why = input("text", "sch-gn", "", { maxlength: 300, placeholder: "e.g. I forgot to clock in" });
    add(dlg, field("1. Which day did you work?", d), el("label", null, "2. The times you really worked"), rowOf(field("I arrived", t1), field("I left", t2)), field("3. Why? (you can skip this)", why), tonyBox());
    var msg = msgLine(); add(dlg, msg);
    add(dlg, actions(btn("4. Send", "", function () {
      if (!d.value || !t1.value || !t2.value || t1.value === t2.value) return say(msg, "Please fill in the day, when you arrived and when you left.", true);
      if (d.value > ymdOf(new Date())) return say(msg, "That day has not happened yet.", true);
      sendTeam(msg, "forgot_clock", d.value, t1.value, t2.value, null, why.value);
    }), btn("Cancel", "alt", closeDlg)));
  }
  function openOther() {
    openDlg("Something else");
    var ta = el("textarea"); ta.id = "sch-ot"; ta.rows = 4; ta.maxLength = 300; ta.placeholder = "Write it here in your own words. For example: can I swap my Friday shift with Alex?"; ta.style.cssText = "width:100%;box-sizing:border-box;font:inherit;border:2px solid #fad4fc;border-radius:16px;padding:11px 14px;color:#7b68ee";
    add(dlg, field("1. What do you need?", ta), tonyBox());
    var msg = msgLine(); add(dlg, msg);
    add(dlg, actions(btn("2. Send", "", function () {
      if (ta.value.trim().length < 3) return say(msg, "Please write what you need.", true);
      sendTeam(msg, "other", null, null, null, null, ta.value);
    }), btn("Cancel", "alt", closeDlg)));
  }
  function goClock() {
    var t = document.querySelector('nav.tabs button[data-tab="clock"]'); if (t) { t.click(); try { window.scrollTo(0, 0); } catch (e) {} }
    setTimeout(function () { flash("Press the Fix my time button next to the day that is wrong."); }, 200);
  }

  /* ---------- the request lists ---------- */
  async function loadFeed() {
    try {
      var a = await S.sb.rpc("request_feed", { p_all: false });
      feedOk = !a.error; myFeed = a.error ? [] : (a.data || []);
      if (isAdmin() && feedOk) { var b = await S.sb.rpc("request_feed", { p_all: true }); allFeed = b.error ? [] : (b.data || []); }
    } catch (e) { feedOk = false; }
    paintFeed();
  }
  function statusChip(r) {
    if (r.status === "pending") return el("span", "chip wait", "Waiting for " + APPROVER);
    if (r.status === "approved") return el("span", "chip yes", "Approved");
    return el("span", "chip no", "Not approved");
  }
  function paintFeed() {
    var box = $("sch-myreq"); if (box) {
      box.textContent = "";
      if (!feedOk) add(box, el("p", "nothing", "Requests need one more setup step. Ask Mike to run approvals.sql (steps are in APPROVALS-SETUP.md)."));
      else if (!myFeed.length) add(box, el("p", "nothing", "Nothing yet. When you ask for something, it shows here with " + APPROVER + "'s answer."));
      myFeed.forEach(function (r) {
        var row = el("div", "req"), what = el("div", "what"), side = el("div", "acts2");
        add(what, el("b", null, r.label.charAt(0).toUpperCase() + r.label.slice(1)), el("span", null, r.summary));
        if (r.status !== "pending" && r.note) add(what, el("span", null, "Note: " + r.note));
        add(side, statusChip(r));
        if (r.status === "pending") add(side, btn("Take it back", "link", function () {
          this.disabled = true; S.sb.rpc("cancel_my_request", { p_kind: r.kind, p_id: r.id }).then(function (x) { if (x.error) flash(friendly(x.error)); else flash("Done! Your request was taken back."); refresh(); });
        }));
        add(row, what, side); add(box, row);
      });
    }
    var w = $("sch-waiting"); if (w) {
      var pend = allFeed.filter(function (r) { return r.status === "pending"; });
      w.style.display = pend.length ? "" : "none"; w.textContent = "";
      if (!pend.length) return;
      add(w, el("h3", null, pend.length + (pend.length === 1 ? " request is" : " requests are") + " waiting for an answer"), el("p", "note", APPROVER + " also gets each one by email. Whoever answers first decides, and the worker is told."));
      pend.forEach(function (r) {
        var row = el("div", "req"), what = el("div", "what");
        add(what, el("b", null, who(r.user_id) + " asks for " + r.label), el("span", null, r.summary));
        var br = el("div", "btnrow");
        function decide(ok) { return function () {
          var bs = row.querySelectorAll("button"); for (var i = 0; i < bs.length; i++) bs[i].disabled = true;
          S.sb.rpc("admin_decide", { p_kind: r.kind, p_id: r.id, p_approve: ok, p_note: null }).then(function (x) {
            if (x.error) { flash(friendly(x.error)); for (var j = 0; j < bs.length; j++) bs[j].disabled = false; return; }
            flash(ok ? "Done! Approved. " + who(r.user_id).split(" ")[0] + " is told." : "Done! Not approved. " + who(r.user_id).split(" ")[0] + " is told."); refresh();
          });
        }; }
        add(br, btn("Approve", "good", decide(true)), btn("Say no", "alt", decide(false))); add(what, br); add(row, what); add(w, row);
      });
    }
  }
  async function loadNotify() {
    var inp = $("sch-mailin"), st = $("sch-mailst"); if (!inp) return;
    var r = await S.sb.rpc("admin_get_notify");
    if (r.error) { st.textContent = "Not switched on yet. Run approvals.sql first."; return; }
    inp.value = (r.data && r.data.approver_email) || "";
    st.textContent = r.data && r.data.email_ready ? "Emails are switched on." : "Emails are not switched on yet. Requests still show on this page, and you can answer them here.";
  }

  function openCopy() {
    var prev = addDays(weekStart, -7);
    openDlg("Copy last week's shifts");
    add(dlg, el("p", null, "This copies every shift from the week of " + niceDay(prev) + " onto the week of " + niceDay(weekStart) + ". Shifts that are already there are skipped, so nothing doubles up."));
    var w = el("select"); w.id = "sch-cw"; var all = el("option", null, "Everyone"); all.value = ""; add(w, all); staff.forEach(function (p) { var o = el("option", null, who(p.id)); o.value = p.id; add(w, o); });
    add(dlg, field("For who?", w)); var msg = msgLine(); add(dlg, msg);
    add(dlg, actions(btn("Copy shifts", "", function () {
      lock(); say(msg, "Copying...");
      run(msg, function () { return S.sb.rpc("admin_copy_week", { p_from: prev, p_to: weekStart, p_user: w.value || null }); }, function (r) { var n = r && r.data; setTimeout(function () { flash(n == null ? "Done." : n === 0 ? "Nothing new to copy. Last week had no shifts, or they were already copied." : "Copied " + n + " shift" + (n === 1 ? "" : "s") + "."); }, 50); });
    }), btn("Cancel", "alt", closeDlg)));
  }
  function openDay() { var t = ymdOf(new Date()), d = (t >= weekStart && t < addDays(weekStart, 7)) ? t : weekStart; for (var i = 0; i < 7 && STORE.closed.indexOf(dowOf(d)) >= 0; i++) d = addDays(d, 1); return d; }
  function flash(t) { var m = $("sch-flash"); if (!m) return; m.textContent = t; m.style.display = ""; clearTimeout(flash.t); flash.t = setTimeout(function () { m.style.display = "none"; }, 6000); }
  function done(t) { return function () { setTimeout(function () { flash(t); }, 30); }; }

  /* ---------- page ---------- */
  function setWeekInput() { var i = $("sch-go"); if (i) i.value = weekStart; var t = $("sch-week"); if (t) t.textContent = niceDay(weekStart) + " to " + niceDay(addDays(weekStart, 6)); }
  async function refresh() {
    setWeekInput(); var sl = $("sch-store"); if (sl) { var p = sl.querySelector("p"); if (p) p.textContent = storeLine(); } var ok = await loadWeek(); if (ok) { await loadMine(); paintBoard(); } loadFeed();
  }
  function storeLine() {
    var open = []; DAYS.forEach(function (n, i) { if (STORE.closed.indexOf(i) < 0) open.push(n); });
    var shut = STORE.closed.map(function (i) { return DAYS[i]; });
    return "Open " + nice12(STORE.open) + " to " + nice12(STORE.close) + ". " + (shut.length ? "Closed: " + shut.join(", ") + "." : "Open every day.");
  }
  function storeCard() {
    var c = el("div", "sch-card"); c.id = "sch-store"; add(c, el("h3", null, "Store hours"));
    var line = el("p", null, storeLine()); line.style.fontWeight = "700"; add(c, line);
    if (!isAdmin()) return c;
    var ed = btn("Change store hours", "alt", function () { openStore(); }); add(c, ed); return c;
  }
  function openStore() {
    openDlg("Store hours");
    var closed = STORE.closed.slice(), chips = el("div", "chips");
    add(dlg, el("label", null, "1. Tap a day to switch it between Open and Closed"));
    var btns = DAYS.map(function (n, i) { var b = btn("", "alt", function () { var k = closed.indexOf(i); if (k < 0) closed.push(i); else closed.splice(k, 1); paint(); }); add(chips, b); return b; });
    function paint() { btns.forEach(function (b, i) { var shut = closed.indexOf(i) >= 0; b.textContent = DAYS[i] + (shut ? ": CLOSED" : ": open"); b.className = shut ? "on" : "alt"; }); }
    paint(); add(dlg, chips);
    var o = input("time", "sch-so", STORE.open), c = input("time", "sch-sc", STORE.close), row = el("div", "row2"); add(row, field("2. Opens", o), field("Closes", c)); add(dlg, row);
    var msg = msgLine(); add(dlg, msg);
    add(dlg, actions(btn("Save store hours", "", function () {
      if (!o.value || !c.value || c.value <= o.value) return say(msg, "Closing time must be after opening time.", true);
      if (closed.length >= 7) return say(msg, "The store cannot be closed all 7 days.", true);
      lock(); say(msg, "Saving...");
      run(msg, async function () { var r = await S.sb.rpc("admin_save_store_hours", { p_closed: closed.map(function (i) { return i + 1; }), p_open: o.value, p_close: c.value }); if (!r.error) await loadStore(); return r; }, done("Done! Store hours saved."));
    }), btn("Cancel", "alt", closeDlg)));
  }
  function guideCard() {
    var c = el("div", "sch-guide"), g = el("div");
    g.innerHTML = '<svg data-rocking="0.45" data-rocking-origin="50% 92%" viewBox="0 0 64 76" aria-hidden="true"><path d="M10 4h32l14 14v50a4 4 0 0 1-4 4H10a4 4 0 0 1-4-4V8a4 4 0 0 1 4-4z" fill="#fad4fc"/><path d="M42 4v10a4 4 0 0 0 4 4h10z" fill="#f3b8f8"/><rect x="14" y="26" width="30" height="4" rx="2" fill="#fff"/><rect x="14" y="35" width="24" height="4" rx="2" fill="#fff"/><rect x="14" y="44" width="28" height="4" rx="2" fill="#fff"/><circle cx="46" cy="58" r="11" fill="#7b68ee"/><path d="M41 58l4 4 7-8" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>';
    var svg = g.firstChild; add(c, svg);
    var t = el("div"); add(t, el("b", null, "Not sure how this works?"), el("span", null, "A short guide with pictures. Every step, one at a time."));
    var a = el("a", null, "Open the guide"); a.href = GUIDE_URL; a.target = "_blank"; a.rel = "noopener";
    add(c, t, a);
    try { if (window.PNPRocking) window.PNPRocking.add(svg); } catch (e) { /* the effect is a nicety */ }
    return c;
  }
  function build() {
    root.textContent = "";
    add(root, el("h2", null, "Schedule"), el("p", "muted", "Your week, and everything you might need to ask for. Every request goes to " + APPROVER + ", and his answer comes back to this page."));
    var wait = el("div", "sch-card pinkcard"); wait.id = "sch-waiting"; wait.style.display = "none"; if (isAdmin()) add(root, wait);
    var hero = el("div", "sch-hero"); add(hero, el("h3", null, "What do you need?"), el("p", null, "Tap one. It takes about a minute."));
    var tiles = el("div", "sch-tiles");
    add(tiles,
      tile("sick", "I am sick", "Tell " + APPROVER + " you cannot come in", openSick),
      tile("days", "Ask for days off", "One day or a few days", openDaysOff),
      tile("part", "Part of a day off", "Leaving early or coming in late", openPartOff),
      tile("swap", "Change a shift", "Different hours on a day I work", openChangeShift),
      tile("plus", "Work an extra day", "I would like more hours", openExtra),
      tile("fix", "My clock time is wrong", "I clocked in or out at the wrong time", goClock),
      tile("forgot", "I forgot to clock", "No time was saved for a day I worked", openForgot),
      tile("chat", "Something else", "Write it in your own words", openOther));
    add(hero, tiles); add(root, hero);
    add(root, guideCard());
    var my = el("div", "sch-card"); add(my, el("h3", null, "My requests")); var myb = el("div"); myb.id = "sch-myreq"; add(my, myb); add(root, my);

    var top = el("div", "sch-top"), nav = el("div", "sch-nav");
    add(nav, btn("← Last week", "alt", function () { weekStart = addDays(weekStart, -7); refresh(); }), btn("This week", "alt", function () { weekStart = mondayOf(ymdOf(new Date())); refresh(); }), btn("Next week →", "alt", function () { weekStart = addDays(weekStart, 7); refresh(); }));
    var go = input("date", "sch-go", weekStart); go.setAttribute("aria-label", "Jump to a date"); go.onchange = function () { if (go.value) { weekStart = mondayOf(go.value); refresh(); } }; add(nav, go);
    add(top, nav); add(root, top);
    var wk = el("h3", "sch-week"); wk.id = "sch-week"; add(root, wk);
    var fl = el("p", "msg"); fl.id = "sch-flash"; fl.setAttribute("role", "status"); fl.style.display = "none"; add(document.body, fl);
    if (isAdmin()) {
      var tools = el("div", "sch-tools");
      add(tools, btn("+ Add a shift", "", function () { openShift(null, openDay()); }),
        btn("+ Time off / sick day", "alt", function () { openOff(null, weekStart); }), btn("+ Closed / block off time", "alt", function () { openClosure(null, weekStart); }), btn("Copy last week", "alt", openCopy));
      add(root, tools);
    }
    var calCard = el("div", "sch-card sch-calcard"); add(calCard, el("h3", null, "Week calendar")); add(calCard, el("p", "note", "Who is working and what is booked, hour by hour. Pink blocks are staff shifts, purple blocks are appointments."));
    calBox = el("div", "sch-cal"); calBox.id = "sch-cal"; add(calCard, calBox); add(root, calCard);
    board = el("div", "sch-board"); board.id = "sch-board"; add(root, board);
    var key = el("div", "sch-key"); [["#fad4fc", "Shift"], ["#f3b8f8", "Your shift"], ["#fff", "Time off"], ["#e9e4ff", "Sick"], ["#fdf0fe", "Closed"], ["#fff", "Booking"]].forEach(function (k) { var sp = el("span"), i = el("i"); i.style.background = k[0]; if (k[0] === "#fff") i.style.border = "1.5px solid #f3b8f8"; add(sp, i, document.createTextNode(k[1])); add(key, sp); });
    add(root, key);
    add(root, (function () { var c = el("div", "sch-card"); add(c, el("h3", null, "My next shifts")); var b = el("div"); b.id = "sch-mine"; add(c, b); return c; })());
    add(root, (function () { var c = el("div", "sch-card"); add(c, el("h3", null, "Hours scheduled this week")); var b = el("div", "sch-hours"); b.id = "sch-hours"; add(c, b); return c; })());
    add(root, storeCard());
    if (isAdmin()) {
      var mc = el("div", "sch-card"); add(mc, el("h3", null, "Where do requests go?"), el("p", "note", "Every request is emailed to this address with a Yes and a No button."));
      var mr = el("div", "sch-mail"), mi = el("input"); mi.type = "email"; mi.id = "sch-mailin"; mi.placeholder = "tony@example.com"; mi.setAttribute("aria-label", "Email address for requests");
      var mb = btn("Save", "", function () {
        mb.disabled = true; S.sb.rpc("admin_save_approver", { p_email: mi.value }).then(function (x) { mb.disabled = false; if (x.error) { say($("sch-mailst"), friendly(x.error), true); return; } flash("Done! Requests will be emailed to " + mi.value.trim() + "."); loadNotify(); });
      });
      add(mr, mi, mb); var ms = el("p", "note"); ms.id = "sch-mailst"; add(mc, mr, ms); add(root, mc);
    }
    add(root, el("p", "note", "Bookings are shown on the board so you can see how busy a day is. To change or cancel a booking, use the Today tab."));
    dlg = el("dialog"); dlg.id = "sch-dlg"; add(root, dlg);
    dlg.addEventListener("click", function (e) { if (e.target === dlg) closeDlg(); });
  }

  S.init = async function (o) {
    S.sb = o.sb; S.me = o.me; S.role = o.role; S.TZ = o.TZ || "America/Vancouver";
    root = $("sch-root"); if (!root || ready) return; ready = true;
    css(); weekStart = mondayOf(ymdOf(new Date()));
    try { await loadStaff(); } catch (e) { staff = []; }
    try { await loadStore(); } catch (e) { /* defaults */ }
    build(); await refresh(); if (isAdmin()) loadNotify();
  };
  S.closedNote = closedNote;
  S._t = { zonedToUtc: zonedToUtc, ymdOf: ymdOf, hmOf: hmOf, mondayOf: mondayOf, addDays: addDays, setWeek: function (w) { weekStart = w; return refresh(); } };
  window.PNPSchedule = S;
})();

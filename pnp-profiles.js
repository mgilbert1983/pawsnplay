/* Staff Area: add and edit a customer + dog by hand (Dog Gallery).
   PNPProfiles.init({ sb, me, getD, reload })
   PNPProfiles.open({})                                     -> add a new person (and dog)
   PNPProfiles.open({ kind: "profile"|"walkin", id, dogId }) -> edit that person / dog (dogId empty = add a dog) */
(function () {
  "use strict";
  var sb, me, getD, reload, dlg, S;
  function el(t, c, x) { var e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; }
  function add(p) { for (var i = 1; i < arguments.length; i++) if (arguments[i]) p.appendChild(arguments[i]); return p; }
  var css = [
    "#pf-dlg{border:2px solid var(--line,#f3b8f8);border-radius:28px;padding:0;width:min(640px,94vw);max-height:92vh;color:var(--deep,#3b2a7a);background:#fff;overflow:hidden}",
    "#pf-dlg::backdrop{background:rgba(60,30,120,.35)}",
    "#pf-dlg form{display:flex;flex-direction:column;max-height:92vh}",
    "#pf-dlg .pfh{padding:20px 24px 12px;background:var(--pink,#fad4fc)}#pf-dlg .pfh h3{margin:0}#pf-dlg .pfh p{margin:4px 0 0}",
    "#pf-dlg .pfb{padding:6px 24px 8px;overflow-y:auto;flex:1}",
    "#pf-dlg fieldset{border:2px solid var(--line,#f3b8f8);border-radius:20px;margin:14px 0;padding:6px 16px 14px}",
    "#pf-dlg legend{font-weight:800;padding:0 8px}",
    "#pf-dlg label{display:block;margin:10px 0 0;font-weight:700;font-size:.95rem}",
    "#pf-dlg input:not([type=file]),#pf-dlg textarea,#pf-dlg select{display:block;width:100%;margin-top:4px;font:inherit;font-size:16px;font-weight:400;padding:10px 16px;border:2px solid var(--line,#f3b8f8) !important;border-radius:999px;color:var(--deep,#3b2a7a);background:#fdf1fe !important;box-sizing:border-box;min-height:46px}",
    "#pf-dlg textarea{min-height:84px;resize:vertical;border-radius:22px !important}",
    "#pf-dlg input:focus,#pf-dlg textarea:focus{outline:0;border-color:var(--purple,#7b68ee)}",
    "#pf-dlg input[type=file]{margin-top:4px}",
    "#pf-dlg .two{display:grid;grid-template-columns:1fr 1fr;gap:0 14px}",
    "#pf-dlg .pff{display:flex;gap:10px;flex-wrap:wrap;align-items:center;padding:14px 24px 20px;border-top:2px solid var(--line,#f3b8f8)}",
    "#pf-dlg .pff .grow{flex:1;min-width:160px;margin:0;font-weight:700}",
    "#pf-dlg .have{margin:8px 0 0;font-size:.92rem}",
    "@media(max-width:560px){#pf-dlg .two{grid-template-columns:1fr}#pf-dlg .pfh,#pf-dlg .pfb,#pf-dlg .pff{padding-left:16px;padding-right:16px}}"
  ].join("\n");

  function field(label, id, type, val, opt) {
    var l = el("label", null, label), i = el(type === "area" ? "textarea" : "input");
    if (type !== "area") i.type = type || "text"; i.id = "pf-" + id; if (val != null) i.value = val; if (opt) for (var k in opt) i.setAttribute(k, opt[k]);
    l.appendChild(i); return l;
  }
  function fileField(label, id, accept) { var l = el("label", null, label), i = el("input"); i.type = "file"; i.id = "pf-" + id; i.accept = accept || "image/*,application/pdf"; l.appendChild(i); return l; }
  function v(id) { var e = document.getElementById("pf-" + id); return e ? e.value.trim() : ""; }
  function f(id) { var e = document.getElementById("pf-" + id); return e && e.files && e.files[0] || null; }
  function safe(n) { return String(n || "file").replace(/[^A-Za-z0-9._-]+/g, "_").slice(-60); }
  function shrink(file) {   // photos: about 1200px wide JPEG, keeps uploads fast on the shop wifi
    return new Promise(function (res) {
      if (!file || !/^image\/(jpeg|png|webp)$/.test(file.type)) return res(file);
      var img = new Image(), u = URL.createObjectURL(file);
      img.onload = function () {
        var s = Math.min(1, 1200 / Math.max(img.width, img.height)), c = document.createElement("canvas"); c.width = Math.round(img.width * s); c.height = Math.round(img.height * s);
        c.getContext("2d").drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(u);
        c.toBlob(function (b) { res(b || file); }, "image/jpeg", 0.86);
      };
      img.onerror = function () { URL.revokeObjectURL(u); res(file); }; img.src = u;
    });
  }
  function find(list, id) { return (list || []).filter(function (x) { return x.id === id; })[0]; }

  function build(o) {
    var D = getD(), edit = !!o.id, person = null, dog = null, kind = o.kind || "walkin";
    if (edit) { person = kind === "profile" ? find(D.profiles, o.id) : find(D.walkins, o.id); if (!person) return null; }
    if (edit && o.dogId) dog = kind === "profile" ? find(D.dogs, o.dogId) : find(D.sdogs, o.dogId);
    S = { edit: edit, kind: kind, person: person, dog: dog };
    dlg.innerHTML = "";
    var form = el("form"), h = el("div", "pfh"), b = el("div", "pfb"), ft = el("div", "pff");
    add(h, el("h3", null, edit ? (person.full_name || "Customer") + (dog ? " and " + dog.name : "") : "Add a customer and their dog"),
      el("p", "muted", edit ? "Change anything, add a dog, a photo, a vaccination record or a note, then press Save." : "No login is made and nobody is emailed. They appear in the Dog Gallery and Customers right away."));
    var p = el("fieldset"); add(p, el("legend", null, "Person"), field("Full name *", "name", "text", person && person.full_name, { maxlength: 120, autocomplete: "off" }));
    var t1 = el("div", "two"); add(t1, field("Email", "email", "email", person && person.email, { maxlength: 200 }), field("Phone", "phone", "tel", person && person.phone, { maxlength: 40 }));
    var t2 = el("div", "two"); add(t2, field("Emergency contact", "en", "text", person && person.emergency_name, { maxlength: 120 }), field("Emergency phone", "ep", "tel", person && person.emergency_phone, { maxlength: 40 }));
    if (edit && kind === "profile") { var ei = t1.querySelector("input[type=email]"); ei.disabled = true; ei.title = "This is their login email. It can't be changed here."; }
    add(p, t1, t2);
    var d = el("fieldset"); add(d, el("legend", null, dog ? "Dog" : (edit ? "Add a dog (optional)" : "Dog")), field("Dog's name" + (edit ? "" : " (leave empty to add the dog later)"), "dname", "text", dog && dog.name, { maxlength: 100 }));
    var t3 = el("div", "two"); add(t3, field("Breed", "breed", "text", dog && dog.breed, { maxlength: 100 }), field("Licence tag", "tag", "text", dog && dog.licence_tag, { maxlength: 60 }));
    var t4 = el("div", "two"); add(t4, field("Vet", "vet", "text", dog && dog.vet_name, { maxlength: 120 }), field("Vet phone", "vph", "tel", dog && dog.vet_phone, { maxlength: 40 }));
    add(d, t3, t4, fileField("Photo" + (dog && dog.photo_path ? " (choose a new one to replace it)" : ""), "photo", "image/*"));
    var vx = el("fieldset"); add(vx, el("legend", null, "Vaccination records"));
    var have = vaxLine(dog); if (have) add(vx, el("p", "have muted", have));
    var t5 = el("div", "two"); add(t5, field("Rabies expiry date", "rx", "date"), fileField("Rabies record (photo or PDF)", "rf"));
    var t6 = el("div", "two"); add(t6, field("Kennel cough expiry date", "bx", "date"), fileField("Kennel cough record (photo or PDF)", "bf"));
    add(vx, el("p", "muted", "Check the vet record first. Saved records show as approved under your name."), t5, t6);
    var n = el("fieldset"); add(n, el("legend", null, "Note or document"), field("Note", "note", "area", "", { maxlength: 2000, placeholder: "Anything the team should know" }), fileField("Attach a file (photo, PDF or Word)", "nf"));
    add(b, p, d, vx, n);
    var msg = el("span", "grow"); msg.id = "pf-msg"; msg.setAttribute("role", "status");
    var save = el("button", "act", "Save"); save.type = "submit"; var cancel = el("button", "alt act", "Cancel"); cancel.type = "button"; cancel.onclick = function () { dlg.close(); };
    add(ft, msg, cancel, save); add(form, h, b, ft); dlg.appendChild(form);
    form.onsubmit = function (e) { e.preventDefault(); doSave(save); };
    return true;
  }
  function vaxLine(dog) {
    if (!dog) return "";
    var D = getD(), rows = S.kind === "profile" ? (D.vax || []).filter(function (x) { return x.dog_id === dog.id; }) : (D.sdvax || []).filter(function (x) { return x.dog_id === dog.id; });
    if (!rows.length) return "No vaccination records on file yet.";
    return "On file: " + rows.slice(0, 6).map(function (x) { return (x.vaccine === "rabies" ? "Rabies" : "Kennel cough") + " until " + x.expiry_date; }).join(", ") + ".";
  }
  function say(t, bad) { var m = document.getElementById("pf-msg"); if (m) { m.textContent = t; m.style.color = bad ? "var(--bad,#c0392b)" : ""; } }
  function must(r) { if (r && r.error) throw r.error; return r; }
  async function upload(bucket, path, blob, type) { must(await sb.storage.from(bucket).upload(path, blob, { contentType: type || blob.type || "application/octet-stream", upsert: false })); return path; }

  async function doSave(btn) {
    var name = v("name"); if (!name) { say("Please enter their name.", true); return; }
    var dname = v("dname"), rx = v("rx"), bx = v("bx"), rf = f("rf"), bf = f("bf"), nf = f("nf"), note = v("note"), photo = f("photo");
    if ((rx && !rf) || (rf && !rx)) { say("Rabies needs both the expiry date and the record.", true); return; }
    if ((bx && !bf) || (bf && !bx)) { say("Kennel cough needs both the expiry date and the record.", true); return; }
    if ((rx || bx || photo) && !dname && !S.dog) { say("Add the dog's name first. Photo and vaccines belong to the dog.", true); return; }
    var big = [rf, bf, nf].filter(function (x) { return x && x.size > 10 * 1024 * 1024; })[0]; if (big) { say("That file is over 10 MB. Please use a smaller photo or PDF.", true); return; }
    btn.disabled = true; say("Saving\u2026");
    var now = new Date().toISOString();
    try {
      var kind = S.kind, personId, ownerKey, dogId = S.dog ? S.dog.id : null;
      var pfields = { full_name: name, phone: v("phone") || null, emergency_name: v("en") || null, emergency_phone: v("ep") || null };
      if (S.edit) {
        personId = S.person.id;
        if (kind === "profile") must(await sb.from("profiles").update(pfields).eq("id", personId));
        else must(await sb.from("staff_customers").update(Object.assign({ email: v("email") || null }, pfields)).eq("id", personId));
      } else {
        var r = must(await sb.from("staff_customers").insert(Object.assign({ email: v("email") || null, created_by: me.id }, pfields)).select("id").single());
        personId = r.data.id; kind = "walkin";
      }
      ownerKey = personId;
      var dfields = { name: dname, breed: v("breed") || null, licence_tag: v("tag") || null, vet_name: v("vet") || null, vet_phone: v("vph") || null };
      if (dname) {
        if (dogId) must(await sb.from(kind === "profile" ? "dogs" : "staff_dogs").update(dfields).eq("id", dogId));
        else if (kind === "profile") dogId = must(await sb.from("dogs").insert(Object.assign({ owner_id: personId }, dfields)).select("id").single()).data.id;
        else dogId = must(await sb.from("staff_dogs").insert(Object.assign({ walkin_id: personId, created_by: me.id }, dfields)).select("id").single()).data.id;
      } else if (S.dog) { must(await sb.from(kind === "profile" ? "dogs" : "staff_dogs").update(Object.assign({}, dfields, { name: S.dog.name })).eq("id", dogId)); }
      if (photo && dogId) {
        var pb = await shrink(photo), pp;
        if (kind === "profile") pp = await upload("dog-photos", personId + "/" + Date.now() + "-" + safe(photo.name).replace(/\.\w+$/, "") + ".jpg", pb, pb.type || "image/jpeg");
        else pp = await upload("customer-files", "dogs/" + dogId + "/" + Date.now() + "-" + safe(photo.name), pb, pb.type || "image/jpeg");
        must(await sb.from(kind === "profile" ? "dogs" : "staff_dogs").update({ photo_path: pp }).eq("id", dogId));
      }
      async function vaccine(type, exp, file) {
        if (!dogId || !exp || !file) return;
        if (kind === "profile") {
          var path = await upload("vaccination-records", personId + "/" + Date.now() + "-" + safe(file.name), file, file.type);
          var ins = await sb.from("vaccination_records").insert({ dog_id: dogId, owner_id: personId, vaccine: type, expiry_date: exp, file_path: path, status: "approved", reviewed_by: me.id, reviewed_at: now });
          if (ins.error) { await sb.storage.from("vaccination-records").remove([path]); throw ins.error; }
        } else {
          var p2 = await upload("customer-files", "dogs/" + dogId + "/" + Date.now() + "-" + safe(file.name), file, file.type);
          must(await sb.from("staff_dog_vax").insert({ dog_id: dogId, vaccine: type, expiry_date: exp, file_path: p2, file_name: file.name, created_by: me.id }));
        }
      }
      await vaccine("rabies", rx, rf); await vaccine("bordetella", bx, bf);
      if (note || nf) {
        var row = { note: note || null, created_by: me.id }; row[kind === "profile" ? "owner_id" : "walkin_id"] = personId;
        if (nf) { var np = await upload("customer-files", ownerKey + "/" + Date.now() + "-" + safe(nf.name), nf, nf.type); row.file_path = np; row.file_name = nf.name; }
        must(await sb.from("customer_notes").insert(row));
      }
      dlg.close(); await reload();
    } catch (e) {
      var m = String((e && e.message) || e);
      say(/policy|permission|denied|42501/i.test(m) ? "Not allowed yet. Mike needs to run profile-tools.sql once." : /schema cache|does not exist|staff_dogs|staff_dog_vax/i.test(m) ? "The database step (profile-tools.sql) hasn't been run yet." : "Could not save. " + m.slice(0, 120), true);
      btn.disabled = false;
    }
  }
  window.PNPProfiles = {
    init: function (o) {
      sb = o.sb; me = o.me; getD = o.getD; reload = o.reload;
      var st = document.createElement("style"); st.textContent = css; document.head.appendChild(st);
      dlg = document.createElement("dialog"); dlg.id = "pf-dlg"; document.body.appendChild(dlg);
    },
    open: function (o) { if (build(o || {})) dlg.showModal(); }
  };
})();

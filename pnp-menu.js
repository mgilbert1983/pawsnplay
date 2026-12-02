/* Paws n' Play: hamburger menu for the Staff Area and customer pages (same behaviour as the website header). */
(function () {
  var toggle = document.getElementById("menuToggle"), panel = document.getElementById("menuPanel");
  if (!toggle || !panel) return;
  function setOpen(open) { panel.classList.toggle("open", open); toggle.setAttribute("aria-expanded", open ? "true" : "false"); }
  toggle.addEventListener("click", function (e) { e.stopPropagation(); setOpen(!panel.classList.contains("open")); });
  panel.addEventListener("click", function (e) { if (e.target.closest("a, button")) setOpen(false); });
  document.addEventListener("click", function (e) { if (!panel.contains(e.target) && !toggle.contains(e.target)) setOpen(false); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") { setOpen(false); toggle.focus(); } });
})();

/* Profile block at the top of the menu: photo circle (the Paws n' Play poodle when there is no photo), name, email, and "Change my photo". */
window.pnpMenuProfile = async function (sb, user, roleLabel) {
  var box = document.getElementById("menuProfile"); if (!box || !user) return;
  var prof = { full_name: "", avatar_path: null };
  try {
    var r = await sb.from("profiles").select("full_name,avatar_path").eq("id", user.id).maybeSingle();
    if (r.error) r = await sb.from("profiles").select("full_name").eq("id", user.id).maybeSingle();
    if (r.data) prof = r.data;
  } catch (e) {}
  function mk(t, c, x) { var e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; }
  var pic = mk("div", "dogpic sm menu-pic nophoto"), name = mk("div", "mp-name", prof.full_name || (user.email || "").split("@")[0]),
      mail = mk("div", "mp-mail", user.email || ""), role = roleLabel ? mk("span", "mp-role", roleLabel) : null,
      txt = mk("div", "mp-txt"), msg = mk("div", "mp-msg"), file = mk("input"), chg = mk("button", "menu-item mp-change", "Change my photo");
  chg.type = "button"; file.type = "file"; file.accept = "image/jpeg,image/png,image/webp"; file.hidden = true;
  txt.appendChild(name); txt.appendChild(mail); if (role) txt.appendChild(role);
  var top = mk("div", "mp-top"); top.appendChild(pic); top.appendChild(txt);
  box.innerHTML = ""; box.appendChild(top); box.appendChild(chg); box.appendChild(file); box.appendChild(msg);
  async function show(path) {
    if (!path) return;
    try {
      var u = await sb.storage.from("dog-photos").createSignedUrl(path, 3600);
      if (u.data && u.data.signedUrl) { pic.classList.remove("nophoto"); pic.innerHTML = ""; var im = mk("img"); im.src = u.data.signedUrl; im.alt = "Your photo"; pic.appendChild(im); }
    } catch (e) {}
  }
  show(prof.avatar_path);
  chg.onclick = function (e) { e.stopPropagation(); file.click(); };
  file.onclick = function (e) { e.stopPropagation(); };
  file.onchange = async function () {
    var f = file.files && file.files[0]; if (!f) return; msg.textContent = "Saving…";
    try { prof.avatar_path = await window.pnpSaveAvatar(sb, user, f, prof.avatar_path); msg.textContent = "Photo saved."; show(prof.avatar_path); }
    catch (e) { msg.textContent = window.pnpAvatarError(e); }
    file.value = "";
  };
};
/* shrink a picture, store it in the person's own folder, point their profile at it; returns the new path */
window.pnpSaveAvatar = async function (sb, user, f, oldPath) {
  var bmp = await createImageBitmap(f), sc = Math.min(1, 400 / Math.max(bmp.width, bmp.height)), c = document.createElement("canvas");
  c.width = Math.round(bmp.width * sc); c.height = Math.round(bmp.height * sc); c.getContext("2d").drawImage(bmp, 0, 0, c.width, c.height);
  var blob = await new Promise(function (res) { c.toBlob(res, "image/jpeg", 0.85); });
  var path = user.id + "/me-" + Date.now() + ".jpg", up = await sb.storage.from("dog-photos").upload(path, blob, { contentType: "image/jpeg", upsert: false });
  if (up.error) throw up.error;
  var u = await sb.from("profiles").update({ avatar_path: path }).eq("id", user.id).select("id");
  if (u.error || !u.data || !u.data.length) { await sb.storage.from("dog-photos").remove([path]); throw (u.error || new Error("not saved")); }
  if (oldPath) await sb.storage.from("dog-photos").remove([oldPath]);
  return path;
};
window.pnpAvatarError = function (e) { return /avatar_path/.test((e && e.message) || "") ? "Photos are not switched on yet. Run profile-photo.sql in Supabase." : "Could not save that photo. Try a different picture."; };

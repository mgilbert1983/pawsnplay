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

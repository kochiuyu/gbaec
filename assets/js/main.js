// Small progressive enhancement: mobile nav toggle and click-to-zoom image lightbox.
(function () {
  document.documentElement.classList.add("js");

  var toggle = document.querySelector(".nav-toggle");
  var nav = document.getElementById("site-nav");
  if (toggle && nav) {
    toggle.hidden = false;
    toggle.addEventListener("click", function () {
      var open = nav.classList.toggle("is-open");
      toggle.setAttribute("aria-expanded", open ? "true" : "false");
    });
  }

  // Click-to-magnify lightbox for diagrams and images (falls back to opening in a new tab if <dialog> is unsupported).
  if (typeof HTMLDialogElement === "undefined") return;
  var links = document.querySelectorAll("a.img-link[href]");
  if (!links.length) return;

  var dialog = null;
  var lbImg = null;
  var lbCap = null;

  function ensureDialog() {
    if (dialog) return dialog;
    dialog = document.createElement("dialog");
    dialog.className = "lightbox";
    dialog.setAttribute("aria-label", "Enlarged image");
    dialog.innerHTML =
      '<div class="lightbox__frame">' +
      '<button type="button" class="lightbox__close" aria-label="Close">&times;</button>' +
      '<img class="lightbox__img" src="" alt="">' +
      '<p class="lightbox__caption"></p>' +
      "</div>";
    document.body.appendChild(dialog);
    lbImg = dialog.querySelector(".lightbox__img");
    lbCap = dialog.querySelector(".lightbox__caption");
    dialog.querySelector(".lightbox__close").addEventListener("click", function () {
      dialog.close();
    });
    dialog.addEventListener("click", function (e) {
      if (e.target === dialog) dialog.close();
    });
    return dialog;
  }

  links.forEach(function (a) {
    var href = a.getAttribute("href") || "";
    if (!/\.(svg|png|jpe?g|webp|gif)(\?.*)?$/i.test(href)) return;
    a.classList.add("img-link--zoom");
    a.addEventListener("click", function (e) {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
      e.preventDefault();
      var img = a.querySelector("img");
      var d = ensureDialog();
      lbImg.src = a.href;
      lbImg.alt = img ? img.alt : "";
      lbCap.textContent = img && img.alt ? img.alt : "";
      lbCap.hidden = !lbCap.textContent;
      d.showModal();
    });
  });
})();

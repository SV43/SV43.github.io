(function () {
  var dialog = document.getElementById("lightbox");
  if (!dialog) return;

  var img = dialog.querySelector("img");
  var caption = dialog.querySelector(".lightbox-caption");
  var closeBtn = dialog.querySelector(".lightbox-close");
  var lastFocus = null;

  function captionOf(el) {
    return el.getAttribute("data-caption") ||
      (el.querySelector("img") && el.querySelector("img").getAttribute("alt")) ||
      "";
  }

  function srcOf(el) {
    var picture = el.querySelector("img");
    return el.getAttribute("data-full") || (picture && picture.getAttribute("src")) || "";
  }

  function openFrom(el) {
    lastFocus = document.activeElement;
    img.src = srcOf(el);
    img.alt = captionOf(el);
    caption.textContent = captionOf(el);
    dialog.hidden = false;
    document.body.classList.add("lightbox-open");
    closeBtn.focus();
  }

  function close() {
    if (dialog.hidden) return;
    dialog.hidden = true;
    document.body.classList.remove("lightbox-open");
    img.removeAttribute("src");
    img.alt = "";
    caption.textContent = "";
    if (lastFocus && typeof lastFocus.focus === "function") lastFocus.focus();
  }

  document.querySelectorAll("[data-lightbox]").forEach(function (el) {
    if (!el.getAttribute("aria-label")) {
      el.setAttribute("aria-label", "Открыть кадр: " + captionOf(el));
    }
    el.addEventListener("click", function (event) {
      event.preventDefault();
      openFrom(el);
    });
    el.addEventListener("keydown", function (event) {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        openFrom(el);
      }
    });
  });

  closeBtn.addEventListener("click", function (event) {
    event.stopPropagation();
    close();
  });

  dialog.addEventListener("click", function (event) {
    if (event.target === dialog) close();
  });

  document.addEventListener("keydown", function (event) {
    if (dialog.hidden) return;
    if (event.key === "Escape") {
      event.preventDefault();
      close();
      return;
    }
    if (event.key === "Tab") {
      event.preventDefault();
      closeBtn.focus();
    }
  });
})();

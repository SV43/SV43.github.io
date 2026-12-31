(function () {
  var links = Array.prototype.slice.call(document.querySelectorAll(".top-tabs a[data-spy]"));
  if (!links.length) return;

  var ids = links.map(function (link) {
    return link.getAttribute("data-spy");
  });
  var sections = ids
    .map(function (id) {
      return document.getElementById(id);
    })
    .filter(Boolean)
    .sort(function (a, b) {
      return a.offsetTop - b.offsetTop;
    });

  function setActive(id) {
    links.forEach(function (link) {
      var on = link.getAttribute("data-spy") === id;
      link.classList.toggle("is-active", on);
      if (on) {
        link.setAttribute("aria-current", "true");
        if (link.scrollIntoView) {
          link.scrollIntoView({ inline: "nearest", block: "nearest" });
        }
      } else {
        link.removeAttribute("aria-current");
      }
    });
  }

  function headerHeight() {
    var bar = document.querySelector("header.top");
    return bar ? bar.getBoundingClientRect().height : 68;
  }

  function currentId() {
    var mark = headerHeight() + 48;
    var chosen = sections[0] ? sections[0].id : ids[0];
    for (var i = 0; i < sections.length; i += 1) {
      if (sections[i].getBoundingClientRect().top <= mark) chosen = sections[i].id;
    }
    if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 8) {
      chosen = ids[ids.length - 1];
    }
    return chosen;
  }

  function sync() {
    setActive(currentId());
  }

  var ticking = false;
  function onScroll() {
    if (ticking) return;
    ticking = true;
    window.requestAnimationFrame(function () {
      ticking = false;
      sync();
    });
  }

  links.forEach(function (link) {
    link.addEventListener("click", function () {
      setActive(link.getAttribute("data-spy"));
    });
  });

  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", onScroll);
  window.addEventListener("hashchange", function () {
    window.requestAnimationFrame(sync);
  });
  sync();
})();
